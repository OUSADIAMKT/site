// Desenho: tudo em canvas, sem imagens externas.
const TAU=Math.PI*2, T='#10302f';
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296);
const mix=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],t)).toString(16).padStart(2,'0')).join('')};
const EL=(g,x,y,rx,ry,f,r=0)=>{g.beginPath();g.ellipse(x,y,Math.abs(rx),Math.abs(ry),r,0,TAU);g.fillStyle=f;g.fill()};
const PO=(g,p,f,s,w=3)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.lineJoin='round';g.stroke()}};
const RR=(g,x,y,w,h,r,f,s,lw=3)=>{g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}};
const LI=(g,p,s,w)=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.strokeStyle=s;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke()};

const ENV={
 cheia:{s0:'#1c9db0',s1:'#ffe3a1',sol:'#fff3c4',f:['#7fbfa0','#2f8f74','#0f5f55'],a0:'#1f9aa0',a1:'#0a5964',on:'#8fe0d6',areia:'#e9c98e',luz:0},
 tarde:{s0:'#c9486a',s1:'#ffc46b',sol:'#fff0b8',f:['#d58a78','#7d5a68','#2f3d4e'],a0:'#e08a66',a1:'#5a3a5c',on:'#ffd9a0',areia:'#e2ad7c',luz:.3},
 seca:{s0:'#d9a066',s1:'#f7e0b2',sol:'#ff9a5c',f:['#d3b98c','#a3905f','#6b6a45'],a0:'#7fa08a',a1:'#4f7a70',on:'#d8e6c8',areia:'#eac78b',luz:0},
 noite:{s0:'#1d1024',s1:'#e4522a',sol:'#ff7a3a',f:['#6b2430','#35172a','#170d1c'],a0:'#7a2c2c',a1:'#1b1226',on:'#ff9a5a',areia:'#6e3b38',luz:1}};
const strips={};
function palm(g,x,y,h,c,r){LI(g,[[x,y],[x+r*6-3,y-h]],c,3.2);const X=x+r*6-3,Y=y-h;for(let i=0;i<7;i++){const a=-Math.PI*(i+.5)/7,l=17+r*7;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(a)*l*.7,Y+Math.sin(a)*l-3,X+Math.cos(a)*l*1.25,Y+Math.sin(a)*l*.55+9);g.strokeStyle=c;g.lineWidth=4;g.stroke()}}
function strip(env,n){const k=env+n;if(strips[k])return strips[k];const c=document.createElement('canvas'),w=1200,h=230;c.width=w*2;c.height=h*2;const g=c.getContext('2d');g.scale(2,2);const R=rng(n*77+5),col=ENV[env].f[n],cl=mix(col,ENV[env].s1,.22);
 const wrap=(x,f)=>{f(x);if(x<120)f(x+w);if(x>w-120)f(x-w)};
 for(let i=0;i<16-n*3;i++){const x=R()*w,a=R(),b=R(),H=110+n*18+a*50;
  if(b<.42)wrap(x,X=>palm(g,X,h,H*.82,col,a));
  else if(b<.62)wrap(x,X=>{LI(g,[[X,h],[X+3,h-H]],col,7);EL(g,X,h-H,46,17,col);EL(g,X-20,h-H+9,30,12,col);EL(g,X+25,h-H+10,32,11,col);EL(g,X-6,h-H-6,30,7,cl)});
  else wrap(x,X=>{const q=30+a*26;EL(g,X,h-H*.52,q,q*.95,col);EL(g,X-q*.25,h-H*.52-q*.4,q*.5,q*.3,cl)});}
 for(let x=0;x<w;x+=34){const q=26+R()*22;wrap(x,X=>EL(g,X,h-22-R()*22,q,q*.9,col))}
 g.fillStyle=col;g.fillRect(0,h-26,w,26);return strips[k]=c}
