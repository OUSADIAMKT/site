// Efeitos de luz, fogo e fumaca. Carrega depois do mundo.js e antes do primeiro quadro:
// aqui se trocam pedacos dos shaders da biblioteca, que so sao lidos quando o material compila.
{const F=M.fx,C=THREE.ShaderChunk,lc=c=>new THREE.Color(c).convertSRGBToLinear();
// ---- ruido procedural: uma textura que emenda dos quatro lados, usada no fogo e na fumaca
const N=128,nd=new Uint8Array(N*N*4),nr=M.rng(77),gr=[4,8,16,32].map(k=>({k,v:Array.from({length:k*k},()=>nr())}));
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let s=0,a=.52;for(const{k,v}of gr){const X=x/N*k,Y=y/N*k,i=X|0,j=Y|0,f=u=>u*u*(3-2*u),fx=f(X-i),fy=f(Y-j),g=(p,q)=>v[(q%k)*k+p%k];s+=a*lerp(lerp(g(i,j),g(i+1,j),fx),lerp(g(i,j+1),g(i+1,j+1),fx),fy);a*=.5}const c=clamp((s-.22)/.54,0,1)*255;nd.set([c,c,c,255],(y*N+x)*4)}
const nz=new THREE.DataTexture(nd,N,N,THREE.RGBAFormat);nz.wrapS=nz.wrapT=THREE.RepeatWrapping;nz.minFilter=nz.magFilter=THREE.LinearFilter;nz.needsUpdate=true;
const T={value:0},NZ={value:nz};
// ---- curva de tons filmica: mais contraste e cor, sem estourar o claro nem apagar o escuro
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping(vec3 color){vec3 x=sqrt(max(color*1.04,vec3(0.)));x=x/(1.+max(x-.8,vec3(0.))*.55);vec3 s=clamp(x,0.,1.);x=mix(x,s*s*(3.-2.*s),.34);float l=dot(x,vec3(.3,.59,.11));x=max(mix(vec3(l),x,1.06),vec3(0.));return x*x;}');
M.R.toneMapping=THREE.CustomToneMapping;M.R.toneMappingExposure=1;
// ---- nevoa com altura: fica baixa, em mancha, e so aparece quando o ar tem fumaca
C.fog_pars_vertex+='\n#ifdef USE_FOG\nvarying vec3 vFW;\n#endif';C.fog_vertex+='\n#ifdef USE_FOG\n{vec3 q=mvPosition.xyz-viewMatrix[3].xyz;vFW=vec3(dot(viewMatrix[0].xyz,q),dot(viewMatrix[1].xyz,q),dot(viewMatrix[2].xyz,q));}\n#endif';C.fog_pars_fragment+='\n#ifdef USE_FOG\nvarying vec3 vFW;\n#endif';
const NEV=(d,w,far)=>`(smoothstep(330.,170.,${far})*.55*smoothstep(18.,80.,${d})*(1.-smoothstep(1.5,11.,${w}.y))*(.62+.38*sin(${w}.x*.05+sin(${w}.z*.043)*2.2)))`;
C.fog_fragment=C.fog_fragment.replace('gl_FragColor.rgb = mix(',`gl_FragColor.rgb = mix(gl_FragColor.rgb,pow(fogColor,vec3(.4545)),${NEV('fogDepth','vFW','fogFar')});\ngl_FragColor.rgb = mix(`);
// ---- luz de contorno: um fio de sol na borda de quem esta de lado pra luz
{const L=THREE.ShaderLib.toon,a='gl_FragColor = vec4( outgoingLight, diffuseColor.a );';if(!L.fragmentShader.includes(a))throw Error('toon');L.fragmentShader=L.fragmentShader.replace(a,`#if NUM_DIR_LIGHTS > 0
{vec3 vN=normalize(vViewPosition);float e=smoothstep(.6,.74,1.-abs(dot(normal,vN)));float up=dot(normal,viewMatrix[1].xyz);e*=1.-smoothstep(.72,.92,up);e*=smoothstep(-.35,.35,dot(normal,directionalLights[0].direction));outgoingLight+=e*directionalLights[0].color*(diffuseColor.rgb*.55+.13);}
#endif
`+a)}
// ---- fogo: todas as chamas num desenho so, com quatro faixas de cor como desenho animado
const mx=F.chamas.length,fM=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{t:T,nz:NZ},vertexShader:'varying vec2 u;varying float s;void main(){u=uv;s=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:`uniform float t;uniform sampler2D nz;varying vec2 u;varying float s;void main(){vec2 p=vec2(u.x*2.-1.,u.y);
float q=texture2D(nz,vec2(p.x*.2+s*3.,p.y*.38-t*.5)).r*.62+texture2D(nz,vec2(p.x*.46+s*5.,p.y*.72-t*.9)).r*.38;
float x=p.x+(q-.5)*1.7*p.y+sin(t*3.+s*20.+p.y*3.)*.09*p.y;float f=1.-abs(x)/(.8-.42*p.y)-p.y*1.12+(q-.36)*2.1*(.3+p.y);f*=1.-smoothstep(.9,1.,u.y);f-=(1.-smoothstep(0.,.13,p.y))*x*x*2.2;
if(f<.1)discard;vec3 c=vec3(.86,.2,.1);c=mix(c,vec3(1.,.44,.12),step(.27,f));c=mix(c,vec3(1.,.74,.22),step(.5,f));c=mix(c,vec3(1.,.95,.7),step(.8,f));gl_FragColor=vec4(c,1.);}`});
const fG=new THREE.PlaneGeometry(6.4,7.6);fG.translate(0,3.3,0);const fI=new THREE.InstancedMesh(fG,fM,mx);fI.frustumCulled=false;fI.count=0;M.cena.add(fI);
// ---- fumaca: a mesma bola macia, agora comida pelo ruido, clara em cima e laranja embaixo quando tem fogo perto
const fogoC=lc('#ff7a34');for(const s of F.fumaca){const m=s.material,sd=Math.random()*9,qt=s.quente?.55:0;m.onBeforeCompile=h=>{Object.assign(h.uniforms,{ft:T,nz:NZ,sd:{value:sd},qt:{value:qt},fc2:{value:fogoC}});h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform float ft,sd,qt;uniform sampler2D nz;uniform vec3 fc2;').replace('#include <alphamap_fragment>',`{vec2 q=vUv*.42+vec2(sd*.37,sd*.21);float a=texture2D(nz,q+vec2(ft*.012,-ft*.035)).r,b=texture2D(nz,q*2.1+vec2(-ft*.02,-ft*.06)).r,k=a*.65+b*.35;
float r=length(vUv-.5)*2.;diffuseColor.a*=smoothstep(.0,.3,1.12-r-(1.-k)*.62);float l=smoothstep(.42,.62,k+(vUv.y-.5)*.5);diffuseColor.rgb*=mix(.72,1.5,l);diffuseColor.rgb=mix(diffuseColor.rgb,fc2,qt*smoothstep(.62,.1,vUv.y)*smoothstep(.35,.75,k));}`)};m.needsUpdate=true}
// ---- a parede de fumaca: duas cortinas grandes, com o clarao do fogo no pe. Fecha o rio de margem a margem
const pG=new THREE.PlaneGeometry(900,104,1,1);pG.translate(0,46,0);const cort=[0,1].map(i=>{const m=new THREE.Mesh(pG,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:T,nz:NZ,sd:{value:i*.43},gl:{value:i?.35:1}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=vec3(p.x,position.y,p.z);gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform float t,sd,gl;uniform sampler2D nz;varying vec3 w;void main(){vec2 p=w.xy*.0125+sd;float a=texture2D(nz,p*vec2(1.,1.25)+vec2(t*.004,-t*.022)).r,b=texture2D(nz,p*2.7+vec2(-t*.01,-t*.05)).r,c=texture2D(nz,p*7.+vec2(t*.02,-t*.12)).r;float k=a*.55+b*.3+c*.15,y=w.y;
float al=smoothstep(0.,.2,1.02-y/(58.+a*40.)+(k-.5)*.7);al*=mix(.8,.97,smoothstep(.3,.55,k));
float l=smoothstep(.4,.47,k+y*.0022)*.5+smoothstep(.55,.62,k+y*.0022)*.5;vec3 s=mix(vec3(.13,.075,.1),vec3(.37,.25,.27),l);
float f=(1.-smoothstep(0.,26.,y))*gl;float q=f*(.55+1.1*b);s=mix(s,vec3(.78,.2,.09),smoothstep(.3,.62,q)*.85);s=mix(s,vec3(1.,.5,.14),smoothstep(.74,.86,q+c*.24)*.9);s=mix(s,vec3(1.,.8,.36),smoothstep(1.12,1.2,q+c*.3)*.9);
gl_FragColor=vec4(s,al*step(-.6,y-0.));}`}));m.frustumCulled=false;m.visible=false;m.renderOrder=-1+i*-.5;M.cena.add(m);return m});
// ---- brasas: pontos que sobem perto do fogo, calculados na placa de video
const NB=260,bP=new Float32Array(NB*3),bR=new Float32Array(NB);for(let i=0;i<NB;i++){bP.set([nr(),nr(),nr()],i*3);bR[i]=nr()}const bG=new THREE.BufferGeometry();bG.setAttribute('position',new THREE.BufferAttribute(bP,3));bG.setAttribute('r',new THREE.BufferAttribute(bR,1));
const bU={t:T,c:{value:new V3},mz:{value:0},on:{value:0},i0:{value:new THREE.Vector4},i1:{value:new THREE.Vector4},px:{value:1}};
const bM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:bU,vertexShader:`attribute float r;uniform float t,mz,on,px;uniform vec3 c;uniform vec4 i0,i1;varying float k;varying float h;float I(vec4 q,vec3 p){return q.w*smoothstep(q.z+20.,q.z*.4,length(p.xz-q.xy));}
void main(){vec3 B=vec3(54.,20.,54.),p=position*B+vec3(sin(t*.9+r*30.)*1.6+t*1.2,t*(1.6+r*3.4),-t*(2.+r*5.));vec3 o=vec3(c.x,c.y+9.,c.z);p=o+mod(p-o+B*.5,B)-B*.5;k=on*smoothstep(44.,4.,mz-p.z)*step(p.z,mz+4.);k=max(k,max(I(i0,p),I(i1,p)));k*=smoothstep(c.y+19.,c.y+8.,p.y)*(.55+.45*sin(t*(7.+r*9.)+r*40.));h=r;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=k<.04?0.:min(px*(1.4+r*2.6)*(.6+.4*k)/max(1.,-v.z),px*.16);if(k<.04)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:'varying float k,h;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(mix(vec3(1.,.36,.08),vec3(1.,.82,.35),step(d,.55))*(.5+.5*k),(1.-d*d)*k);}'});
const br=new THREE.Points(bG,bM);br.frustumCulled=false;br.renderOrder=3;M.cena.add(br);
// ---- clarao do fogo por baixo, na agua e em quem esta perto
const chao0=M.amb.groundColor.clone(),chaoF=lc('#ff7a2e'),aU=M.agua.material.uniforms;
// ---- reflexo planar: a cena vista por baixo da agua, em tamanho pequeno, um quadro sim outro nao
aU.nz.value=nz;M.cam.layers.enable(1);for(const o of[M.agua,br,...F.fora])o.traverse(q=>q.layers.set(1));
const vC=new THREE.PerspectiveCamera(),rt=new THREE.WebGLRenderTarget(16,16);rt.texture.encoding=THREE.sRGBEncoding;aU.rf.value=rt.texture;const pl=new THREE.Plane(),cl=new THREE.Vector4,qv=new THREE.Vector4,m4=new THREE.Matrix4(),bias=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),d3=new V3,u3=new V3;let rq=0;
F.espelha=()=>{const R=M.R,c=M.cam,niv=M.nivel;if(F.nivel<2||c.position.y<niv+.4){aU.rk.value=0;return}aU.rk.value=1;if(rq++&1)return;const e=.5,w=Math.max(8,innerWidth*e|0),h=Math.max(8,innerHeight*e|0);if(rt.width!=w||rt.height!=h)rt.setSize(w,h);
 c.updateMatrixWorld();d3.set(0,0,-1).applyQuaternion(c.quaternion);u3.set(0,1,0).applyQuaternion(c.quaternion);vC.position.set(c.position.x,2*niv-c.position.y,c.position.z);vC.up.set(u3.x,-u3.y,u3.z);vC.lookAt(vC.position.x+d3.x,vC.position.y-d3.y,vC.position.z+d3.z);vC.updateMatrixWorld();vC.projectionMatrix.copy(c.projectionMatrix);aU.rm.value.copy(bias).multiply(vC.projectionMatrix).multiply(vC.matrixWorldInverse);
 // corta o que esta debaixo da agua, direto na projecao (nao cria shader novo)
 pl.setFromNormalAndCoplanarPoint(d3.set(0,1,0),u3.set(0,niv-.06,0)).applyMatrix4(vC.matrixWorldInverse);cl.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const p=vC.projectionMatrix,E=p.elements;qv.x=(Math.sign(cl.x)+E[8])/E[0];qv.y=(Math.sign(cl.y)+E[9])/E[5];qv.z=-1;qv.w=(1+E[10])/E[14];cl.multiplyScalar(2/cl.dot(qv));E[2]=cl.x;E[6]=cl.y;E[10]=cl.z+1;E[14]=cl.w;
 const sa=R.shadowMap.autoUpdate;R.shadowMap.autoUpdate=false;R.setRenderTarget(rt);R.clear();R.render(M.cena,vC);R.setRenderTarget(null);R.shadowMap.autoUpdate=sa};
F.nivel=1;F.passo=(t,niv)=>{T.value=t;aU.nv.value=niv;aU.ck.value=F.nivel>0?1:0;let n=0;for(const g of F.chamas)if(g.visible){g.updateMatrix();if(g.peq)for(const i of[0,1,2,4,5,6,8,9,10])g.matrix.elements[i]*=.62;fI.setMatrixAt(n++,g.matrix)}fI.count=n;fI.visible=n>0;if(n)fI.instanceMatrix.needsUpdate=true;
 const on=M.muro!=null,c=M.cam.position,p=(i,u)=>{const q=M.incs[i];q&&q.f>.05?u.set(q.x,q.z,q.r,q.f):u.set(0,0,0,0)};bU.c.value.set(c.x,niv,c.z-12);bU.on.value=on?1:0;bU.mz.value=on?M.muro:0;p(0,bU.i0.value);p(1,bU.i1.value);bU.px.value=innerHeight*M.R.getPixelRatio()*.09;br.visible=F.nivel>0&&(on||!!M.incs[0]||!!M.incs[1]);bG.setDrawRange(0,F.nivel>1?NB:120);
 const k=on?clamp(1-(M.muro-c.z)/60,0,1):0;M.amb.groundColor.copy(chao0).lerp(chaoF,k*.75);aU.fg.value.set(on?M.muro:0,on?1:0);
 cort.forEach((m,i)=>{m.visible=on;if(on)m.position.set(Math.round(c.x/40)*40,niv,M.muro+5+i*13)});if(on)F.muroF.forEach((s,i)=>{if((i/12|0)>(F.nivel?1:0))s.visible=false})}}
