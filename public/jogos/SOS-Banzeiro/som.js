// Rádio Banzeiro: ritmos originais gerados na hora (provisórios, até entrarem os artistas da região).
const Som=(()=>{let A,mst,mus,sfxG,on=true,est=0,ir=false,prox=0,pas=0,tenso=false,mot,musG,mOn=true,ch;
 const M=n=>440*2**((n-69)/12);
 const EST=[
  {n:'Porto',d:'tecnobrega',bpm:158,ac:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],mel:[76,0,79,76,0,74,72,0,74,0,76,72,0,69,0,0,72,0,76,72,0,71,67,0,71,0,74,71,0,67,0,0],bum:[1,0,0,1,0,0,1,0],cx:[0,0,0,0,1,0,0,1],onda:'square',b:12},
  {n:'Beiradão',d:'guitarrada',bpm:132,ac:[[60,64,67],[60,64,67],[55,59,65],[55,59,65]],mel:[72,76,79,76,81,79,76,0,72,76,79,76,81,0,79,0,71,74,77,74,79,77,74,0,71,74,77,79,77,74,71,0],bum:[1,0,0,1,1,0,0,0],cx:[0,0,1,0,0,0,1,0],onda:'triangle',b:0},
  {n:'Roda',d:'carimbó',bpm:144,ac:[[62,65,69],[62,65,69],[57,61,64],[62,65,69]],mel:[74,0,74,77,0,74,72,0,69,0,72,74,0,0,0,0,73,0,73,76,0,73,69,0,70,0,72,74,0,0,0,0],bum:[1,0,0,1,0,0,1,0],cx:[1,0,1,1,0,1,1,0],onda:'sawtooth',b:0}];
 function ini(){if(A)return A.resume();A=new(window.AudioContext||webkitAudioContext)();const c=A.createDynamicsCompressor();mst=A.createGain();mst.gain.value=on?.75:0;mst.connect(c).connect(A.destination);mus=A.createGain();mus.gain.value=0;musG=A.createGain();musG.gain.value=mOn?1:0;mus.connect(musG).connect(mst);sfxG=A.createGain();sfxG.gain.value=.8;sfxG.connect(mst);
  mot=A.createOscillator();const g=A.createGain(),f=A.createBiquadFilter();mot.type='sawtooth';mot.frequency.value=55;f.frequency.value=260;g.gain.value=0;mot.connect(f).connect(g).connect(mst);mot.start();mot.g=g;setInterval(tick,60)}
 function nota(f,t,d,v,o='triangle',to=mus){const a=A.createOscillator(),g=A.createGain();a.type=o;a.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0008,t+d);a.connect(g).connect(to);a.start(t);a.stop(t+d+.02);return a}
 let rb;function ruido(t,d,v,fr,to=mus,tp='highpass'){if(!rb){rb=A.createBuffer(1,A.sampleRate,A.sampleRate);const x=rb.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1}const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=rb;f.type=tp;f.frequency.value=fr;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(to);s.start(t,Math.random()*.5);s.stop(t+d)}
 const bumbo=(t,v)=>{nota(120,t,.17,v,'sine').frequency.exponentialRampToValueAtTime(42,t+.13)};
 function tick(){if(!A||A.state!='running'||!ir)return;if(prox<A.currentTime)prox=A.currentTime+.05;
  while(prox<A.currentTime+.18){const E=EST[est],p=pas%32,t=prox;
   if(tenso){if(p%4==0)bumbo(t,.8);if(p%8==6)bumbo(t,.5);if(p%2==0)nota(M([33,33,34,33][p>>3]),t,.16,.22,'sawtooth');if(p%16==0){const a=nota(620,t,.55,.09,'square');a.frequency.linearRampToValueAtTime(920,t+.5)}ruido(t,.03,.07,7000);prox+=60/150/2}
   else{const ac=E.ac[p>>3],m=E.mel[p];if(E.bum[p%8])bumbo(t,.62);if(E.cx[p%8])ruido(t,.09,.2,1900,mus,'bandpass');ruido(t,.03,p%2?.05:.09,7500);
    if([0,3,6].includes(p%8))nota(M(ac[0]-24+(p%8==6?7:0)),t,.2,.3,'triangle');if([2,5].includes(p%8))ac.forEach(n=>nota(M(n),t,.1,.05,'square'));
    if(m){nota(M(m),t,.24,E.onda=='triangle'?.2:.06,E.onda);if(est==1)nota(M(m-3),t,.2,.08,'triangle')}prox+=60/E.bpm/2}
   pas++}}
 return{ini,EST,get est(){return est},
  lib:[0],muda(){const l=this.lib;est=l[(l.indexOf(est)+1)%l.length];pas=0;return EST[est]},
  toca(v=.6){ir=true;tenso=false;if(A)mus.gain.setTargetAtTime(v,A.currentTime,.15)},
  tensao(){ir=true;tenso=true;pas=0;if(A)mus.gain.setTargetAtTime(.75,A.currentTime,.05)},
  para(){ir=false;if(A)mus.gain.setTargetAtTime(0,A.currentTime,.2)},
  mudo(){on=!on;if(A)mst.gain.setTargetAtTime(on?.75:0,A.currentTime,.03);return on},
  motor(v,f=1){if(A){mot.g.gain.setTargetAtTime(v,A.currentTime,.1);mot.frequency.setTargetAtTime(55*f,A.currentTime,.1)}},
  musica(v){mOn=v;if(A)musG.gain.setTargetAtTime(v?1:0,A.currentTime,.05)},
  mugido(){if(!A||A.state!='running')return;const t=A.currentTime,o=nota(150,t,1.1,.11,'sawtooth',sfxG);o.frequency.linearRampToValueAtTime(175,t+.3);o.frequency.linearRampToValueAtTime(118,t+1)},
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
     tosse(){ruido(t,.13,.45,700,sfxG,'bandpass');ruido(t+.24,.16,.5,600,sfxG,'bandpass')}})[n]?.()}}})();