function ceu(g,W,H,hz,env,cam,t,fum=0){const E=ENV[env],q=g.createLinearGradient(0,0,0,hz);q.addColorStop(0,E.s0);q.addColorStop(1,E.s1);g.fillStyle=q;g.fillRect(0,0,W,H);
 const sx=W*.72,sy=hz*(env=='noite'?.8:.46);g.globalAlpha=.25;EL(g,sx,sy,62,62,E.sol);g.globalAlpha=1;EL(g,sx,sy,40,40,E.sol);
 if(env!='noite')for(let i=0;i<4;i++){const x=((i*260+90-cam*.03-t*3)%(W+300)+W+300)%(W+300)-150,y=hz*(.2+.13*i);g.globalAlpha=.55;EL(g,x,y,58,11,'#fff8e6');EL(g,x+18,y-9,30,12,'#fff8e6');g.globalAlpha=1}
 else for(let i=0;i<30;i++){g.globalAlpha=.5;EL(g,(i*97)%W,(i*53)%(hz*.4),1.2,1.2,'#ffe8c0');g.globalAlpha=1}
 for(let n=0;n<3;n++){const s=strip(env,n),k=.75+n*.12,w=1200*k,off=((cam*(.08+n*.13))%w+w)%w;
  if(fum&&n==1)for(let i=0;i<5;i++){const x=((i*230-cam*.14)%(W+260)+W+260)%(W+260)-130;fumo(g,x,hz-30,fum,t+i,env)}
  for(let x=-off;x<W;x+=w)g.drawImage(s,x,hz-230*k+4,w,230*k)}
 if(env=='noite')for(let i=0;i<9;i++){const x=((i*131-cam*.34)%(W+80)+W+80)%(W+80)-40,f=14+8*Math.sin(t*7+i*2);chama(g,x,hz+2,f*1.5)}}
function fumo(g,x,y,k,t,env){g.globalAlpha=.33*k;for(let i=0;i<7;i++){const u=(i+t*.5%1)/7;EL(g,x+u*70+Math.sin(t+i)*6,y-u*210,16+u*48,14+u*36,env=='noite'?'#3a2430':'#7d7166')}g.globalAlpha=1}
function chama(g,x,y,h){[['#ff6a2b',1],['#ffb733',.62],['#fff0a8',.3]].forEach(([c,k])=>{g.beginPath();g.moveTo(x-h*.4*k,y);g.quadraticCurveTo(x-h*.45*k,y-h*.5*k,x+h*.05,y-h*k);g.quadraticCurveTo(x+h*.5*k,y-h*.4*k,x+h*.38*k,y);g.fillStyle=c;g.fill()})}
function agua(g,W,y0,y1,env,cam,t){const E=ENV[env],q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,E.a0);q.addColorStop(1,E.a1);g.fillStyle=q;g.fillRect(0,y0,W,y1-y0);
 g.fillStyle=E.on;for(let i=0;i<34;i++){const v=(i*.618)%1,y=y0+6+v*v*(y1-y0-8),p=.5+v,L=(22+(i*37)%50)*p,x=((i*173-cam*(.35+v*.75))%(W+160)+W+160)%(W+160)-80;g.globalAlpha=.22+.12*Math.sin(t*2+i);g.beginPath();g.ellipse(x,y,L/2,1.2+v*1.3,0,0,TAU);g.fill()}
 g.globalAlpha=.35;for(let i=0;i<7;i++)EL(g,W*.72+Math.sin(t*1.5+i)*7,y0+7+i*13,(30-i*2.5),2.2,E.sol);g.globalAlpha=1}

