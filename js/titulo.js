/* ===== DISEÑO DE LA PANTALLA DE INICIO (ESTILO BATTLEGROUNDS) =====
   Fondo: la Plaza del Cristal de noche (ver titleUpdate en game.js). Interfaz:
   - arriba: logo a la izquierda y la cuenta a la derecha; debajo de la cuenta, el panel de NOVEDADES
   - abajo al centro: JUGAR grande y una fila con AJUSTES · ESCENA · AMIGOS
   - abajo a la izquierda: anuncio (apoyar el juego) y Discord; abajo a la derecha: el disco de la musica
   Todo entra con animaciones escalonadas y sale hacia abajo al pulsar JUGAR. En pantallas chicas (movil) se respeta el diseño de siempre.
   Este archivo se ejecuta dentro de game.js. */
(window.CF_HABILIDADES = window.CF_HABILIDADES || []).push(function (A) {
  with (A) {
    const css = document.createElement('style');
    const E = 'cubic-bezier(.2,.95,.3,1)', B = 'cubic-bezier(.2,1.35,.4,1)';
    const SIDE = 'min(320px,25vw)', PW = 'min(430px,34vw)', SW = 'min(136px,10.8vw)', GAP = '10px';
    const ROW = 'calc(' + SW + ' * 3 + ' + GAP + ' * 2)';
    const GLASS = 'background:linear-gradient(180deg,rgba(14,26,52,.78),rgba(8,14,32,.82));border:1px solid rgba(120,220,255,.35);box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 1px 0 rgba(160,235,255,.25);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)';
    css.textContent = '@media (min-width:821px){'
      // ---- color de noche (antes era atardecer naranja)
      + 'body.tl #title .tbar{display:none}'
      + 'body.tl #title::before{content:"";position:absolute;inset:0;width:auto;z-index:1;pointer-events:none;animation:none;'
      + 'background:radial-gradient(ellipse at 58% 26%,rgba(90,210,255,.16),transparent 58%),linear-gradient(180deg,rgba(8,16,40,.35),transparent 30%,transparent 55%,rgba(3,6,18,.86) 100%)}'
      + 'body.tl #title::after{background:radial-gradient(ellipse at 50% 42%,transparent 48%,rgba(3,6,20,.62) 100%)}'
      + 'body.tl #tsun{background:linear-gradient(180deg,rgba(60,130,255,.26),rgba(80,200,255,.06) 50%,rgba(60,30,140,.3))}'
      + 'body.tl #tgrade{background:linear-gradient(180deg,rgba(70,120,255,.36) 0%,rgba(80,200,255,0) 50%,rgba(40,70,200,.42) 100%)}'
      + 'body.tl #tgrade::after{background:radial-gradient(ellipse at 50% 50%,transparent 45%,rgba(4,8,30,.62) 100%)}'
      + 'body.tl #trays{opacity:.4;background:repeating-conic-gradient(from 0deg at var(--sx) var(--sy),rgba(120,220,255,0) 0deg,rgba(150,230,255,.2) 2.4deg,rgba(120,220,255,0) 5.2deg,rgba(120,220,255,0) 9deg)}'
      + 'body.tl #tdof{display:none}'
      + 'body.tl .tfl.a{background:radial-gradient(circle,rgba(150,230,255,.5),transparent 70%)}body.tl .tfl.b{background:radial-gradient(circle,rgba(170,150,255,.45),transparent 70%)}'
      // ---- logo arriba a la izquierda
      + 'body.tl #title .tlogo{left:2.6vw;top:4.5vh;bottom:auto;z-index:3;animation:tlLogo 1.1s .35s ' + B + ' backwards}'
      + '@keyframes tlLogo{from{opacity:0;transform:translateY(-40px) scale(.85) rotate(-4deg)}}'
      + 'body.tl #title .tlogo img{height:min(15vh,140px);animation:tlFloat 3.6s 1.6s ease-in-out infinite alternate;will-change:transform;backface-visibility:hidden;filter:drop-shadow(4px 4px 0 #000) drop-shadow(0 0 18px rgba(90,210,255,.35))}'
      + '@keyframes tlFloat{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,-6px,0)}}'
      + 'body.tl #title .tlogo p{margin-top:.6em;font-size:clamp(11px,1vw,14px);color:#bfeaff;text-shadow:2px 2px 0 #000,0 0 12px rgba(90,210,255,.6);animation:tlFade .8s .9s ease backwards}'
      + '@keyframes tlFade{from{opacity:0;letter-spacing:.4em}}'
      // ---- cuenta arriba a la derecha
      + 'body.tl #acctbtn{left:auto;right:2.4vw;top:4.5vh;width:' + SIDE + ';height:84px;animation:tlDrop .9s .45s ' + E + ' backwards;transition:transform .25s ' + E + ',box-shadow .25s,opacity .3s}'
      + '@keyframes tlDrop{from{opacity:0;transform:translateY(-50px) skewX(-4deg)}}'
      // ---- panel de novedades
      + 'body.tl #tnews{position:absolute;z-index:3;right:2.4vw;top:calc(4.5vh + 104px);width:' + SIDE + ';padding:14px 16px 12px;color:#e8f6ff;' + GLASS + ';clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%);animation:tlSlideR .9s .7s ' + E + ' backwards}'
      + '@keyframes tlSlideR{from{opacity:0;transform:translateX(60px)}}'
      + 'body.tl #tnews h3{margin:0 0 8px;display:flex;align-items:center;gap:8px;font:900 13px/1 var(--display,"Chakra Petch",sans-serif);letter-spacing:.18em;color:#7fe0ff}'
      + 'body.tl #tnews h3 i{font-style:normal;margin-left:auto;padding:3px 7px;background:#ffd400;color:#000;font-size:11px;letter-spacing:.06em;transform:skewX(-8deg)}'
      + 'body.tl #tnews ul{margin:0;padding:0;list-style:none}'
      + 'body.tl #tnews li{position:relative;padding:7px 0 7px 16px;font:600 12.5px/1.35 var(--body,system-ui,sans-serif);border-top:1px solid rgba(120,220,255,.14)}'
      + 'body.tl #tnews li:first-child{border-top:0}'
      + 'body.tl #tnews li::before{content:"";position:absolute;left:2px;top:12px;width:6px;height:6px;background:#5fd8ff;transform:rotate(45deg);box-shadow:0 0 8px #5fd8ff}'
      + 'body.tl #tnews li b{color:#fff;display:block;font-weight:800}'
      // ---- JUGAR grande abajo al centro
      + 'body.tl #tplay{left:calc(50% - ' + PW + ' / 2);right:auto;bottom:calc(6vh + 58px);top:auto;width:' + PW + ';padding:20px 0;text-align:center;overflow:hidden;font-size:clamp(22px,2.4vw,34px);'
      + 'box-shadow:6px 6px 0 #000,0 0 0 rgba(90,210,255,0);animation:tlPlay 1s .75s ' + B + ' backwards,tlGlow 2.6s 2s ease-in-out infinite;transition:transform .22s ' + E + ',box-shadow .22s,background .2s}'
      + '@keyframes tlPlay{from{opacity:0;transform:translateY(60px) skewX(-8deg) scale(.9)}}'
      + '@keyframes tlGlow{0%,100%{box-shadow:6px 6px 0 #000,0 0 0 rgba(90,210,255,0)}50%{box-shadow:6px 6px 0 #000,0 0 34px rgba(90,210,255,.75)}}'
      + 'body.tl #tplay::after{content:"";position:absolute;top:-20%;bottom:-20%;left:0;width:26%;will-change:transform;background:linear-gradient(90deg,transparent,rgba(255,255,255,.8),transparent);animation:tlShine 3.2s 2.2s ease-in-out infinite;pointer-events:none}'
      + '@keyframes tlShine{0%{transform:translateX(-150%) skewX(-20deg)}35%,100%{transform:translateX(480%) skewX(-20deg)}}'
      + 'body.tl #tplay:hover{transform:skewX(-8deg) translate(4px,-4px);box-shadow:10px 10px 0 #000,0 0 40px rgba(90,210,255,.8);animation:none}'
      + 'body.tl #tplay:active{transform:skewX(-8deg) translate(2px,2px);box-shadow:3px 3px 0 #000}'
      // ---- fila: AJUSTES · ESCENA · AMIGOS
      + 'body.tl #tset,body.tl #tscene,body.tl:not(.has-match):has(#title:not(.hidden)) #friendsbtn{position:absolute;z-index:3;top:auto;right:auto;bottom:6vh;width:' + SW + ';height:44px;padding:0 10px;'
      + 'color:#e8f6ff;font:800 12px/1 var(--display,"Chakra Petch",sans-serif);letter-spacing:.12em;text-transform:uppercase;cursor:pointer;border-radius:0;' + GLASS + ';'
      + 'clip-path:polygon(8px 0,100% 0,calc(100% - 8px) 100%,0 100%);transform:none;transition:background .2s,color .2s,transform .25s ' + E + ',box-shadow .25s}'
      + 'body.tl #tset{left:calc(50% - ' + ROW + ' / 2);animation:tlBtn .8s 1s ' + E + ' backwards}'
      + 'body.tl #tscene{left:calc(50% - ' + ROW + ' / 2 + ' + SW + ' + ' + GAP + ');animation:tlBtn .8s 1.08s ' + E + ' backwards}'
      + 'body.tl:not(.has-match):has(#title:not(.hidden)) #friendsbtn{position:fixed;left:calc(50% - ' + ROW + ' / 2 + (' + SW + ' + ' + GAP + ') * 2);animation:tlBtn .8s 1.16s ' + E + ' backwards}'
      + '@keyframes tlBtn{from{opacity:0;transform:translateY(24px)}}'
      + 'body.tl #tset:hover,body.tl #tscene:hover,body.tl:not(.has-match):has(#title:not(.hidden)) #friendsbtn:hover{background:#ffd400;color:#000;transform:translateY(-3px)}'
      + 'body.tl:not(.has-match):has(#title.leaving) #friendsbtn{opacity:0;transition:opacity .3s}'
      + 'body.tl:not(.has-match):has(#title:not(.hidden)) #friendsbtn{z-index:2147483000}body.tl:has(#tmodal:not(.hidden)) #friendsbtn{display:none}'
      // ---- abajo a la izquierda: anuncio y Discord
      + 'body.tl #tad{left:2.4vw;top:auto;bottom:calc(5vh + 52px);width:' + SIDE + ';' + GLASS + ';border-radius:0;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%);animation:tlBtn .8s 1.25s ' + E + ' backwards}'
      + 'body.tl #dclink{left:2.4vw;top:auto;bottom:5vh;transform:none;animation:tlBtn .8s 1.3s ' + E + ' backwards;transition:background .2s,transform .25s ' + B + '}body.tl #dclink:hover{transform:scale(1.06)}'
      // ---- disco de la musica abajo a la derecha
      + 'body.tl #disco{left:auto;right:2.4vw;top:auto;bottom:5vh;flex-direction:row-reverse}body.tl #disco .pp{margin-left:0;margin-right:-14px;border-radius:6px 0 0 6px}body.tl #disco .pp div{padding:0 28px 0 16px;transform:translateX(12px)}body.tl #disco.open .pp div{transform:none}'
      // ---- ventana de JUGAR con el mismo vidrio nocturno
      + 'body.tl #tmodal{background:radial-gradient(ellipse at 50% 45%,rgba(10,30,70,.55),rgba(3,6,16,.82));backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}'
      + 'body.tl .tm-box{background:linear-gradient(180deg,rgba(14,26,52,.96),rgba(6,12,28,.97));border:1px solid rgba(120,220,255,.4);border-top:5px solid #ffd400;box-shadow:8px 8px 0 #000,0 0 50px rgba(60,180,255,.2);animation:tlModal .35s ' + B + ' backwards}'
      + '@keyframes tlModal{from{opacity:0;transform:translateY(24px) scale(.96)}}'
      + 'body.tl .tm-big{background:rgba(22,38,72,.7);border-left-color:#5fd8ff}'
      + 'body.tl .tm-big:hover,body.tl .tm-big:focus-visible{background:#ffd400;color:#000}'
      // ---- salida al pulsar JUGAR: todo baja y se apaga
      + 'body.tl #title.leaving #acctbtn,body.tl #title.leaving .tlogo,body.tl #title.leaving #tnews{opacity:0;transform:translateY(-40px);transition:opacity .35s,transform .4s ease-in;animation:none}'
      + 'body.tl #title.leaving #tplay,body.tl #title.leaving #tset,body.tl #title.leaving #tscene,body.tl #title.leaving #tad{opacity:0;transform:translateY(60px);transition:opacity .35s,transform .4s ease-in;animation:none}'
      + '}'
      + '#tnews{display:none}@media (min-width:821px){body.tl #tnews{display:block}}';
    document.head.appendChild(css);
    document.body.classList.add('tl');
    try { localStorage.removeItem('bsb_title_lay'); } catch (e) { }
    // panel de NOVEDADES (lo mas nuevo de la version actual)
    const title = document.getElementById('title');
    if (title && !document.getElementById('tnews')) {
      const ver = (document.getElementById('gamever') || {}).textContent || '';
      const news = [
        ['Ciudad Aurora', 'El mapa nuevo estilo battlegrounds: plaza del Cristal, muralla y lugares nuevos.'],
        ['Javi rediseñado', 'Aura de energía en la ulti, llamas y rayos en cada golpe.'],
        ['CalFight Studio', 'Editor de mapa para mover, escalar y trazar caminos.']
      ];
      const box = document.createElement('div'); box.id = 'tnews';
      box.innerHTML = '<h3>NOVEDADES<i>' + ver.replace(/[<>&]/g, '') + '</i></h3><ul>' + news.map(([t, d]) => '<li><b>' + t + '</b>' + d + '</li>').join('') + '</ul>';
      title.appendChild(box);
    }
    const sc = document.getElementById('tscene'); if (sc) sc.textContent = 'ESCENA ⟳';
    const st = document.getElementById('tset'); if (st) st.textContent = '⚙ AJUSTES';
  }
});
