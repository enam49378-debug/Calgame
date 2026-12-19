// Música y ambiente sonoro
// Se separó de js/game.js. game.js crea el módulo en el mismo lugar donde estaba el código, pasándole lo que necesita.
window.CF_UI = window.CF_UI || {};

window.CF_UI.crearMusicaAmbiente = function crearMusicaAmbiente(D) {
  'use strict';
  const { ACTIVE_DIALOGUE, AUDIO_CFG, AUDIO_LEVELS, BEACH, CHARACTER_VOICE_FILES, CHARS, CITY, G, HTML_AUDIO_LEVELS, SHORE, STAGE, SUN_DIR, WX, _c, camera, clamp, initAudio, musFile, playBufferSound, playHtmlEffect, playTrackedAudio, refreshHtmlAudio, releaseHtmlAudio, sndUrl, soundCategory, soundChannel, stopMenuVoice, syncAudioControls, trackHtmlAudio, ultMusicRel } = D;

// ================= Música: menú y peleas (archivos en musica/) =================
const MUS = {
  tracks: {
    menu:[musFile('menu2','musica/calfight_arcade.mp3'),musFile('menu3','musica/calfight_nocturno.mp3'),musFile('menu','musica/menu.mp3')],
    fight:[musFile('fight1','musica/pelea1.mp3'),musFile('fight2','musica/pelea2.mp3'),musFile('fight3','musica/pelea3.mp3')]
  },
  track:null,old:null,want:'',idx:-1,menuIdx:-1,vol:.32,on:true,duck:1,failed:new Set()
};
try { MUS.on = localStorage.getItem('bsb_music') !== '0'; const v = parseFloat(localStorage.getItem('bsb_music_vol')); if (v >= 0 && v <= 1) MUS.vol = v; } catch (e) { }
// Ganancias de las pistas incluidas, medidas con FFmpeg y referidas a -16 LUFS.
const MUSIC_TRIM = {"musica/calfight_arcade.mp3":0.977,"musica/calfight_nocturno.mp3":0.966,"musica/green_room.mp3":0.87,"personajes/sunn/Skills/Ulti/Sound/ulti.mp3":0.841,"personajes/capitan/Skills/Ulti/Sound/ulti.mp3":0.813,"musica/calfight_intro.mp3":1.123,"musica/hypnotic_choques_arcade.mp3":1.0,"musica/hypnotic_choques_identico.mp3":1.0,"musica/hypnotic_choques_intermedio.mp3":1.0,"musica/hypnotic_data_arcade.mp3":1.0,"musica/hypnotic_data_intermedio.mp3":1.0,"musica/hypnotic_data_original.mp3":1.0,"musica/menu.mp3":0.989,"musica/pelea1.mp3":0.989,"musica/pelea2.mp3":1.002,"musica/pelea3.mp3":1.038,"musica/she_bugging_game.mp3":1.0,"musica/she_bugging_loop.mp3":1.0,"emotes/teto_birdbrain/assets/cancion.ogg":0.84,"emotes/teto_birdbrain/assets/cancion.mp3":1.0,"personajes/gato/Skills/Ulti/Sound/ulti.mp3":0.998,"personajes/javi/Skills/Ulti/Sound/ulti.mp3":0.845,"personajes/jesuluto/Skills/Ulti/Sound/ulti.mp3":0.844,"personajes/mattux/Skills/Ulti/Sound/ulti.mp3":0.846,"personajes/randi/Skills/Ulti/Sound/ulti.mp3":0.845,"personajes/redbird/Skills/Ulti/Sound/ulti.mp3":0.846,"personajes/rocket/Skills/Ulti/Sound/ulti.mp3":0.847,"personajes/sebolla/Skills/Ulti/Sound/ulti.mp3":0.536,"personajes/sekza/Skills/Ulti/Sound/ulti.mp3":0.844,"personajes/ukyo/Skills/Ulti/Sound/ulti.mp3":0.845};
function musicTrim(src,id){return (MUSIC_TRIM[src]??1)*(AUDIO_CFG.music[id]?.vol??1);}
function makeMusicTrack(src,id,loop,preloaded){
  const el=preloaded||new Audio(src);
  el.loop=loop;el.preload='auto';
  const track=trackHtmlAudio(el,0,'music');
  track.trim=musicTrim(src,id);
  if(MUS.on)playTrackedAudio(track,true);
  return track;
}
function musicPlay(src,id,loop){
  if(MUS.old)releaseHtmlAudio(MUS.old);
  MUS.old=MUS.track;
  const track=MUS.track=makeMusicTrack(src,id,loop);
  if(!loop){
    const mode=MUS.want;
    const next=()=>{if(MUS.track===track&&MUS.want===mode){if(mode==='fight')musicNextFight();else if(mode==='menu')musicNextMenu();}};
    track.el.addEventListener('ended',next,{once:true});
    track.el.addEventListener('error',()=>{MUS.failed.add(src);next();},{once:true});
  }
}
function musicNextFrom(rawList,idxKey,idOf){
  const list=Array.isArray(rawList)?rawList:[rawList];
  const candidates=list.map((src,i)=>({src,i})).filter(x=>x.src&&!MUS.failed.has(x.src));
  if(!candidates.length){MUS.track=null;return;}
  const other=candidates.filter(x=>x.i!==MUS[idxKey]),choices=other.length?other:candidates;
  const pick=choices[Math.floor(Math.random()*choices.length)];
  MUS[idxKey]=pick.i;
  musicPlay(pick.src,idOf(pick.i),false);
}
function musicNextMenu(){musicNextFrom(MUS.tracks.menu,'menuIdx',i=>i===2?'menu':'menu'+(i+2));}
function musicNextFight(){musicNextFrom(MUS.tracks.fight,'idx',i=>'fight'+(i+1));}
function fadeAudioTrack(track,target,dt,rise=.25,fall=.17){
  track.base+=(target-track.base)*(1-Math.exp(-dt/(target>track.base?rise:fall)));
  refreshHtmlAudio(track);
}
function dialogueAudible(){
  if(AUDIO_LEVELS.voices===0)return false;
  const now=performance.now();
  for(const voice of ACTIVE_DIALOGUE){
    if(voice.until<=now){ACTIVE_DIALOGUE.delete(voice);continue;}
    if(voice.level>.22 && (!voice.htmlRecord||!voice.htmlRecord.el.paused))return true;
  }
  for(const record of HTML_AUDIO_LEVELS)if(record.category==='voices'&&record.el.volume>.1&&!record.el.paused)return true;
  return false;
}
function updateMusic(dt){
  const xs=G.state==='play'&&window.CF_MUS_SCENE?CF_MUS_SCENE():null;   // {id, src}: pista propia de una zona (el abismo)
  // mientras está la pantalla de carga no suena la música del menú (la portada trae la suya con fade)
  const want=xs?'x:'+xs.id:G.state==='menu'&&window.__loaderReady?'menu':G.state==='play'?'fight':'';
  if(want!==MUS.want){
    if(MUS.want==='menu')stopMenuVoice();
    MUS.want=want;
    if(xs){musicPlay(xs.src,'x_'+xs.id,true);if(MUS.track&&MUS.track.el)MUS.track.el.addEventListener('error',()=>{if(window.CF_MUS_FAIL)CF_MUS_FAIL(xs.id);},{once:true});}
    else if(want==='menu'){MUS.failed.clear();musicNextMenu();}
    else if(want==='fight'){MUS.failed.clear();musicNextFight();}
    else {if(MUS.old)releaseHtmlAudio(MUS.old);MUS.old=MUS.track;MUS.track=null;}
  }
  const speech=dialogueAudible()? .50 : 1;
  MUS.duck+=(speech-MUS.duck)*(1-Math.exp(-dt/(speech<MUS.duck?.09:.42)));
  const pause=G.paused?.45:1;
  const ultimate=ULT_MUS.track;
  if(ultimate){
    if(!HTML_AUDIO_LEVELS.has(ultimate))ULT_MUS.track=null;
    else {
      if(G.state!=='play'||G.over||!MUS.on||ultimate.el.ended)ULT_MUS.fade=true;
      // la musica de la ulti manda: suena un poco mas fuerte que la de pelea y solo baja un poco con las voces
      fadeAudioTrack(ultimate,ULT_MUS.fade?0:MUS.vol*ultimate.trim*1.25*pause*(.4+.6*MUS.duck),dt,.08,.35);
      if(ULT_MUS.fade&&ultimate.base<.003){releaseHtmlAudio(ultimate);ULT_MUS.track=null;}
    }
  }
  const ultScoring=ULT_MUS.track&&!ULT_MUS.fade&&!ULT_MUS.track.el.paused;
  // música de emotes: una voz por luchador (la tuya y la de los que están cerca), aparte de la música del juego
  const emoteMax=updateEmoteVoices(dt,pause,ultScoring);
  const scoring=!!(ultScoring||emoteMax>.25);
  const sceneGain=(scoring?0:(G.cine||STAGE.on)?.47:1)*(ultScoring?1:1-clamp(emoteMax*1.4,0,1));   // durante la ulti o un emote con canción cerca, la canción de la pelea se calla
  if(MUS.track)fadeAudioTrack(MUS.track,MUS.vol*MUS.track.trim*pause*sceneGain*MUS.duck,dt,scoring?.25:.6,scoring?.12:.17);
  if(MUS.old){fadeAudioTrack(MUS.old,0,dt,.25,.20);if(MUS.old.base<.003){releaseHtmlAudio(MUS.old);MUS.old=null;}}
  // red de seguridad: nunca debe sonar más de una música a la vez (se apaga cualquier pista suelta que no sea la actual, la anterior en fundido, la de ulti, emote o título)
  if((MUS.sweepT=(MUS.sweepT||0)-dt)<=0){MUS.sweepT=.5;const keep=new Set([MUS.track,MUS.old,ULT_MUS.track,D.TITLE.mus]);for(const r of [...HTML_AUDIO_LEVELS])if(r.category==='music'&&!keep.has(r))releaseHtmlAudio(r);
    if(G.state==='play'&&D.TITLE.mus&&!D.TITLE.on)releaseHtmlAudio(D.TITLE.mus),D.TITLE.mus=null;}
}
const ULT_MUS = {track:null,pre:null,fade:false};
// ================= Música de emotes (como en Fortnite) =================
// - Va aparte de la música del juego: tiene su propio volumen (Ajustes > «Música de emotes») y su propio interruptor; la tecla M y el
//   volumen de «Música» no la tocan.
// - Cada luchador que hace un emote con canción tiene SU voz: se oye la tuya y la de quienes están cerca (se reciben por la red con el
//   emote, igual que la animación). Suenan desde que empieza el emote aunque estén lejos (en silencio), así al acercarte ya van por
//   donde van. El volumen baja con la distancia y se reparte entre izquierda y derecha según dónde esté el que baila.
// - Si varios hacen el mismo emote a la vez, solo se oye el más cercano (no se pisa). Máximo 4 voces a la vez.
const EMUS = {on:true};
try{EMUS.on=localStorage.getItem('bsb_emote_music')!=='0';}catch(e){}
window.CF_EMUS=EMUS;
const EMOTE_MUS = {pre:{},bufs:{},loading:{},voices:new Map(),maxGain:0};
EMUS.voces=EMOTE_MUS.voices;   // para depurar: CF_EMUS.voces
const EMOTE_NEAR=7, EMOTE_FAR=42, EMOTE_BASE=.37, EMOTE_MAX_VOICES=4;
function loadEmoteBuffer(src){
  if(!src||location.protocol==='file:'||typeof fetch!=='function')return Promise.resolve(null);
  if(EMOTE_MUS.bufs[src])return Promise.resolve(EMOTE_MUS.bufs[src]);
  if(EMOTE_MUS.loading[src])return EMOTE_MUS.loading[src];
  const priv=/^priv:/.test(src);   // "priv:<clave>" = canción original solo para Owner/Calsito (Firestore, ver CF_PRIV_MUSIC)
  const bytes=priv?(window.CF_PRIV_MUSIC?CF_PRIV_MUSIC.bytes(src.slice(5)):Promise.resolve(null)):fetch(src).then(r=>r.ok?r.arrayBuffer():Promise.reject());
  const p=bytes.then(ab=>{
    if(!ab)return Promise.reject();
    if(!D.AC)initAudio();
    return D.AC?D.AC.decodeAudioData(priv?ab.slice(0):ab):Promise.reject();
  }).then(buf=>{EMOTE_MUS.bufs[src]=buf;if(priv&&window.CF_PRIV_MUSIC)CF_PRIV_MUSIC.listo[src.slice(5)]=true;return buf;}).catch(()=>null).finally(()=>{delete EMOTE_MUS.loading[src];});
  EMOTE_MUS.loading[src]=p;
  return p;
}
function emoteMusicPreload(src){
  if(!src)return;
  if(location.protocol!=='file:')loadEmoteBuffer(src);
  if(!/^priv:/.test(src)&&!EMOTE_MUS.pre[src]){try{const el=new Audio(src);el.preload='auto';EMOTE_MUS.pre[src]=el;}catch(e){}}
}
function killEmoteVoice(v){
  if(v.node){try{v.node.onended=null;v.node.stop();}catch(e){}try{v.node.disconnect();}catch(e){}v.node=null;}
  if(v.pan){try{v.pan.disconnect();}catch(e){}v.pan=null;}
  if(v.gain){try{v.gain.disconnect();}catch(e){}v.gain=null;}
  if(v.html){releaseHtmlAudio(v.html);v.html=null;}
  if(EMOTE_MUS.voices.get(v.f)===v)EMOTE_MUS.voices.delete(v.f);
}
// Con `span` [inicio, fin] (segundos) la cancion suena entera UNA vez y despues repite solo ese tramo: la intro no vuelve a sonar.
function emoteVoiceOffset(v,dur){
  const act=v.f&&v.f.action;if(!(act&&act.isEmote&&act.emote===v.id&&dur>0))return 0;
  const t=act.t||0,sp=v.span;
  if(sp&&sp[1]>sp[0]&&sp[1]<=dur+.01)return t<sp[1]?t:sp[0]+((t-sp[0])%(sp[1]-sp[0]));
  return t%dur;
}
function startEmoteNode(v,buf){
  if(!D.AC||!buf)return false;
  const out=D.emoteBus||D.master; if(!out)return false;
  if(D.AC.state==='suspended'||D.AC.state==='interrupted'){try{D.AC.resume();}catch(e){}}
  const src=D.AC.createBufferSource(), g=D.AC.createGain();
  src.buffer=buf; src.loop=v.loop;
  if(v.loop){if(v.span&&v.span[1]>v.span[0]){src.loopStart=v.span[0];src.loopEnd=Math.min(v.span[1],buf.duration);}else{src.loopStart=0;src.loopEnd=buf.duration;}}
  g.gain.setValueAtTime(0,D.AC.currentTime);
  src.connect(g);
  if(D.AC.createStereoPanner){const pn=D.AC.createStereoPanner();g.connect(pn);pn.connect(out);v.pan=pn;}else g.connect(out);
  src.onended=()=>{if(v.node===src&&!src.loop)v.fade=true;};
  src.start(0,emoteVoiceOffset(v,buf.duration));
  v.node=src;v.gain=g;
  return true;
}
function startEmoteHtml(v){
  if(/^priv:/.test(v.src))return;   // la canción privada solo suena ya decodificada (si no, el juego usa la pública)
  const pre=EMOTE_MUS.pre[v.src]||null;if(pre){try{pre.currentTime=0;}catch(e){}}EMOTE_MUS.pre[v.src]=null;
  const el=pre||new Audio(v.src);
  el.loop=v.loop&&!(v.span&&v.span[1]>v.span[0]);el.preload='auto';
  if(v.loop&&v.span&&v.span[1]>v.span[0]){const sp=v.span;let last=0;el.addEventListener('timeupdate',()=>{if(el.currentTime>=sp[1]-.08&&el.currentTime>=last){try{el.currentTime=sp[0];}catch(e){}}last=el.currentTime;});el.addEventListener('ended',()=>{try{el.currentTime=sp[0];el.play();}catch(e){}});}
  const rec=trackHtmlAudio(el,0,'emotes');   // categoría propia: no depende de la música del juego
  rec.trim=v.trim;
  v.html=rec;
  playTrackedAudio(rec,true);
  emoteMusicPreload(v.src);
}
function emoteMusic(f,id,src,loop=true,span=null){
  if(!EMUS.on||!src||!f)return;
  stopEmoteMusic(f,true);                                  // un emote con canción por luchador
  const v={f,id,src,loop:!!loop,span:Array.isArray(span)?span:null,trim:musicTrim(src,'emote_'+id),node:null,gain:null,pan:null,html:null,base:0,fade:false,g:0};
  EMOTE_MUS.voices.set(f,v);
  if(!D.AC)initAudio();
  if(D.AC&&location.protocol!=='file:'){
    const go=buf=>{
      if(EMOTE_MUS.voices.get(f)!==v||v.fade)return;
      if(!f.alive||!f.action||!f.action.isEmote||f.action.emote!==id)return;
      if(buf&&startEmoteNode(v,buf))return;
      startEmoteHtml(v);
    };
    if(EMOTE_MUS.bufs[src])go(EMOTE_MUS.bufs[src]);else loadEmoteBuffer(src).then(go);
    return;
  }
  startEmoteHtml(v);
}
function stopEmoteMusic(f,immediate=false){
  const list=f?[EMOTE_MUS.voices.get(f)].filter(Boolean):[...EMOTE_MUS.voices.values()];
  for(const v of list){if(immediate)killEmoteVoice(v);else v.fade=true;}
}
// volumen (por distancia) y paneo de la voz de cada luchador; devuelve el volumen más alto que se está oyendo
function updateEmoteVoices(dt,pause,ultScoring){
  const E=EMOTE_MUS;
  if(!E.voices.size){E.maxGain=0;return 0;}
  const cam=camera&&camera.matrixWorld?camera.matrixWorld.elements:null;
  const off=G.state!=='play'||G.over||!EMUS.on;
  const live=[];
  for(const v of [...E.voices.values()]){
    const f=v.f,act=f&&f.action;
    const stopped=!f||!f.alive||!G.fighters?.includes?.(f)||!act||!act.isEmote||act.emote!==v.id;
    const htmlGone=v.html&&!HTML_AUDIO_LEVELS.has(v.html);
    const htmlDone=v.html&&!v.html.el.loop&&!(v.loop&&v.span)&&v.html.el.ended;
    if(stopped||off||htmlGone||htmlDone)v.fade=true;
    let g=1,pn=0;
    if(!f.isPlayer&&camera&&f.pos){
      const dx=f.pos.x-camera.position.x,dy=f.pos.y-camera.position.y,dz=f.pos.z-camera.position.z,d=Math.hypot(dx,dy,dz);
      const k=clamp(1-Math.max(0,d-EMOTE_NEAR)/(EMOTE_FAR-EMOTE_NEAR),0,1);
      g=k*k*(3-2*k);
      if(cam&&d>1.5)pn=clamp((dx*cam[0]+dy*cam[1]+dz*cam[2])/d,-1,1)*.8*Math.min(1,(d-1.5)/4);
    }
    v.g=v.fade?0:g;v.pn=pn;
    if(!v.fade)live.push(v);
  }
  // mismo emote sonando varias veces: solo la más cercana; y como mucho EMOTE_MAX_VOICES a la vez
  const bySrc=new Map();
  for(const v of live){const w=bySrc.get(v.src);if(!w||v.g>w.g||(v.g===w.g&&v.f.isPlayer))bySrc.set(v.src,v);}
  const top=[...bySrc.values()].sort((a,b)=>b.g-a.g).slice(0,EMOTE_MAX_VOICES);
  for(const v of live)if(!top.includes(v))v.g=0;
  let maxG=0;
  for(const v of [...E.voices.values()]){
    const tgt=(v.fade||ultScoring)?0:EMOTE_BASE*v.trim*pause*(.5+.5*MUS.duck)*v.g;
    const k=1-Math.exp(-dt/(tgt>v.base?.08:.18));
    v.base+=(tgt-v.base)*k;
    const playing=!!v.node||(v.html&&!v.html.el.paused);
    if(playing&&!v.fade&&!ultScoring)maxG=Math.max(maxG,v.g);
    if(v.gain&&D.AC){try{v.gain.gain.setTargetAtTime(clamp(v.base,0,1.5),D.AC.currentTime,.02);if(v.pan)v.pan.pan.setTargetAtTime(v.pn,D.AC.currentTime,.05);}catch(e){}}
    if(v.html)fadeAudioTrack(v.html,tgt,dt,.08,.18);
    if(v.fade&&(v.html?v.html.base:v.base)<.003)killEmoteVoice(v);
  }
  E.maxGain=maxG;
  return maxG;
}
function toggleEmoteMusic(){
  EMUS.on=!EMUS.on;
  try{localStorage.setItem('bsb_emote_music',EMUS.on?'1':'0');}catch(e){}
  if(!EMUS.on)stopEmoteMusic(null,true);
  syncAudioControls();
  if(G.state==='play')D.addFeedText(EMUS.on?'Música de emotes activada':'Música de emotes desactivada','#9fd3ff');
}
function ultMusicPreload(id){
  try{const el=new Audio(musFile('ult_'+id,ultMusicRel(id)));el.preload='auto';ULT_MUS.pre={id,el};}catch(e){}
}
function ultMusic(id){
  if(!MUS.on||!CHARS[id])return;
  if(ULT_MUS.track)releaseHtmlAudio(ULT_MUS.track);
  const pre=ULT_MUS.pre?.id===id?ULT_MUS.pre.el:null;
  ULT_MUS.pre=null;
  ULT_MUS.fade=false;
  ULT_MUS.track=makeMusicTrack(musFile('ult_'+id,ultMusicRel(id)),'ult_'+id,false,pre);
  ultMusicPreload(id);
}
function musicKick(){
  if(D.AC&&(D.AC.state==='suspended'||D.AC.state==='interrupted'))initAudio();
  if(MUS.on)for(const record of [MUS.track,ULT_MUS.track,D.TITLE.mus])if(record?.el.paused)playTrackedAudio(record,true);
  if(EMUS.on)for(const v of EMOTE_MUS.voices.values())if(v.html?.el.paused)playTrackedAudio(v.html,true);
  for(const record of D.TITLE.amb)if(record.el.paused)playTrackedAudio(record,true);
  if(AMB.ready)for(const layer of AMB.L)if(layer.record?.el.paused)playTrackedAudio(layer.record,true);
}
addEventListener('pointerdown',musicKick,true);addEventListener('keydown',musicKick,true);
function audioEnPausa(on){   // pestaña oculta o anuncio en pantalla: todo en pausa; al volver se reanuda una sola vez
  const recs=[...HTML_AUDIO_LEVELS];
  if(on){for(const r of recs)if(!r.el.paused){r.hid=true;r.el.pause();}if(D.AC&&D.AC.state==='running')D.AC.suspend().catch(()=>{});}
  else{if(D.AC&&D.AC.state==='suspended')D.AC.resume().catch(()=>{});for(const r of recs)if(r.hid){r.hid=false;playTrackedAudio(r,true);}}
}
let AD_ON=false;
document.addEventListener('visibilitychange',()=>audioEnPausa(document.hidden||AD_ON));
document.addEventListener('cf-anuncio',e=>{AD_ON=!!e.detail;audioEnPausa(AD_ON||document.hidden);});   // js/ui/anuncios.js
function toggleMusic(){
  MUS.on=!MUS.on;
  try{localStorage.setItem('bsb_music',MUS.on?'1':'0');}catch(e){}
  if(MUS.on)musicKick();
  else {for(const record of [MUS.track,MUS.old,ULT_MUS.track,D.TITLE.mus])record?.el.pause();}   // la música de los emotes sigue sonando: tiene su propio interruptor
  syncAudioControls();refreshHtmlAudio();
  if(G.state==='play')D.addFeedText(MUS.on?'Música activada':'Música desactivada','#9fd3ff');
}
addEventListener('keydown',e=>{if(e.code==='KeyM'&&!e.repeat&&!['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)&&!e.target.isContentEditable)toggleMusic();});
// ================= Ambiente sonoro con grabaciones reales (carpeta sonidos/, ver sonidos/CREDITOS.md) =================
// Con servidor se decodifican con WebAudio (bucles sin cortes y apagado de la calle al entrar); abriendo el archivo sin servidor (file://)
// se reproducen con elementos <audio> (solo volumen).
const SND_LIST = ['city', 'birds', 'breeze', 'wind_strong', 'night', 'rain', 'thunder1', 'thunder2', 'cafe', 'clink1', 'clink2', 'sizzle', 'market', 'cash', 'arcade', 'library', 'page',
  'workshop', 'drill', 'hammer', 'mall', 'fountain', 'chime', 'lobby', 'elev_ride', 'door_close', 'door_open', 'waves', 'gull1', 'gull2', 'vhit', 'vland', 'whistle', 'applause', 'randi_voz1', 'randi_voz2', 'randi_waaa', ...CHARACTER_VOICE_FILES];
const SND = {buf:{},state:'idle',base:'sonidos/',ambientReady:false,missing:new Set(),loading:new Set(),voiceQueue:[]};
function lazyLoadVoice(name){
  if(!D.AC||location.protocol==='file:'||SND.buf[name]||SND.missing.has(name)||SND.loading.has(name))return;
  SND.loading.add(name);
  fetch(sndUrl(name)).then(r=>{if(r.status===404)SND.missing.add(name);if(!r.ok)throw 0;return r.arrayBuffer();})
    .then(ab=>D.AC.decodeAudioData(ab)).then(buf=>{
      SND.buf[name]=buf;SND.voiceQueue.push(name);
      while(SND.voiceQueue.length>24){const old=SND.voiceQueue.shift();if(old&&old!==name)delete SND.buf[old];}
    }).catch(()=>{}).finally(()=>SND.loading.delete(name));
}
async function preloadSounds(names){
  let next=0;
  const context=D.AC;
  async function worker(){
    while(next<names.length){
      const name=names[next++];
      // si el caché del navegador está roto (ERR_CACHE_READ_FAILURE) se reintenta una vez saltándolo
      for(const cache of ['default','reload']){
        try{
          const response=await fetch(sndUrl(name),{cache});
          if(response.status===404)SND.missing.add(name);
          if(response.ok)SND.buf[name]=await context.decodeAudioData(await response.arrayBuffer());
          break;
        }catch(e){/* Se prueba el reproductor HTML cuando se necesita el archivo. */}
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(2,names.length)},worker));
}
function loadSounds(){
  if(SND.state!=='idle'||!D.AC)return;
  if(location.protocol==='file:'){SND.state='fallback';SND.ambientReady=true;return;}
  SND.state='loading';
  const voices=new Set(CHARACTER_VOICE_FILES);
  (async()=>{
    await preloadSounds(SND_LIST.filter(name=>!voices.has(name)));
    SND.ambientReady=true;
    SND.state=Object.keys(SND.buf).length?'ready':'fallback';
  })();
}
function playSnd(name,vol=1,pos=null,delay=0){
  const category=soundCategory(name),player=G.player;
  if(!D.AC||G.state!=='play'||AUDIO_LEVELS.general===0||AUDIO_LEVELS[category]===0)return;
  const origin=pos?{x:pos.x,y:pos.y,z:pos.z}:null;
  const play=()=>{
    if(G.state!=='play'||G.player!==player||(category==='ambient'&&(!WX.sound||G.paused)))return;
    const distance=origin?Math.hypot(camera.position.x-origin.x,camera.position.y-origin.y,camera.position.z-origin.z):0;
    const gain=clamp(1-distance/40,0,1)*vol*(AUDIO_CFG.amb[name]?.vol??1);
    if(gain<.02)return;
    if(SND.buf[name]&&D.AC.state==='running')playBufferSound(SND.buf[name],gain,category,origin);
    else if(!SND.missing.has(name))playHtmlEffect(sndUrl(name),gain*.5,category,'play');
  };
  if(delay>0)setTimeout(play,delay*1000);else play();
}
const AMB = { ready: false, ins: 0, kind: '', t: {}, acc: 0, L: [] };
const AMB_KIND = { cafe: 'cafe', arcade: 'arcade', mercado: 'mercado', biblioteca: 'biblioteca', ramen: 'ramen', taller: 'taller', centro_comercial: 'mall', torre_aurora: 'lobby' };
// nombre, grupo ('out' = calle; o el local), volumen base
const AMB_LAYERS = [['city', 'out', 1.5], ['breeze', 'out', 1.3], ['birds', 'out', .9], ['wind_strong', 'out', 1.6], ['night', 'out', 1.5], ['waves', 'out', 1.9],
  ['cafe', 'cafe', 1.7], ['arcade', 'arcade', 1.2], ['market', 'mercado', 1.7], ['library', 'biblioteca', 1.9], ['cafe', 'ramen', 1.3], ['sizzle', 'ramen', 1.1],
  ['workshop', 'taller', 1.6], ['mall', 'mall', 1.7], ['fountain', 'mall', 1.1], ['lobby', 'lobby', 2.2]];
for (const L of AMB_LAYERS) { const o = AUDIO_CFG.amb[L[0]]; if (o && o.vol != null) L[2] *= o.vol; }
function initAmbience() {
  if (!D.AC || !D.master) return;
  if (SND.state === 'idle') { loadSounds(); return; }
  if ((!SND.ambientReady&&SND.state==='loading') || AMB.ready || G.state!=='play' || !G.player) return;
  AMB.ready = true;
  AMB.bus = D.AC.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(soundChannel('ambient'));
  AMB.out = D.AC.createGain(); AMB.outLP = D.AC.createBiquadFilter(); AMB.outLP.type = 'lowpass'; AMB.outLP.frequency.value = 18000;
  AMB.out.connect(AMB.outLP); AMB.outLP.connect(AMB.bus);
  AMB.inn = D.AC.createGain(); AMB.inn.connect(AMB.bus);
  for (const [name, group, gain] of AMB_LAYERS) {
    const L = { name, group, gain, set() { } };
    if (SND.buf[name]) {
      const s = D.AC.createBufferSource(); s.buffer = SND.buf[name]; s.loop = true;
      const g = D.AC.createGain(); g.gain.value = 0; s.connect(g); g.connect(group === 'out' ? AMB.out : AMB.inn); s.start(0, Math.random() * SND.buf[name].duration * .9);
      L.set = (v, t = .38) => g.gain.setTargetAtTime(v * gain, D.AC.currentTime, t);
      L.stop=()=>{s.stop();s.disconnect();g.disconnect();};
    } else if (!SND.missing.has(name)) {
      const el=new Audio(sndUrl(name));el.loop=true;
      const tracked=trackHtmlAudio(el,0,'ambient');
      L.record=tracked;
      playTrackedAudio(tracked,true);
      L.set=v=>{tracked.base=v*gain*.5*(G.paused?.4:1);refreshHtmlAudio(tracked);};
      L.stop=()=>releaseHtmlAudio(tracked);
    }
    AMB.L.push(L);
  }
}
function updateBeach(dt) {
  BEACH.t += dt; BEACH.sea.uTime.value = BEACH.t; const t = BEACH.t;
  const cp = camera.position;
  const outCity = cp.z > 560 || cp.y < -45 || cp.y > 480;
  if (!outCity && BEACH.water && BEACH.water.visible) {
    const S = BEACH.sea; S.uSky.value.copy(WX.skyHorizon); S.uSunV.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse); S.uSunC.value.set(0xfff2d0).lerp(_c.set(0xff9a5a), WX.sunsetK || 0); S.uSunK.value = WX.sunVis == null ? 1 : WX.sunVis;
  }
  if (!outCity && D.SEA.root && D.SEA.root.visible) {
    for (const b of BEACH.boats) { b.mesh.position.y = b.y0 + Math.sin(t * 1.1 + b.ph) * .06; b.mesh.rotation.z = Math.sin(t * .9 + b.ph) * .035 + (b.kick || 0); b.mesh.rotation.x = Math.sin(t * .7 + b.ph) * .02; }
  }
  const maxGullSq = (D.CULL.range * 0.95 + 8) ** 2;
  for (const g of BEACH.gulls) {
    if (outCity || BEACH.off) { g.g.visible = false; continue; }
    const a = g.ph + t * g.sp;
    const gx = g.cx + Math.cos(a) * g.r, gy = g.h + Math.sin(t * .6 + g.ph) * 1.5, gz = g.cz + Math.sin(a) * g.r;
    const dx = cp.x - gx, dy = cp.y - gy, dz = cp.z - gz, dSq = dx * dx + dy * dy + dz * dz;
    D.CULL.sp.center.set(gx, gy, gz); D.CULL.sp.radius = 2.5;
    const vis = dSq < maxGullSq && D.CULL.fr.intersectsSphere(D.CULL.sp);
    g.g.visible = vis;
    if (!vis) continue;
    g.g.position.set(gx, gy, gz);
    g.g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a)); const f = Math.sin(t * 6 + g.ph * 3) * .45; g.wl.rotation.z = f; g.wr.rotation.z = -f;
  }
}
function updateAmbience(dt) {
  refreshHtmlAudio();
  if (!D.AC) return;
  if(G.state!=='play'||!G.player){
    if(AMB.ready){
      const {bus,out,outLP,inn,L}=AMB;
      bus.gain.setTargetAtTime(0,D.AC.currentTime,.08);
      AMB.ready=false;AMB.L=[];AMB.ins=0;AMB.acc=0;AMB.t={};
      setTimeout(()=>{for(const layer of L)layer.stop?.();bus.disconnect();out.disconnect();outLP.disconnect();inn.disconnect();},400);
    }
    return;
  }
  if (!AMB.ready) { initAmbience(); if (!AMB.ready) return; }
  const now = D.AC.currentTime, p = G.player;
  let kind = '', inside = 0;
  for (const b of CITY.buildings) if (b.accessible && b.model && Math.abs(p.pos.x - b.x) < b.w / 2 - .2 && Math.abs(p.pos.z - b.z) < b.d / 2 - .2 && p.pos.y < b.base + .6) { kind = AMB_KIND[b.model] || ''; inside = 1; break; }
  AMB.ins += (inside - AMB.ins) * Math.min(1, dt * 3);
  const ab0 = !!p.abyss, on = WX.sound && !ab0 ? 1 : 0, ins = AMB.ins, outs = 1 - ins * .84, high = clamp((p.pos.y - 8) / 30, 0, 1), storm = clamp((WX.rain || 0) * 2, 0, 1), cloud = WX.cloud || 0, night = WX.night || 0;
  AMB.acc += dt;
  if (AMB.acc > .12) {
    AMB.acc = 0;
    AMB.bus.gain.setTargetAtTime(on*(G.paused?.4:1), now, .25);
    AMB.out.gain.setTargetAtTime(1, now, .25); AMB.outLP.frequency.setTargetAtTime(18000 - ins * 17400, now, .3);
    const day = (1 - night) * (1 - storm * .8);
    const target = {
      city: outs * (1 - high * .55), breeze: outs * day * (1 - high * .7) * (1 - storm), birds: outs * day * (1 - high * .8) * (1 - storm),
      wind_strong: outs * clamp(high * 1.1 + storm * .8 + cloud * .25 - .05, 0, 1.15), night: outs * night * (1 - storm * .7),
      waves: outs * Math.pow(clamp(1 - (SHORE(p.pos.x) - p.pos.z) / 62, 0, 1), 1.3) * (1 - high * .5)
    };
    for (const L of AMB.L) L.set(ab0 ? 0 : L.group === 'out' ? target[L.name] : (L.group === kind ? ins : 0));
  }
  if (!on||G.paused) return;
  const due = (key, a, b) => { if (now < (AMB.t[key] || 0)) return false; AMB.t[key] = now + a + Math.random() * (b - a); return true; };
  const near = clamp(1 - (SHORE(p.pos.x) - p.pos.z) / 50, 0, 1) * outs;
  if (near > .15 && WX.night < .6 && due('gull', 5, 13)) playSnd(Math.random() < .5 ? 'gull1' : 'gull2', .5 * near);
  const vi = kind ? ins : 0;
  if (!vi) return;
  switch (kind) {
    case 'cafe': if (due('clink', 2, 6)) playSnd(Math.random() < .5 ? 'clink1' : 'clink2', .55 * vi); break;
    case 'ramen': if (due('clink', 5, 12)) playSnd('clink2', .4 * vi); break;
    case 'mercado': if (due('cash', 8, 18)) playSnd('cash', .6 * vi); break;
    case 'biblioteca': if (due('page', 6, 14)) playSnd('page', .6 * vi); break;
    case 'taller': if (due('hammer', 5, 11)) playSnd('hammer', .6 * vi); if (due('drill', 16, 30)) playSnd('drill', .6 * vi); break;
    case 'mall': if (due('chime', 20, 40)) playSnd('chime', .45 * vi); break;
    case 'lobby': if (due('chime', 14, 26)) playSnd('chime', .35 * vi); break;
  }
}

  return { AMB, AMB_KIND, AMB_LAYERS, MUS, MUSIC_TRIM, SND, SND_LIST, ULT_MUS, EMOTE_MUS, dialogueAudible, emoteMusic, emoteMusicPreload, fadeAudioTrack, initAmbience, lazyLoadVoice, loadSounds, makeMusicTrack, musicKick, musicNextFight, musicPlay, musicTrim, playSnd, preloadSounds, stopEmoteMusic, toggleEmoteMusic, toggleMusic, ultMusic, ultMusicPreload, updateAmbience, updateBeach, updateMusic };
};