// ---------- gente ----------
const GENTE={
 Jaci:{p:'piloto do barco',pele:'#a8643a',cab:'#23120d',est:'tranca',roupa:'#ef6a4c',calca:'#24506b',bone:'#ffc93c',f:'#7fd0c8'},
 Breu:{p:'fica no quarto',pele:'#b9835c',cab:'#17131d',est:'franja',roupa:'#23222e',calca:'#1b1a24',fone:1,foneC:'#7a5cc0',capuz:1,f:'#5b4a8c'},
 Rosa:{p:'tua irmã, cuida do viveiro',pele:'#a8643a',cab:'#2a1711',est:'coque',roupa:'#2f8f74',calca:'#6b4a32',f:'#ffd98a'},
 Zeca:{p:'da associação da castanha',pele:'#7a4326',cab:'#cfc7b8',est:'curto',bigode:1,roupa:'#f2e3bd',calca:'#5a4a3c',chapeu:'#d8a94c',f:'#f3a582'},
 Dita:{p:'da casa de farinha',pele:'#5b2f1c',cab:'#1a0d0a',est:'lenco',lenco:'#e4472e',roupa:'#ffc93c',calca:'#8a3560',f:'#9ad6b0'},
 Tico:{p:'16 anos, quer aprender',pele:'#8c5230',cab:'#1d0f0a',est:'curto',roupa:'#5aa7e0',calca:'#c9b27a',peq:.86,f:'#ffe08a'},
 'Vó Nena':{p:'tua avó',pele:'#9a5b36',cab:'#eee8df',est:'coque',oculos:1,roupa:'#b85c8e',calca:'#7a3b62',peq:.9,f:'#f7c9a0'},
 Lia:{p:'Rádio Banzeiro',pele:'#7d4629',cab:'#2b120d',est:'cacho',roupa:'#0aa6a0',calca:'#333',fone:1,f:'#ff9a76'},
 Amâncio:{p:'comprador',pele:'#d29a72',cab:'#4a3626',est:'curto',oculosE:1,roupa:'#f7f4ea',calca:'#3a3f4a',chapeu:'#efe4c8',f:'#b9c4a0'},
 Nonato:{p:'dono do barracão',pele:'#935532',cab:'#24140e',est:'curto',bigode:1,roupa:'#7a5cc0',calca:'#444',f:'#ffc46b'}};
