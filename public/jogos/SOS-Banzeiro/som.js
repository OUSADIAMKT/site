// Rádio Banzeiro: ritmos originais gerados na hora (provisórios, até entrarem os artistas da região).
const Som=(()=>{let A,mst,mus,sfxG,on=true,est=0,ir=false,prox=0,pas=0,tenso=false,mot,musG,mOn=true,ch,eco,ecoG,ag=0,chu;
 const M=n=>440*2**((n-69)/12);
 const EST=[
  {n:'Porto',d:'tecnobrega',bpm:158,ac:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],mel:[76,0,79,76,0,74,72,0,74,0,76,72,0,69,0,0,72,0,76,72,0,71,67,0,71,0,74,71,0,67,0,0],mb:[81,0,0,79,0,76,0,0,77,0,0,76,0,72,0,0,79,0,0,76,0,74,72,0,74,74,0,71,0,74,76,0],bum:[1,0,0,1,0,0,1,0],cx:[0,0,0,0,1,0,0,1],onda:'square',b:12},
  {n:'Beiradão',d:'guitarrada',bpm:132,ac:[[60,64,67],[60,64,67],[55,59,65],[55,59,65]],mel:[72,76,79,76,81,79,76,0,72,76,79,76,81,0,79,0,71,74,77,74,79,77,74,0,71,74,77,79,77,74,71,0],mb:[84,0,83,81,79,0,76,0,79,0,81,79,76,0,72,0,83,0,81,79,77,0,74,0,77,79,81,83,81,79,77,74],bum:[1,0,0,1,1,0,0,0],cx:[0,0,1,0,0,0,1,0],onda:'triangle',b:0},
  {n:'Roda',d:'carimbó',bpm:144,ac:[[62,65,69],[62,65,69],[57,61,64],[62,65,69]],mel:[74,0,74,77,0,74,72,0,69,0,72,74,0,0,0,0,73,0,73,76,0,73,69,0,70,0,72,74,0,0,0,0],mb:[81,0,81,79,0,77,0,74,77,0,79,77,0,74,0,0,76,0,76,77,0,76,0,73,74,0,72,69,0,74,0,0],bum:[1,0,0,1,0,0,1,0],cx:[1,0,1,1,0,1,1,0],onda:'sawtooth',b:0},
  {n:'Saudade',d:'brega',bpm:112,ac:[[57,60,64],[53,57,60],[55,59,62],[52,56,59]],mel:[76,0,0,74,72,0,71,0,69,0,0,72,0,0,0,0,71,0,0,72,74,0,71,0,68,0,0,71,0,0,0,0],mb:[81,0,79,0,76,0,0,0,77,0,76,0,72,0,0,0,74,0,72,0,71,0,74,0,76,0,0,80,0,0,0,0],bum:[1,0,0,1,1,0,0,0],cx:[0,0,1,0,0,0,1,0],onda:'triangle',b:0,ped:1},
  {n:'Beira-Mar',d:'lambada',bpm:146,ac:[[50,53,57],[55,58,62],[57,61,64],[50,53,57]],mel:[77,0,76,74,0,77,76,0,79,0,77,74,0,70,0,0,76,0,74,73,0,76,79,0,77,0,76,74,0,0,0,0],mb:[81,81,0,79,77,0,76,0,82,0,81,79,0,77,0,0,79,0,77,76,0,73,76,0,74,0,77,81,0,86,0,0],bum:[1,0,0,1,0,1,0,0],cx:[0,0,1,0,0,0,1,1],onda:'sawtooth',b:0},
  {n:'Banzeiro',d:'notícia e som do rio',bpm:72,calma:1,ac:[[48,55,64],[45,52,60],[41,48,57],[43,50,59]],mel:[0,0,0,0,79,0,0,0,0,0,76,0,0,0,0,0,0,0,72,0,0,0,0,0,74,0,0,0,0,0,0,0],mb:[84,0,0,0,0,0,79,0,0,0,0,0,76,0,0,0,0,0,0,0,81,0,0,0,0,0,79,0,0,0,0,0],bum:[0,0,0,0,0,0,0,0],cx:[0,0,0,0,0,0,0,0],onda:'triangle',b:0},
  {n:'Fundo do Rio',d:'transmissão desconhecida',bpm:168,ac:[[57,60,64],[55,59,62],[53,57,60],[52,56,59]],mel:[69,72,76,81,76,72,69,72,67,71,74,79,74,71,67,71,65,69,72,77,72,69,65,69,64,68,71,76,71,68,71,76],mb:[81,0,81,84,0,81,0,79,79,0,79,83,0,79,0,76,77,0,77,81,0,77,0,76,76,0,76,80,0,83,0,88],bum:[1,0,1,0,1,0,1,0],cx:[0,0,1,0,0,0,1,0],onda:'square',b:0}];
 function ini(){if(A)return A.resume();A=new(window.AudioContext||webkitAudioContext)();const c=A.createDynamicsCompressor();mst=A.createGain();mst.gain.value=on?.75:0;mst.connect(c).connect(A.destination);eco=A.createDelay(1);eco.delayTime.value=.26;{const f=A.createGain(),l=A.createBiquadFilter();f.gain.value=.34;l.type='lowpass';l.frequency.value=2100;eco.connect(l).connect(f).connect(eco);}mus=A.createGain();mus.gain.value=0;ecoG=A.createGain();ecoG.gain.value=.4;eco.connect(ecoG).connect(mus);musG=A.createGain();musG.gain.value=mOn?1:0;mus.connect(musG).connect(mst);sfxG=A.createGain();sfxG.gain.value=.8;sfxG.connect(mst);
  mot=A.createOscillator();const g=A.createGain(),f=A.createBiquadFilter();mot.type='sawtooth';mot.frequency.value=55;f.frequency.value=260;g.gain.value=0;mot.connect(f).connect(g).connect(mst);mot.start();mot.g=g;setInterval(tick,60)}
 function nota(f,t,d,v,o='triangle',to=mus){const a=A.createOscillator(),g=A.createGain();a.type=o;a.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);a.connect(g).connect(to);a.start(t);a.stop(t+d+.02);return a}
 let rb;function ruido(t,d,v,fr,to=mus,tp='highpass'){if(!rb){rb=A.createBuffer(1,A.sampleRate,A.sampleRate);const x=rb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=rb;f.type=tp;f.frequency.value=fr;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(to);s.start(t,Math.random()*.5);s.stop(t+d)}
 const bumbo=(t,v)=>{nota(120,t,.17,v,'sine').frequency.exponentialRampToValueAtTime(42,t+.13)};
 function tick(){if(!A||A.state!='running'||!ir)return;if(prox<A.currentTime)prox=A.currentTime+.05;
  while(prox<A.currentTime+.18){const E=EST[est],p=pas%32,t=prox;
   if(tenso){if(p%4==0)bumbo(t,.8);if(p%8==6)bumbo(t,.5);if(p%2==0)nota(M([33,33,34,33][p>>3]),t,.16,.22,'sawtooth');if(ag&&p%8==4)ruido(t,.12,.3,1500,mus,'bandpass');if(ag&&[0,3,5].includes(p%8))nota(M([69,69,70,68][p>>3]),t,.14,.09,'square');if(p%16==0){const a=nota(620,t,.55,.09,'square');a.frequency.linearRampToValueAtTime(920,t+.5)}ruido(t,.03,.07,7000);prox+=60/150/2}
   else if(E.calma){const c=(pas>>5)%2,ac=E.ac[p>>3],m=(c?E.mb:E.mel)[p];if(p%8==0)ac.forEach((n,i)=>nota(M(n),t+i*.05,3,.1,'sine'));if(m){nota(M(m),t,1.2,.1,'triangle');nota(M(m),t,.5,.05,'triangle',eco)}if(p%6==0)ruido(t,1.5,.05,500,mus,'lowpass');prox+=60/E.bpm/2}
   else{const c=(pas>>5)%8,ac=E.ac[p>>3],B=c%4==2,m=(B?E.mb:E.mel)[p],qb=c==6&&p<16,vir=c%4==3&&p>27;if(E.bum[p%8]&&!qb)bumbo(t,.62);if((E.cx[p%8]&&!qb)||vir)ruido(t,.09,vir?.26:.2,1900,mus,'bandpass');ruido(t,.03,p%2?.05:.09,7500);if(c>1&&p%4==2)ruido(t,.06,.05,5200,mus,'bandpass');
    if([0,3,6].includes(p%8))nota(M(ac[0]-24+(p%8==6?7:0)),t,.2,.3,'triangle');if([2,5].includes(p%8))ac.forEach(n=>nota(M(n),t,E.ped?.22:.1,.05,'square'));
    if(m){const v=E.onda=='triangle'?.19:.055;nota(M(m),t,.26,v,E.onda);nota(M(m)*1.004,t,.22,v*.5,E.onda);nota(M(m),t,.12,v*.5,E.onda,eco);if(est==1||B)nota(M(m-(est==1?3:12)),t,.2,.07,'triangle')}prox+=60/E.bpm/2}
   pas++}}
 return{ini,EST,get est(){return est},
  lib:[0,3,5],set est(v){est=v;pas=0},aperta(v){ag=v},pulo(){if(A&&A.state=='running'){ruido(A.currentTime,.22,.22,2400,sfxG,'bandpass');nota(1500,A.currentTime,.12,.05,'sine',sfxG).frequency.exponentialRampToValueAtTime(300,A.currentTime+.12);prox=A.currentTime+.24}},muda(){const l=this.lib;est=l[(l.indexOf(est)+1)%l.length];pas=0;return EST[est]},
  toca(v=.6){ir=true;tenso=false;if(A)mus.gain.setTargetAtTime(v,A.currentTime,.15)},
  tensao(){ir=true;tenso=true;pas=0;if(A)mus.gain.setTargetAtTime(.75,A.currentTime,.05)},
  para(){ir=false;if(A)mus.gain.setTargetAtTime(0,A.currentTime,.2)},
  mudo(){on=!on;if(A)mst.gain.setTargetAtTime(on?.75:0,A.currentTime,.03);return on},
  motor(v,f=1){if(A){mot.g.gain.setTargetAtTime(v,A.currentTime,.1);mot.frequency.setTargetAtTime(55*f,A.currentTime,.1)}},
  musica(v){mOn=v;if(A)musG.gain.setTargetAtTime(v?1:0,A.currentTime,.05)},
  mugido(){if(!A||A.state!='running')return;const t=A.currentTime,o=nota(150,t,1.1,.11,'sawtooth',sfxG);o.frequency.linearRampToValueAtTime(175,t+.3);o.frequency.linearRampToValueAtTime(118,t+1)},
  chuva(v){if(!A||A.state!='running')return;if(!chu){if(v<=0)return;const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const n=A.createBufferSource(),f=A.createBiquadFilter();chu=A.createGain();chu.gain.value=0;n.buffer=b;n.loop=true;f.type='lowpass';f.frequency.value=1700;n.connect(f).connect(chu).connect(mst);n.start()}chu.gain.setTargetAtTime(v,A.currentTime,.8)},
  chiado(v){if(!A||A.state!='running')return;if(!ch){if(v<=0)return;const b=A.createBuffer(1,A.sampleRate,A.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1;const n=A.createBufferSource(),f=A.createBiquadFilter();ch=A.createGain();ch.gain.value=0;n.buffer=b;n.loop=true;f.type='bandpass';f.frequency.value=2400;n.connect(f).connect(ch).connect(mst);n.start()}ch.gain.setTargetAtTime(v,A.currentTime,.04)},
  get on(){return on},
  pausa(p){if(A)p?A.suspend():A.resume()},
  sfx(n,k=0){if(!A||A.state!='running')return;const t=A.currentTime;
   ({grana(){nota(880*2**(Math.min(k,12)/12),t,.1,.16,'square',sfxG);nota(1320*2**(Math.min(k,12)/12),t+.05,.14,.13,'square',sfxG)},
     nota(){[72,76,79,84].forEach((n,i)=>nota(M(n),t+i*.05,.16,.16,'triangle',sfxG))},
     bate(){ruido(t,.28,.7,500,sfxG,'lowpass');nota(95,t,.25,.5,'sawtooth',sfxG).frequency.exponentialRampToValueAtTime(35,t+.2)},
     turbo(){ruido(t,.7,.4,900,sfxG,'bandpass');nota(140,t,.5,.25,'sawtooth',sfxG).frequency.exponentialRampToValueAtTime(520,t+.4)},
     salva(){[67,72,76,79].forEach((n,i)=>nota(M(n),t+i*.07,.25,.2,'triangle',sfxG))},
     tap(){nota(520,t,.05,.1,'triangle',sfxG)},letra(){nota(300+Math.random()*90,t,.025,.035,'square',sfxG)},
     ruim(){[62,58,53].forEach((n,i)=>nota(M(n),t+i*.14,.3,.18,'sawtooth',sfxG))},
     bom(){[60,64,67,72].forEach((n,i)=>nota(M(n),t+i*.09,.35,.17,'triangle',sfxG))},
     sirene(){for(let i=0;i<4;i++){const a=nota(520,t+i*.6,.58,.22,'square',sfxG);a.frequency.linearRampToValueAtTime(980,t+i*.6+.5)}},
     coracao(){for(let i=0;i<4;i++){nota(62,t+i*1.1,.3,.8,'sine',sfxG).frequency.exponentialRampToValueAtTime(34,t+i*1.1+.25);nota(54,t+i*1.1+.28,.3,.6,'sine',sfxG).frequency.exponentialRampToValueAtTime(30,t+i*1.1+.5)}},
     boiuna(){const a=nota(48,t,3.6,.5,'sawtooth',sfxG);a.frequency.linearRampToValueAtTime(82,t+1.4);a.frequency.linearRampToValueAtTime(34,t+3.4);ruido(t,3.2,.45,240,sfxG,'lowpass')},
     ovni(){for(let i=0;i<9;i++){const a=nota(700+i%2*180,t+i*.3,.34,.09,'sine',sfxG);a.frequency.linearRampToValueAtTime(i%2?700:1080,t+i*.3+.3)}},
     onca(){ruido(t,.9,.5,300,sfxG,'lowpass');const a=nota(95,t,.9,.3,'sawtooth',sfxG);a.frequency.linearRampToValueAtTime(140,t+.25);a.frequency.linearRampToValueAtTime(58,t+.85)},
     assobio(){const a=nota(1500,t,.5,.12,'sine',sfxG);a.frequency.linearRampToValueAtTime(2300,t+.2);a.frequency.linearRampToValueAtTime(1300,t+.48);nota(1900,t+.6,.4,.1,'sine',sfxG).frequency.linearRampToValueAtTime(2500,t+.9)},
     boto(){[1400,2100,1700].forEach((f,i)=>nota(f,t+i*.09,.12,.1,'sine',sfxG).frequency.linearRampToValueAtTime(f*1.35,t+i*.09+.1));ruido(t+.1,.4,.25,900,sfxG,'bandpass')},
     asas(){for(let i=0;i<10;i++)ruido(t+i*.09,.08,.16,1300,sfxG,'bandpass');[0,.3,.7].forEach(k=>nota(900,t+k,.14,.05,'sawtooth',sfxG).frequency.linearRampToValueAtTime(600,t+k+.13))},
     fom(){[0,.28].forEach(k=>{nota(310,t+k,.2,.2,'square',sfxG);nota(390,t+k,.2,.14,'square',sfxG)})},
     passaro(){const f=1900+Math.random()*1400;for(let i=0;i<3+(Math.random()*3|0);i++)nota(f,t+i*.13,.09,.025,'sine',sfxG).frequency.linearRampToValueAtTime(f*(1.1+Math.random()*.4),t+i*.13+.08)},
     trovao(){ruido(t,2.8,.7,160,sfxG,'lowpass');ruido(t+.15,.5,.4,500,sfxG,'lowpass')},
     segredo(){[64,71,76,83,88].forEach((n,i)=>nota(M(n),t+i*.09,.6,.16,'triangle',sfxG))},
     tosse(){ruido(t,.13,.45,700,sfxG,'bandpass');ruido(t+.24,.16,.5,600,sfxG,'bandpass')}})[n]?.()}}})();
