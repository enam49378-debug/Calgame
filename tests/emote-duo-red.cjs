// Emote de DOS personas por la red (Gojo y Geto, id 305): tres jugadores en la misma sala. Uno lo pone y pasea, otro se une y lo sigue detrás, el tercero mira.
// node tests/emote-duo-red.cjs
const{chromium}=require('playwright'),{spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),port=18947,out=path.join(root,'tests/artifacts/emote-duo');
fs.mkdirSync(out,{recursive:true});
const srv=spawn(process.execPath,[path.join(root,'server/server.js')],{env:{...process.env,PORT:String(port)},windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';srv.stdout.on('data',x=>log+=x);srv.stderr.on('data',x=>log+=x);
const wait=ms=>new Promise(r=>setTimeout(r,ms));let browser;
async function until(fn,que,timeout=40000){const start=Date.now();while(Date.now()-start<timeout){const v=await fn();if(v)return v;await wait(20);}throw Error('No pasó: '+que+' '+log.slice(-300));}
(async()=>{
 await until(()=>log.includes('localhost:'),'arranca el servidor');browser=await chromium.launch({headless:true,channel:'chrome',args:['--use-angle=d3d11','--enable-gpu']});const errors=[];
 const pages=[],nombres=['Ana','Beto','Caro'];
 for(const i of [0,1,2]){
  const p=await browser.newPage({viewport:{width:900,height:650}});p.on('pageerror',e=>errors.push(nombres[i]+': '+e.message));await p.addInitScript(()=>{requestAnimationFrame=()=>0;});
  await p.goto(`http://127.0.0.1:${port}/?rtc=off&q=3`,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>typeof __ev==='function'&&__ev('CITY.modelsReady&&!!window.CF_EMOTES'),null,{timeout:120000,polling:200});
  const ev0=p.evaluate.bind(p);p.evaluate=(fn,arg)=>ev0(({src,arg})=>window.__ev('('+src+')('+JSON.stringify(arg===undefined?null:arg)+')'),{src:fn.toString(),arg});   // las variables del juego solo se ven por __ev (localhost)
  await p.evaluate(async()=>{construirMundo();await loadCharSkins();});   // lo que hace COMENZAR, sin pasar por la portada
  await p.evaluate(async([i,n])=>{clearFighters();G.state='play';G.mp=true;G.paused=false;G.over=false;G.panelOpen=false;G.charId='javi';
   NET.room='relay';NET.local=true;NET.named=await localRoom('prueba-emote-duo');NET.myPeer=NET.named.myId;NET.joinT=1000+i;
   const f=new Fighter({name:n,char:G.charId,isPlayer:true});G.player=f;G.fighters.push(f);f.pos.set([0,1.5,3][i],0,[10,12.5,12][i]);f.yaw=0;f.iframes=0;cam.yaw=0;netSendPlay();
   // un cuadro del juego, a tiempo real: controles, emote, física, animación y red
   window.__paso=()=>{const now=performance.now(),dt=Math.min(.1,Math.max(.004,(now-(window.__ult||now-16))/1000));window.__ult=now;window.__dt=dt;G.time+=dt;netTick(dt);const p=G.player;p.iframes=0;applyCtl(p,playerCtl(),dt);updateAction(p,dt);physics(p,dt);tickTimers(p,dt);animate(p,dt);netSendPlay();const M=window.__ms||(window.__ms=[]);M.push([performance.now()-now,dt*1000]);if(M.length>200)M.shift();};
   window.__otro=n=>[...NET.proxies.values()].find(x=>x.name===n);
   window.__ve=n=>{const f=G.player.name===n?G.player:__otro(n);return f&&{x:f.pos.x,z:f.pos.z,yaw:f.model.root.rotation.y,em:f.action&&f.action.isEmote?f.action.emote:0,rol:f.action&&f.action.rol||0,clip:f.action&&f.action.emoteClip,reloj:f.action&&f.action.reloj,lata:!!(f.action&&f.action.lata),arma:!!(f.spear&&f.spear.visible)};};
   window.__pareja=()=>{const L=__ve('Ana'),S=__ve('Beto');if(!L||!S)return null;const dx=S.x-L.x,dz=S.z-L.z,F=[Math.sin(L.yaw),Math.cos(L.yaw)];return{L,S,dist:Math.hypot(dx,dz),atras:-(dx*F[0]+dz*F[1]),lado:Math.abs(dx*F[1]-dz*F[0]),giro:Math.abs(wrapA(L.yaw-S.yaw)),desfase:L.reloj==null||S.reloj==null?null:Math.abs(L.reloj-S.reloj),cuadro:window.__dt};};
  },[i,nombres[i]]);pages.push(p);
 }
 const [a,b,c]=pages,pump=async(n=1)=>{for(let k=0;k<n;k++){await Promise.all(pages.map(p=>p.evaluate(()=>__paso())));await wait(4);}},pumpS=async s=>{const t=Date.now();while(Date.now()-t<s*1000)await pump();};
 const boton=p=>p.evaluate(()=>{const b=document.getElementById('emunir');return b.classList.contains('on')?b.querySelector('b').textContent:'';});
 const estado=async()=>JSON.stringify(await Promise.all(pages.map(p=>p.evaluate(()=>({yo:G.player.name,boton:document.getElementById('emunir').className,n:NET.proxies.size,v:['Ana','Beto','Caro'].map(n=>__ve(n)),red:[...NET.proxies.values()].map(x=>[x.name,x.net&&x.net.em,x.net&&x.net.emp,x.net&&x.net.emq,x.net&&x.net.emt])})))),null,1);
 const cuando=(fn,que)=>until(async()=>{await pump();return fn();},que).catch(async e=>{e.message+='\n'+await estado();throw e;});
 const ve=(p,n)=>p.evaluate(n=>__ve(n),n),pareja=()=>Promise.all(pages.map(p=>p.evaluate(()=>__pareja())));
 const rep={};
 await cuando(async()=>(await Promise.all(pages.map(p=>p.evaluate(()=>NET.proxies.size)))).every(n=>n===2),'los tres se ven');
 // 1 · Ana lo pone sola: todos la ven con el papel de adelante y a los otros dos les sale «Unirse»
 await a.evaluate(()=>CF_EMOTES.play(G.player,305));
 await cuando(async()=>(await ve(b,'Ana')).rol===1&&(await ve(c,'Ana')).rol===1&&(await ve(a,'Ana')).rol===1,'todos ven a Ana en el emote');
 assert.equal((await ve(c,'Ana')).clip,'em_305');assert.equal(await boton(a),'');
 await cuando(async()=>await boton(b)==='Unirse'&&await boton(c)==='Unirse','botón Unirse');
 // 2 · Beto se une con la tecla E: va detrás, con la lata, y a Caro se le va el botón
 await b.keyboard.press('KeyE');
 await cuando(async()=>(await Promise.all(pages.map(p=>ve(p,'Beto')))).every(q=>q.rol===2&&q.lata&&q.clip==='em_305_2'&&!q.arma),'todos ven a Beto unido');
 await cuando(async()=>await boton(c)===''&&await boton(b)==='Salir','Caro ya no puede unirse');
 await pumpS(1.5);
 console.log('cuadro ms (cálculo, total):',JSON.stringify(await Promise.all(pages.map(p=>p.evaluate(()=>[0,1].map(i=>+(__ms.reduce((s,x)=>s+x[i],0)/__ms.length).toFixed(1)))))));
 rep.quietos=await pareja();for(const q of rep.quietos){assert.ok(Math.abs(q.atras-1.9)<.08&&q.lado<.08,'detrás a 1,9 m: '+JSON.stringify(q));assert.ok(q.giro<.08&&q.desfase<.25,'mirando igual y al mismo paso: '+JSON.stringify(q));}
 // 3 · Ana camina, dobla y vuelve: Beto la sigue en las tres pantallas aunque toque otras teclas
 const tecla=(p,k,on)=>p.evaluate(([k,on])=>{keys[BINDS[k]]=on;},[k,on]),z0=(await ve(a,'Ana')).z;
 await tecla(a,'forward',true);await tecla(b,'left',true);const min=[9,9,9],max=[0,0,0];
 const mira=async s=>{const t=Date.now();while(Date.now()-t<s*1000){await pump();(await pareja()).forEach((q,i)=>{min[i]=Math.min(min[i],q.dist);max[i]=Math.max(max[i],q.dist);assert.equal(q.S.rol,2);assert.equal(q.L.rol,1);});}};
 await mira(2);rep.caminando=await pareja();const z1=(await ve(a,'Ana')).z;assert.ok(z1-z0>2.5,'Ana avanza: '+(z1-z0));
 for(const q of rep.caminando)assert.ok(q.atras>1.6&&q.atras<2.5&&q.lado<.25,'la sigue por detrás: '+JSON.stringify(q));
 await tecla(a,'forward',false);await tecla(a,'right',true);await mira(1.5);await tecla(a,'right',false);await tecla(a,'back',true);await mira(2);await tecla(a,'back',false);await tecla(b,'left',false);await mira(1.2);
 rep.vuelta=await pareja();rep.distancia={min,max};for(const q of rep.vuelta)assert.ok(Math.abs(q.atras-1.9)<.12&&q.lado<.12&&q.giro<.12,'al parar vuelve a su lugar: '+JSON.stringify(q));
 for(let i=0;i<3;i++)assert.ok(min[i]>1.2&&max[i]<3.2,'nunca se atraviesan ni se separan: '+JSON.stringify(rep.distancia));
 // 4 · Beto se suelta con el botón: Ana sigue sola y Caro puede unirse; después Ana salta y termina para las dos
 await b.evaluate(()=>document.getElementById('emunir').click());
 await cuando(async()=>(await Promise.all(pages.map(p=>ve(p,'Beto')))).every(q=>!q.em&&q.arma),'Beto suelto para todos');assert.equal((await ve(c,'Ana')).rol,1);
 await c.evaluate(()=>{G.player.pos.set(G.player.pos.x,0,0);const A=__otro('Ana');G.player.pos.set(A.pos.x+2,0,A.pos.z+1);});
 await cuando(async()=>await boton(c)==='Unirse','el lugar queda libre para Caro');await c.evaluate(()=>document.getElementById('emunir').click());
 await cuando(async()=>(await Promise.all(pages.map(p=>ve(p,'Caro')))).every(q=>q.rol===2),'Caro unida');
 await tecla(a,'jump',true);await pumpS(.3);await tecla(a,'jump',false);
 await cuando(async()=>(await Promise.all(pages.flatMap(p=>[ve(p,'Ana'),ve(p,'Caro')]))).every(q=>!q.em),'al saltar Ana termina para las dos en las tres pantallas');
 // 5 · Dos a la vez: solo entra una · golpe: se corta · desconexión de quien lo puso: la otra queda libre
 await pumpS(1);await a.evaluate(()=>CF_EMOTES.play(G.player,305));
 for(const p of [b,c])await p.evaluate(()=>{const A=__otro('Ana');G.player.pos.set(A.pos.x+(G.player.name==='Beto'?1.5:-1.5),0,A.pos.z+1.5);});
 await cuando(async()=>await boton(b)==='Unirse'&&await boton(c)==='Unirse','los dos pueden unirse');
 await Promise.all([b,c].map(p=>p.evaluate(()=>document.getElementById('emunir').click())));await pumpS(2.5);
 rep.dosALaVez=await Promise.all([ve(a,'Beto'),ve(a,'Caro')]);assert.equal(rep.dosALaVez.filter(q=>q.rol===2).length,1,'solo una persona 2');
 const dentro=rep.dosALaVez[0].rol===2?b:c,quien=dentro===b?'Beto':'Caro';
 await dentro.evaluate(()=>{G.player.stun=.4;G.player.hurtT=.3;});await cuando(async()=>!(await ve(a,quien)).em,'un golpe lo corta');assert.equal((await ve(dentro,'Ana')).rol,1);
 await cuando(async()=>await boton(dentro)==='Unirse','puede volver');await dentro.evaluate(()=>document.getElementById('emunir').click());await cuando(async()=>(await ve(dentro,quien)).rol===2,'volvió');
 await a.close();pages.splice(0,1);await cuando(async()=>!(await ve(dentro,quien)).em,'si Ana se desconecta, la otra queda libre');
 const libre=await dentro.evaluate(()=>({accion:!!G.player.action,arma:G.player.spear.visible}));assert.deepEqual(libre,{accion:false,arma:true});
 rep.ok=true;rep.errors=errors;fs.writeFileSync(path.join(out,'red.json'),JSON.stringify(rep,null,1));console.log(JSON.stringify({ok:true,distancia:rep.distancia,quietos:rep.quietos.map(q=>[q.atras,q.lado,q.giro,q.desfase]),caminando:rep.caminando.map(q=>[q.atras,q.lado,q.giro,q.desfase]),errors}));if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();srv.kill();});