function cabeca(g,o,piscar,boca=0,triste=0){ // raio ~ 20, centro 0,0
 const s=mix(o.pele,'#2a0f10',.28),cl=mix(o.pele,'#ffd9a0',.3);
 if(o.est=='tranca'){EL(g,-3,3,23,24,o.cab);g.beginPath();g.moveTo(-17,10);g.quadraticCurveTo(-30,26,-20,44);g.strokeStyle=o.cab;g.lineWidth=9;g.lineCap='round';g.stroke();EL(g,-20,44,4,4,'#ffc93c')}
 if(o.est=='coque'){EL(g,-14,-17,11,10,o.cab);EL(g,-2,-2,22,21,o.cab)}
 if(o.est=='cacho')for(let i=0;i<11;i++){const a=Math.PI*.85+i*.42;EL(g,Math.cos(a)*19-1,Math.sin(a)*19,10,10,o.cab)}
 if(o.capuz){EL(g,-6,17,21,13,mix(o.roupa,'#000000',.35))}
 if(o.est=='franja'){EL(g,-3,1,23,23,o.cab);PO(g,[[-24,2],[-22,24],[-15,16],[-12,26],[-8,12]],o.cab)}
 if(o.est=='curto')EL(g,-1,-4,20.5,19,o.cab);
 if(o.est=='lenco'){EL(g,-14,-10,13,11,o.lenco);EL(g,-1,-5,22,20,o.lenco)}
 EL(g,-13,4,5,6,s);
 g.beginPath();g.moveTo(-14,-9);g.quadraticCurveTo(0,-20,16,-8);g.quadraticCurveTo(20,4,14,13);g.quadraticCurveTo(6,22,-4,18);g.quadraticCurveTo(-16,12,-14,-9);g.fillStyle=o.pele;g.fill();g.save();g.clip();EL(g,-12,16,14,16,s);EL(g,12,-2,7,10,cl);EL(g,8,9,5,3.4,mix(o.pele,'#e4472e',.3));g.restore();
 // cabelo na testa
 if(o.est=='tranca'||o.est=='coque'){g.beginPath();g.moveTo(-16,2);g.quadraticCurveTo(-16,-20,4,-20);g.quadraticCurveTo(18,-18,17,-7);g.quadraticCurveTo(6,-14,-6,-8);g.quadraticCurveTo(-12,-4,-16,2);g.fillStyle=o.cab;g.fill()}
 if(o.est=='curto'||o.est=='cacho'){g.beginPath();g.moveTo(-17,3);g.quadraticCurveTo(-18,-20,2,-21);g.quadraticCurveTo(18,-20,17,-8);g.quadraticCurveTo(4,-12,-9,-9);g.lineTo(-11,3);g.fillStyle=o.cab;g.fill()}
 if(o.est=='lenco'){g.beginPath();g.moveTo(-17,2);g.quadraticCurveTo(-18,-23,3,-23);g.quadraticCurveTo(20,-20,17,-7);g.quadraticCurveTo(2,-15,-17,2);g.fillStyle=o.lenco;g.fill();EL(g,-4,-14,2,2,'#fff');EL(g,6,-17,2,2,'#fff')}
 if(piscar){LI(g,[[1,1],[6,1]],T,2);LI(g,[[11,1],[15,1]],T,2)}else{EL(g,3.5,0,3.7,4.2,'#fffaf0');EL(g,13,0,3.1,4.2,'#fffaf0');EL(g,4.6,.6,2.2,2.9,'#2a120c');EL(g,13.8,.6,2,2.9,'#2a120c');EL(g,5.3,-.6,.8,.8,'#fff');EL(g,14.4,-.6,.8,.8,'#fff')}
 const c=o.est=='coque'&&o.cab[1]=='e'?'#b9afa3':mix(o.cab,'#000000',.1);LI(g,triste?[[0,-6],[6,-8]]:[[0,-7],[6,-8]],c,2.4);LI(g,triste?[[11,-8],[16,-5]]:[[11,-8],[16,-7]],c,2.4);
 g.beginPath();g.moveTo(9,2);g.quadraticCurveTo(13,7,8.5,7.5);g.strokeStyle=s;g.lineWidth=2;g.stroke();
 if(o.est=='franja'){g.beginPath();g.moveTo(-18,8);g.quadraticCurveTo(-20,-23,3,-23);g.quadraticCurveTo(20,-21,19,-6);g.lineTo(17,9);g.lineTo(13,3);g.lineTo(10,10);g.lineTo(8,-3);g.quadraticCurveTo(0,-9,-10,-4);g.lineTo(-13,9);g.closePath();g.fillStyle=o.cab;g.fill();LI(g,[[-1,-3.6],[7,-3.8]],'#17131d',2.6);LI(g,[[0,6],[6,6]],'#6a4a5a66',2)}
 if(o.bigode){EL(g,8,10,8,2.8,o.cab=='#cfc7b8'?'#cfc7b8':'#24140e')}
 if(boca)EL(g,8,13,3.6,1.4+boca*3,'#5a1616');else{g.beginPath();triste?(g.moveTo(4,14.5),g.quadraticCurveTo(8,11.5,12,14)):(g.moveTo(3,12),g.quadraticCurveTo(8,16,13,11.5));g.strokeStyle='#5a1f16';g.lineWidth=2;g.stroke()}
 if(o.oculos){g.strokeStyle='#3b2a3f';g.lineWidth=1.8;g.beginPath();g.arc(3.5,0,6,0,TAU);g.moveTo(18.5,0);g.arc(13.5,0,5,0,TAU);g.stroke()}
 if(o.oculosE){RR(g,-2,-4,10,7,3,'#1d2a30');RR(g,10,-4,8,7,3,'#1d2a30')}
 if(o.bone){g.beginPath();g.moveTo(-18,-6);g.quadraticCurveTo(-18,-26,2,-26);g.quadraticCurveTo(17,-25,17,-9);g.closePath();g.fillStyle=o.bone;g.fill();RR(g,6,-12,25,5,3,mix(o.bone,'#e4472e',.45));EL(g,5,-17,4,4,'#e4472e')}
 if(o.chapeu){EL(g,1,-13,32,6,mix(o.chapeu,'#3a1f10',.25));g.beginPath();g.moveTo(-16,-13);g.quadraticCurveTo(-13,-33,2,-31);g.quadraticCurveTo(17,-33,18,-13);g.fillStyle=o.chapeu;g.fill();LI(g,[[-15,-15],[17,-15]],'#6b3b22',3.5)}
 if(o.fone){g.beginPath();g.arc(-1,-2,24,Math.PI*.95,Math.PI*1.9);g.strokeStyle=o.foneC||'#ffc93c';g.lineWidth=5;g.stroke();RR(g,-23,-5,10,17,5,o.foneC||'#e4472e')}}
function pessoa(g,x,y,s,n,o={}){const p=GENTE[n]||n,a=o.fase||0,m=o.anda?Math.sin(a):0,b=o.anda?Math.abs(Math.cos(a))*2:Math.sin((o.t||0)*2+x)*.8,k=s*(p.peq||1),s2=mix(p.pele,'#2a0f10',.2);
 g.save();g.translate(x,y);if(!o.sombra)EL(g,0,0,24*k,5*k,'#10302f44');g.scale((o.vira?-1:1)*k,k);g.translate(0,-b);
 LI(g,[[-3,-34],[-4-m*11,-18],[-5-m*15,b-4]],mix(p.calca,'#000000',.2),10);LI(g,[[-5-m*15,b-3],[1-m*15,b-3]],'#5a3320',6);
 LI(g,[[3,-34],[4+m*11,-18],[3+m*15,b-4]],p.calca,10);LI(g,[[3+m*15,b-3],[9+m*15,b-3]],'#7a4830',6);
 LI(g,[[-8,-58],[-13+m*9,-44],[-10+m*16,-32]],s2,7);
 g.beginPath();g.moveTo(-13,-62);g.quadraticCurveTo(0,-69,13,-61);g.lineTo(12,-32);g.quadraticCurveTo(0,-28,-12,-32);g.closePath();g.fillStyle=p.roupa;g.fill();g.save();g.clip();EL(g,-13,-42,10,30,mix(p.roupa,'#2a1020',.28));g.restore();
 if(o.aceno)LI(g,[[9,-58],[20,-72],[16+Math.sin((o.t||0)*9)*7,-90]],p.pele,7);else LI(g,[[9,-58],[13-m*9,-44],[13-m*16,-32]],p.pele,7);
 g.translate(1,-83);cabeca(g,p,((o.t||0)+x*.01)%3.4<.12,o.boca||0,o.triste);g.restore()}
function retrato(cv,n,t,fala,triste){const g=cv.getContext('2d'),p=GENTE[n]||GENTE.Jaci;g.setTransform(1,0,0,1,0,0);g.fillStyle=p.f;g.fillRect(0,0,168,168);g.globalAlpha=.35;for(let i=0;i<9;i++){g.save();g.translate(84,120);g.rotate(i*.7+.2);PO(g,[[0,0],[190,-22],[190,22]],'#fff');g.restore()}g.globalAlpha=1;
 g.save();g.translate(78,92);g.scale(2.7,2.7);g.beginPath();g.moveTo(-30,42);g.quadraticCurveTo(-26,20,-6,19);g.lineTo(8,19);g.quadraticCurveTo(27,21,31,42);g.fillStyle=p.roupa;g.fill();RR(g,-6,12,13,12,5,mix(p.pele,'#2a0f10',.25));cabeca(g,p,t%3.1<.12,fala?Math.abs(Math.sin(t*13)):0,triste);g.restore()}

// ---------- barcos ----------
function barco(g,x,y,s,tipo,t,o={}){g.save();g.translate(x,y+Math.sin(t*4)*2);g.scale(s,s);g.rotate(o.rot||0);
 if(tipo=='jet'){PO(g,[[-40,-6],[-34,-22],[-6,-22],[6,-34],[18,-32],[16,-20],[50,-14],[36,4],[-34,4]],'#e4472e');PO(g,[[-40,-6],[50,-14],[36,4],[-34,4]],'#ffc93c');LI(g,[[8,-32],[2,-44]],T,4);LI(g,[[-30,-22],[-6,-24]],'#24333b',9);
  if(!o.vazio)jaciBarco(g,-10,-24,t)}
 else{const c=tipo=='motor'?'#0aa6a0':tipo=='canoa'?'#8a5a34':'#2f7fc0';
  if(tipo!='canoa'){LI(g,[[-60,-18],[-70,4]],'#333c40',6);RR(g,-72,-34,20,20,5,tipo=='motor'?'#e4472e':'#5b666a');if(tipo=='motor')LI(g,[[-68,-28],[-58,-28]],'#fff',3)}
  if(o.carga)for(let i=0;i<o.carga;i++){RR(g,14+i*13-(i>1?20:0),-30-(i>1?13:0),13,13,2,'#c98a4b','#7a4a26',2)}
  if(!o.vazio)jaciBarco(g,-24,-14,t);
  if(o.gente)for(let i=0;i<Math.min(o.gente,5);i++){const p=[GENTE.Dita,GENTE.Zeca,GENTE.Tico,GENTE.Lia,GENTE['Vó Nena']][i];g.save();g.translate(4+i*12,-26+(i%2)*3);RR(g,-8,8,15,18,5,p.roupa);g.scale(.5,.5);cabeca(g,p,0);g.restore()}
  g.beginPath();g.moveTo(-64,-16);g.quadraticCurveTo(0,-10,74,-27);g.quadraticCurveTo(58,8,30,9);g.lineTo(-50,9);g.quadraticCurveTo(-62,2,-64,-16);g.fillStyle='#fff6df';g.fill();g.save();g.clip();g.fillStyle=c;g.fillRect(-80,-7,170,20);g.fillStyle='#e4472e';g.fillRect(-80,-8,170,4);g.fillStyle='#10302f33';g.fillRect(-80,3,170,9);g.restore();
  if(tipo!='canoa'){g.fillStyle='#fff6df';g.font='400 10px "Alfa Slab One",serif';g.fillText('BANZEIRO',-28,4)}}
 g.restore()}
function jaciBarco(g,x,y,t){const p=GENTE.Jaci;g.save();g.translate(x,y);LI(g,[[-2,0],[12,2]],p.calca,11);RR(g,-11,-32,22,34,8,p.roupa);LI(g,[[2,-24],[-14,-14],[-28,-16]],mix(p.pele,'#2a0f10',.15),6);LI(g,[[5,-24],[17,-14],[24,-20]],p.pele,6);g.translate(3,-48);g.scale(.86,.86);cabeca(g,p,t%3<.1);g.restore()}

// ---------- coisas ----------
const COISA={
 tronco(g,s){EL(g,0,6,46*s,8*s,'#10302f33');RR(g,-42*s,-12*s,84*s,20*s,10*s,'#7b4a2b');EL(g,40*s,-2*s,7*s,10*s,'#d9a066');EL(g,40*s,-2*s,3*s,5*s,'#a8693a');LI(g,[[-28*s,-5*s],[14*s,-6*s]],'#a8693a',3*s);LI(g,[[-12*s,-10*s],[-20*s,-28*s]],'#7b4a2b',7*s);EL(g,-22*s,-30*s,9*s,5*s,'#2f8f74',-.5)},
 pedra(g,s){EL(g,0,5,40*s,8*s,'#10302f33');PO(g,[[-34*s,5*s],[-26*s,-18*s],[-6*s,-32*s],[16*s,-26*s],[34*s,-4*s],[32*s,6*s]],'#5b5560');PO(g,[[-6*s,-32*s],[16*s,-26*s],[8*s,-10*s],[-14*s,-14*s]],'#8b8490');g.globalAlpha=.7;EL(g,0,6*s,40*s,4*s,'#dff5ee');g.globalAlpha=1},
 grana(g,s,t){g.rotate(Math.sin(t*4)*.12);RR(g,-15*s,-24*s,30*s,18*s,3*s,'#59b368','#1d5c3c',2.2*s);EL(g,0,-15*s,5.5*s,5.5*s,'#d6f0b4');g.fillStyle='#1d5c3c';g.font=`400 ${9*s}px "Alfa Slab One",serif`;g.textAlign='center';g.fillText('$',0,-11.6*s);g.textAlign='left'},
 nota(g,s,t){const y=-20+Math.sin(t*5)*3;EL(g,0,y*s,17*s,17*s,'#ffc93c');g.strokeStyle=T;g.lineWidth=2.5*s;g.stroke();EL(g,-4*s,(y+6)*s,4.5*s,3.6*s,T);LI(g,[[0,(y+5)*s],[0,(y-9)*s],[7*s,(y-6)*s]],T,3*s)},
 boto(g,s,t,o){const u=(t*.9+o.v)%1,y=-Math.sin(u*Math.PI)*42;g.translate(0,y*s);g.rotate(lerp(-.7,.7,u));g.beginPath();g.moveTo(-34*s,4*s);g.quadraticCurveTo(0,-26*s,28*s,-3*s);g.lineTo(44*s,1*s);g.quadraticCurveTo(20*s,14*s,-34*s,4*s);g.fillStyle='#f49bb0';g.fill();PO(g,[[-2*s,-13*s],[-10*s,-24*s],[8*s,-13*s]],'#e07d97');PO(g,[[-32*s,4*s],[-46*s,-7*s],[-42*s,12*s]],'#e07d97');EL(g,24*s,-4*s,1.8*s,1.8*s,T)},
 gente(g,s,t,o){EL(g,0,5,34*s,7*s,'#10000033');RR(g,-30*s,-6*s,60*s,9*s,3*s,'#a8693a');LI(g,[[-22*s,3*s],[-22*s,13*s]],'#6b3b22',5*s);LI(g,[[22*s,3*s],[22*s,13*s]],'#6b3b22',5*s);pessoa(g,0,-6*s,.62*s,o.quem,{t,aceno:1,sombra:1,triste:1,boca:.6});g.globalAlpha=.5+.5*Math.sin(t*8);g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.ellipse(0,4*s,42*s,13*s,0,0,TAU);g.stroke();g.globalAlpha=1},
 estaca(g,s){LI(g,[[0,8*s],[0,-46*s]],'#6b3b22',6*s);RR(g,-1,-46*s,22*s,13*s,2,'#e4472e')}};
// letra de barco: cor dividida, sombra e contorno
function letra(g,txt,x,y,tam,c1='#ffc93c',c2='#e4472e'){g.save();g.font=`400 ${tam}px "Alfa Slab One","Rockwell",serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(let i=Math.round(tam*.11);i>0;i-=2){g.strokeStyle=T;g.lineWidth=tam*.16;g.strokeText(txt,x+i*.7,y+i)}g.strokeStyle='#fff6df';g.lineWidth=tam*.09;g.strokeText(txt,x,y);const q=g.createLinearGradient(0,y-tam*.42,0,y+tam*.42);q.addColorStop(0,c1);q.addColorStop(.5,c1);q.addColorStop(.51,c2);q.addColorStop(1,c2);g.fillStyle=q;g.fillText(txt,x,y);g.restore()}
function casa(g,x,y,w,h,c,tel,o={}){for(let i=0;i<4;i++)LI(g,[[x+10+i*(w-20)/3,y],[x+10+i*(w-20)/3,y+(o.pe||0)]],'#5a3a26',7);g.fillStyle=c;g.fillRect(x,y-h,w,h);g.fillStyle='#00000018';for(let i=1;i<h/13;i++)g.fillRect(x,y-i*13,w,2);g.fillStyle='#10302f2a';g.fillRect(x,y-h,w,14);
 PO(g,[[x-16,y-h+4],[x+20,y-h-44],[x+w-20,y-h-44],[x+w+16,y-h+4]],tel);g.strokeStyle='#00000022';g.lineWidth=3;for(let i=1;i<8;i++){g.beginPath();g.moveTo(x-16+i*(w+32)/8,y-h+3);g.lineTo(x+20+i*(w-40)/8,y-h-43);g.stroke()}
 RR(g,x+w*.12,y-h*.68,w*.26,h*.68,3,o.porta||'#10302f');RR(g,x+w*.55,y-h*.66,w*.3,h*.34,3,o.luz?'#ffe08a':'#134a52','#fff6df',5);LI(g,[[x+w*.7,y-h*.66],[x+w*.7,y-h*.32]],'#fff6df',4);
 if(o.nome){const n=o.nome;g.font='400 17px "Alfa Slab One",serif';const L=g.measureText(n).width+22;RR(g,x+w/2-L/2,y-h-32,L,27,5,'#fff6df',T,3);g.fillStyle='#e4472e';g.textAlign='center';g.fillText(n,x+w/2,y-h-12);g.textAlign='left'}}
