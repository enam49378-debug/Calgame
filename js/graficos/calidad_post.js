// ====================================================================
// CALIDAD GRÁFICA, POSPROCESADO, PANELES CÓMIC Y LÍNEAS DE VELOCIDAD
// ====================================================================
// Gestiona el EffectComposer (`UnrealBloomPass`, aberración cromática,
// gradación Zenless Urbano / clásica, `nitidez`, `estiloVisual`), presets y
// auto-escalado de FPS (`GFX`, `GFX_CFG`, `GFX_LIMIT`), `renderView`,
// `renderPanels`, `drawLines`, contador `FPS` (F2) y `updateGodRays`.
window.CF_GRAFICOS = window.CF_GRAFICOS || {};

window.CF_GRAFICOS.crearCalidadYPost = function crearCalidadYPost(dep) {
  const {
    WEAK_PC, LOW_PC, renderer, scene, camera, sun, ZZZ_U, OUTLINE_MAT,
    V3, TAU, rand, clamp, fwd, rightOf, $
  } = dep;

  // ================= Líneas de velocidad =================
  const LC = $('lines'), LG = LC.getContext('2d');
  function sizeLines() { LC.width = innerWidth; LC.height = innerHeight; }
  sizeLines();
  let linesDrawn = false;
  // render con brillo (bloom) y los impact frames
  const _v2s = new THREE.Vector2(), _aoSun = new THREE.Vector3(), _aoFwd = new THREE.Vector3(), _aoCol = new THREE.Color();
  // nitidez de la imagen: en la consola (F12)  nitidez(0.9)  la sube, nitidez(0)  la quita (ahora 0.45; se guarda en tu navegador)
  window.nitidez = v => { if (!gradePass) return 'sin post-proceso'; const q = Math.max(0, Math.min(2, +v || 0)); gradePass.uniforms.uSharp.value = q; try { localStorage.setItem('bsb_sharp', String(q)); } catch (e) { } return q; };
  // intensidad de la capa "anime vivo" (0 = como antes, 1 = normal, 1.5 = máximo); se guarda en bsb_vivo
  const VIVO = ZZZ_U.vivo; VIVO.value = (() => { try { const v = parseFloat(localStorage.getItem('bsb_vivo')); return v >= 0 && v <= 1.5 ? v : 1; } catch (e) { return 1; } })();
  window.vivoValor = () => VIVO.value;
  window.vivo = v => { const q = Math.max(0, Math.min(1.5, +v || 0)); VIVO.value = q; try { localStorage.setItem('bsb_vivo', String(q)); } catch (e) { } const el = $('gfx-vivo'); if (el) el.value = String(q); return q; };
  let composer = null, renderPass = null, bloomPass = null, caPass = null, gradePass = null, aoPass = null, crackPass = null, cineFxPass = null;
  function initPostProcessing(){if(composer)return;
  try {
    if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass) {
      composer = new THREE.EffectComposer(renderer);
      renderPass = new THREE.RenderPass(scene, camera);
      bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(Math.min(640, Math.floor(innerWidth / 2)), Math.min(360, Math.floor(innerHeight / 2))), .14, .28, .86);
      composer.addPass(renderPass);
      // oclusión ambiental + tinta en los bordes (necesita la profundidad de la escena: se la pegamos a los dos buffers del composer)
      try {
        if (THREE.ShaderPass && THREE.DepthTexture) {
          for (const rt of [composer.renderTarget1, composer.renderTarget2]) { rt.depthTexture = new THREE.DepthTexture(rt.width, rt.height); rt.depthBuffer = true; }
          aoPass = new THREE.ShaderPass({
            uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) }, uNear: { value: .1 }, uFar: { value: 400 },
              uProj: { value: new THREE.Vector2(1, 1) }, uVivo: ZZZ_U.vivo, uNight: ZZZ_U.night,
              uSunUv: { value: new THREE.Vector2(.5, .9) }, uSunOn: { value: 0 }, uSunCol: { value: new THREE.Color(1, .9, .7) } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 uTexel, uProj, uSunUv; uniform float uNear, uFar, uVivo, uNight, uSunOn; uniform vec3 uSunCol; varying vec2 vUv;
              float lin(float d){ return 2. * uNear * uFar / (uFar + uNear - (d * 2. - 1.) * (uFar - uNear)); }
              void main(){
                vec3 c = texture2D(tDiffuse, vUv).rgb;
                float d0 = texture2D(tDepth, vUv).r;
                float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
                // rayos de sol optimizados (12 pasos con dithering = 2.3x más rápido)
                vec3 rays = vec3(0.);
                if (uSunOn > .01) {
                  vec2 dir = uSunUv - vUv; float L = length(dir);
                  vec2 stp = dir * (min(1., .75 / max(L, .001)) / 12.);
                  vec2 q = vUv + stp * ign;
                  float il = 0., dec = 1.;
                  for (int i = 0; i < 12; i++) { q += stp; il += step(.99999, texture2D(tDepth, q).r) * dec; dec *= .91; }
                  il /= 12.;
                  rays = uSunCol * il * (1. - smoothstep(.0, .95, L)) * uSunOn;
                }
                if (uVivo < .01 || d0 > .99999) { gl_FragColor = vec4(c + rays * .7, 1.); return; }
                float z = lin(d0);
                float ang0 = ign * 6.2831853, occ = 0., rw = 1.1;
                // plano local (reutilizado también para el contorno -> ahorra 4 lecturas de profundidad por píxel)
                float zl = lin(texture2D(tDepth, vUv - vec2(uTexel.x, 0.)).r), zr = lin(texture2D(tDepth, vUv + vec2(uTexel.x, 0.)).r);
                float zu = lin(texture2D(tDepth, vUv + vec2(0., uTexel.y)).r), zd = lin(texture2D(tDepth, vUv - vec2(0., uTexel.y)).r);
                vec2 grad = vec2(abs(zr - z) < abs(z - zl) ? zr - z : z - zl, abs(zu - z) < abs(z - zd) ? zu - z : z - zd);
                vec2 rad = min(uProj * rw / z, vec2(.055));
                float far = 1. - smoothstep(55., 135., z);
                if (far > .02) {
                  for (int i = 0; i < 6; i++) {
                    float fi = float(i), a = ang0 + fi * 2.399963, r = sqrt((fi + .5) / 6.);
                    vec2 o = vec2(cos(a), sin(a)) * r * rad;
                    float dz = (z + dot(grad, o / uTexel)) - lin(texture2D(tDepth, vUv + o).r);
                    occ += smoothstep(.04 + z * .004, .18 + z * .01, dz) * (1. - smoothstep(rw * .8, rw * 2.2, dz));
                  }
                  occ /= 6.;
                  float ao = clamp(occ * 1.9, 0., 1.) * far * clamp(uVivo, 0., 1.5) * .58;
                  c *= mix(vec3(1.), vec3(.58, .64, .88), ao);
                }
                // tinta fina reutilizando zl/zr/zu/zd (0 lecturas extra)
                float m = max(max(zl, zr), max(zu, zd)), th = z * .035 + .08;
                float e = smoothstep(th, th * 2.5, m - z) * (1. - smoothstep(35., 105., z));
                c = mix(c, c * vec3(.30, .34, .52), e * .52 * clamp(uVivo, 0., 1.));
                // suavizado lejano optimizado (4 muestras en vez de 8 -> 2x más rápido)
                float lej = smoothstep(52., 130., z) * clamp(uVivo, 0., 1.);
                if (lej > .12) {
                  vec3 acc = c; float wt = 1.;
                  for (int i = 0; i < 4; i++) {
                    float a = ang0 + float(i) * 1.570796;
                    vec2 o = vec2(cos(a), sin(a)) * uTexel * (1.4 + 1.5 * lej);
                    float dz2 = texture2D(tDepth, vUv + o).r, zs = lin(dz2);
                    float w = smoothstep(38., 58., zs) * step(dz2, .99999) + step(.99999, dz2) * .6;
                    acc += texture2D(tDiffuse, vUv + o).rgb * w; wt += w;
                  }
                  c = mix(c, acc / wt, lej * .78);
                }
                c += rays * (1.15 - .4 * smoothstep(0., 30., z));
                gl_FragColor = vec4(c, 1.);
              }`,
          });
          const baseR = aoPass.render.bind(aoPass);
          aoPass.render = function (r, w, rd, dt, m) {
            const dtex = rd.depthTexture; if (!dtex) return; this.uniforms.tDepth.value = dtex;
            if (dtex.image.width !== rd.width || dtex.image.height !== rd.height) { dtex.image.width = rd.width; dtex.image.height = rd.height; dtex.needsUpdate = true; }
            baseR(r, w, rd, dt, m);
          };
          composer.addPass(aoPass);
          window.CF_CINE_FX_OK = () => !!(cineFxPass && composer && GFX.post);
          window.CF_PANTALLA_ROTA_OK = () => !!(crackPass && composer && GFX.post);
          window.aoEstado = () => aoPass ? { on: aoPass.enabled, sol: aoPass.uniforms.uSunOn.value, solUv: aoPass.uniforms.uSunUv.value.toArray() } : null;   // para revisar desde la consola
        }
      } catch (e) { aoPass = null; }
      composer.addPass(bloomPass);
      if (THREE.ShaderPass) {
        caPass = new THREE.ShaderPass({
          // spd (0..1): velocidad del jugador. Desenfoque radial que deja el centro nítido y estira los bordes (sensación de velocidad).
          uniforms: { tDiffuse: { value: null }, amt: { value: 0 }, warp: { value: 0 }, warpR: { value: 0 }, spd: { value: 0 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D tDiffuse; uniform float amt; uniform float warp; uniform float warpR; uniform float spd; varying vec2 vUv;
            void main(){
              vec2 d = vUv - .5; float r = length(d);
              float ripple = 0.;
              if (warp > .001) {
                d *= 1. - warp * .18 * r * r;
                ripple = exp(-abs(r - warpR) * 14.) * sin((r - warpR) * 28.) * warp * .034;
                d += normalize(d + vec2(1e-4)) * ripple;
              }
              float edge = smoothstep(.10, .55, r);
              if (spd > .001) d *= 1. - spd * .26 * r * r;   // los bordes se estiran hacia afuera (lente de velocidad)
              vec3 c = vec3(0.);
              for (int i = 0; i < 6; i++) { float k = 1. - float(i) * (amt * .007 + spd * .032 * edge); vec2 uv = .5 + d * k;
                c.r += texture2D(tDiffuse, uv + d * amt * .016).r; c.g += texture2D(tDiffuse, uv).g; c.b += texture2D(tDiffuse, uv - d * amt * .016).b; }
              c /= 6.;
              if (warp > .001) { c += vec3(.14, .58, .98) * abs(ripple) * 9.5; }
              c *= 1. - amt * .55 * smoothstep(.25, .75, r);
              c *= 1. - spd * .32 * smoothstep(.35, .80, r);                 // viñeta de túnel a toda velocidad
              c += vec3(.10, .45, .80) * spd * .06 * edge;                    // tinte frío en los bordes
              gl_FragColor = vec4(c, 1.);
            }`,
        });
        caPass.enabled = false; composer.addPass(caPass);
        // gradación final: estilo Zenless Urbano (sombras índigo, vibrancia anime, S-curve, viñeta e impact frame gráfico)
        gradePass = new THREE.ShaderPass({
          uniforms: {
            tDiffuse: { value: null },
            uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
            uSharp: { value: (() => { try { const v = parseFloat(localStorage.getItem('bsb_sharp')); return v >= 0 && v <= 2 ? v : 0.58; } catch (e) { return 0.58; } })() },
            uZzz: ZZZ_U.on,
            uBeta: ZZZ_U.beta,
            uImpact: ZZZ_U.impact,
            uImpactCol: ZZZ_U.impactCol,
            uNight: ZZZ_U.night,
            uSunset: ZZZ_U.sunset,
            uVivo: VIVO,
          },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uSharp, uZzz, uBeta, uImpact, uNight, uSunset, uVivo; uniform vec3 uImpactCol; varying vec2 vUv;
            void main(){
              // FXAA rápido integrado: suaviza bordes serrados del EffectComposer sin tocar DepthTexture ni perder FPS
              vec3 cM = texture2D(tDiffuse, vUv).rgb;
              vec3 cNW = texture2D(tDiffuse, vUv + vec2(-uTexel.x, -uTexel.y)).rgb;
              vec3 cNE = texture2D(tDiffuse, vUv + vec2( uTexel.x, -uTexel.y)).rgb;
              vec3 cSW = texture2D(tDiffuse, vUv + vec2(-uTexel.x,  uTexel.y)).rgb;
              vec3 cSE = texture2D(tDiffuse, vUv + vec2( uTexel.x,  uTexel.y)).rgb;
              vec3 lumW = vec3(.299, .587, .114);
              float lM = dot(cM, lumW), lNW = dot(cNW, lumW), lNE = dot(cNE, lumW), lSW = dot(cSW, lumW), lSE = dot(cSE, lumW);
              float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
              float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
              vec3 c = cM;
              if (lMax - lMin > max(.045, lMax * .11)) {
                vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
                float dirR = max((lNW + lNE + lSW + lSE) * .03125, .0078125);
                float rcp = 1. / (min(abs(dir.x), abs(dir.y)) + dirR);
                dir = clamp(dir * rcp, vec2(-4.), vec2(4.)) * uTexel;
                vec3 rA = .5 * (texture2D(tDiffuse, vUv + dir * (1./3. - .5)).rgb + texture2D(tDiffuse, vUv + dir * (2./3. - .5)).rgb);
                vec3 rB = rA * .5 + .25 * (texture2D(tDiffuse, vUv + dir * -.5).rgb + texture2D(tDiffuse, vUv + dir * .5).rgb);
                float lB = dot(rB, lumW);
                c = (lB < lMin || lB > lMax) ? rA : rB;
              }
              if (uSharp > .005) {
                vec3 nb = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., uTexel.y)).rgb;
                vec3 sharpD = (c - nb * .25) * (uSharp * .65);
                if (uBeta > .5) sharpD = clamp(sharpD, vec3(-.09), vec3(.09));
                c = clamp(c + sharpD, 0., 1.);
              }
              float l = dot(c, vec3(.299, .587, .114));
              if (uZzz > .5) {
                if (uBeta > .5) {
                  // Gradación Battlegrounds limpia: sombras naturales, sin vibrancia arcade ni contraste cómic
                  vec3 zShDay = vec3(.96, .97, 1.03), zShSun = vec3(.93, .90, 1.07), zShNight = vec3(.83, .89, 1.05);
                  vec3 zHiDay = vec3(1.02, 1.01, .98), zHiSun = vec3(1.07, .99, .93), zHiNight = vec3(.93, .99, 1.05);
                  vec3 zSh = mix(mix(zShDay, zShSun, uSunset * .85), zShNight, uNight * .85);
                  vec3 zHi = mix(mix(zHiDay, zHiSun, uSunset * .85), zHiNight, uNight * .70);
                  c = mix(c * zSh, c * zHi, smoothstep(.18, .82, l));
                  c = mix(c, c / (c * .12 + .90), smoothstep(.62, 1., l) * .50);
                  c = clamp(c, 0., 1.);
                  c = mix(c, c * c * (3.0 - 2.0 * c), .07);
                  c += vec3(.004, .006, .010) * (1. - smoothstep(.04, .34, l)) * (.45 + uNight * .12);
                  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx - mn;
                  float vib = 1.0 + smoothstep(.04, .22, sat) * (1.0 - smoothstep(.26, .80, sat)) * .06;
                  float g = dot(c, vec3(.299, .587, .114));
                  c = max(vec3(0.), mix(vec3(g), c, vib));
                } else {
                  c = mix(c * vec3(.96, .97, 1.03), c * vec3(1.02, 1.01, .98), smoothstep(.20, .80, l));
                  c = clamp(c, 0., 1.);
                  c = mix(c, c * c * (3.0 - 2.0 * c), .08);
                  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx - mn;
                  float vib = 1.02 + (1.0 - smoothstep(.15, .75, sat)) * .06;
                  float g = dot(c, vec3(.299, .587, .114));
                  c = max(vec3(0.), mix(vec3(g), c, vib));
                }
                if (uImpact > .01) {
                  if (uBeta > .5) {
                    vec2 dc = vUv - .5;
                    float rad = length(dc) * 2.0;
                    float ang = atan(dc.y, dc.x);
                    float rays = smoothstep(.15, .85, sin(ang * 26.0 + uImpact * 14.0) * .5 + .5) * smoothstep(.22, .95, rad);
                    float impPeak = smoothstep(.42, .92, uImpact);
                    float ink = step(.44, dot(c, vec3(.299, .587, .114)));
                    vec3 cut = mix(vec3(.03, .04, .09), mix(vec3(.99), uImpactCol * 1.2, .38), 1.0 - ink);
                    cut = mix(cut, uImpactCol * 1.25, rays * .35);
                    c = mix(c, cut, impPeak * (.62 + smoothstep(.20, .85, rad) * .28));
                    c += uImpactCol * (uImpact * (1.0 - impPeak) * (.22 + smoothstep(.28, .96, rad) * .36));
                  } else {
                    float impK = smoothstep(.32, .85, uImpact);
                    float ink = step(.46, dot(c, vec3(.299, .587, .114)));
                    vec3 cut = mix(vec3(.04, .05, .10), mix(vec3(.98), uImpactCol * 1.15, .45), 1.0 - ink);
                    c = mix(c, cut, impK * .82);
                    c += uImpactCol * (uImpact * (1.0 - impK) * .30);
                  }
                }
              } else {
                c = mix(c * vec3(.92, .96, 1.08), c * vec3(1.05, 1.02, .96), smoothstep(.22, .82, l));
                c = clamp(c, 0., 1.);
                c = mix(c, c * c * (3.0 - 2.0 * c), 0.12);
                float g = dot(c, vec3(.299, .587, .114));
                c = mix(vec3(g), c, 1.12);
              }
              // capa de color limpio estilo Roblox Future / TSB: luz diurna viva, contraste nítido y sin apagar bordes
              if (uVivo > .005 && uImpact < .3) {
                vec3 v = c;
                float lv = dot(v, vec3(.2126, .7152, .0722));
                float mx = max(v.r, max(v.g, v.b)), mn = min(v.r, min(v.g, v.b)), s = mx - mn;
                v = mix(vec3(lv), v, 1.08 + .16 * (1. - smoothstep(.05, .6, s)));
                float dia = 1. - uNight * .8;
                v = mix(v * mix(vec3(1.), vec3(.96, .98, 1.03), dia), v * mix(vec3(1.), vec3(1.05, 1.03, .98), dia), smoothstep(.14, .75, lv));
                v = mix(v, v * v * (3. - 2. * v), .14);                                        // contraste limpio
                v = v * 1.08;                                                                  // evita sensación apagada
                c = mix(c, clamp(v, 0., 1.), uVivo * .85);
              }
              vec2 d = (vUv - .5) * vec2(1.12, 1.);
              c *= 1. - smoothstep(.58, 1.05, length(d)) * (uZzz > .5 ? .05 + uNight * .05 : .05);
              gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
            }`,
        });
        composer.addPass(gradePass);
        // Pantalla rota (cinemáticas): la imagen se parte en trozos de vidrio que refractan, con grietas biseladas,
        // aberración de color en los bordes y vidrio molido en el impacto. Se activa con window.CF_PANTALLA_ROTA = { t0, x, y, seed, op }
        crackPass = new THREE.ShaderPass({
          uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uAsp: { value: 1.7 }, uSeed: { value: 1 }, uOp: { value: 1 }, uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uAsp, uSeed, uOp; uniform vec2 uC, uTexel; varying vec2 vUv;
            #define PI 3.14159265
            float h1(float n){ return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453); }
            float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 17.31) * 43758.5453); }
            float nz(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f) * 2. - 1.; }
            // grieta radial i: ángulo que serpentea con la distancia
            float angI(float i, float r){ return (i + .5 + (h1(i) - .5) * .7) / 14. * 2. * PI - PI + nz(r * 9. + i * 7.) * .05 + nz(r * 31. + i * 3.) * .012; }
            float dAng(float a, float b){ float d = abs(a - b); return min(d, 2. * PI - d); }
            void main(){
              vec2 p = (vUv - uC) * vec2(uAsp, 1.);
              float r = length(p), a = atan(p.y, p.x);
              float grow = clamp(uT / .09, 0., 1.); grow = 1. - pow(1. - grow, 3.);
              float reach = .08 + grow * 1.5;
              // sector y grieta radial más cercana (14 grietas principales)
              float sec = floor((a + PI) / (2. * PI) * 14.);
              float dRad = 9., side = 0.; float iBest = 0.;
              for (int k = -1; k <= 1; k++) {
                float i = mod(sec + float(k) + 14., 14.); float ai = angI(i, r);
                float d = dAng(a, ai) * r;
                float largo = reach * (.4 + .6 * h1(i * 3.7 + 1.));
                if (r > largo) d += (r - largo) * 2.;   // esa grieta termina antes
                if (d < dRad) { dRad = d; iBest = i; side = sign(sin(a - ai)); }
              }
              // anillos (grietas concéntricas): cortan el sector en trozos; no todos los sectores tienen todos los anillos
              float cellR = 0., dRing = 9.;
              for (int k = 0; k < 5; k++) {
                float fk = float(k); float R = (.05 + fk * fk * .045 + fk * .05) * (.82 + h1(iBest * 5.3 + fk) * .4) + nz(a * 6. + fk * 11.) * .012;
                float exists = step(.22 + fk * .1, h1(iBest * 3.1 + fk * 9.7)) * step(R, reach);
                if (exists > .5) { dRing = min(dRing, abs(r - R)); if (r > R) cellR = fk + 1.; }
              }
              // ramas finas: grietas secundarias entre las principales, que nacen lejos del centro
              float sec2 = floor((a + PI) / (2. * PI) * 41.), a2 = (sec2 + .5 + (h1(sec2 * 2.7) - .5) * .8) / 41. * 2. * PI - PI + nz(r * 14. + sec2) * .04;
              float r0 = .1 + h1(sec2 * 1.9) * .4, r1 = r0 + .05 + h1(sec2 * 4.1) * .18 * step(.35, h1(sec2 * 8.3));
              float dBr = (r > r0 && r < min(r1, reach)) ? dAng(a, a2) * r : 9.;
              // trozo de vidrio: cada uno refracta (corre la imagen), se inclina (luz propia) y separa un poco los colores
              vec2 cell = vec2(iBest, cellR);
              float hc = h2(cell), hc2 = h2(cell + 7.3);
              float inside = step(r, reach);
              vec2 dir = normalize(p + 1e-5);
              vec2 off = (vec2(hc - .5, hc2 - .5) * .012 + dir * (.003 + .006 * hc)) * inside * (1. - smoothstep(.9, 1.5, r)) * step(.03, r);
              float tilt = (hc - .5) * .32 * inside * step(.03, r);
              // vidrio molido en el impacto: muchas muestras desordenadas (borroso y blanquecino)
              float core = (1. - smoothstep(.015, .075, r)) * inside;
              vec2 uv = vUv + off;
              vec3 col;
              if (core > .01) {
                vec3 acc = vec3(0.);
                for (int k = 0; k < 8; k++) { float fk = float(k); vec2 j = vec2(h2(vUv * 913. + fk) - .5, h2(vUv * 577. + fk * 3.) - .5) * .03 * core; acc += texture2D(tDiffuse, uv + j).rgb; }
                col = mix(texture2D(tDiffuse, uv).rgb, acc / 8. * 1.15 + .12, core);
              } else col = texture2D(tDiffuse, uv).rgb;
              // grietas: ancho que se afina hacia afuera, con bisel (un lado brilla, el otro hace sombra) y aberración de color
              float wR = (.0026 * (1.2 - min(r, 1.)) + .0007) * inside, wRg = .0021 * (1.15 - min(r, 1.)) * inside, wB = .0008;
              float lRad = 1. - smoothstep(wR * .4, wR, dRad), lRing = (1. - smoothstep(wRg * .5, wRg * 1.3, dRing)) * inside * 1.15, lBr = (1. - smoothstep(wB * .3, wB, dBr)) * .8;
              float lin = max(max(lRad, lRing), lBr);
              float halo = max(1. - smoothstep(0., wR * 4., dRad), (1. - smoothstep(0., wRg * 4., dRing)) * inside) * .5;
              if (halo > .01) {
                vec2 ca = dir * (.004 + .004 * halo);
                col.r = mix(col.r, texture2D(tDiffuse, uv + ca).r, halo);
                col.b = mix(col.b, texture2D(tDiffuse, uv - ca).b, halo);
              }
              col *= 1. + tilt;
              col += vec3(.85, .92, 1.) * pow(max(0., hc - .55), 3.) * 2.2 * inside * (1. - smoothstep(.2, 1.1, r)) * .35;   // reflejo en algunos trozos
              float var = .45 + .55 * smoothstep(-.3, .6, nz(r * 23. + a * 9.));       // el brillo de la grieta varía a lo largo
              vec3 bisel = side > 0. ? vec3(.95, .98, 1.) : vec3(.05, .06, .08);
              col = mix(col, mix(bisel, vec3(.9, .95, 1.), .25), lin * .78 * var);
              col = mix(col, col * .55, (halo - lin * .5) * .35 * step(side, 0.));
              // destello del golpe
              col += vec3(1., .92, .95) * (1. - smoothstep(0., .22, uT)) * (1. - smoothstep(0., .6, r)) * .9;
              gl_FragColor = vec4(mix(texture2D(tDiffuse, vUv).rgb, col, uOp), 1.);
            }`,
        });
        crackPass.enabled = false; composer.addPass(crackPass);
        // Efectos de cine (window.CF_CINE_FX = { blur, cx, cy, vig, bars, flash:[r,g,b,a], desat }):
        // desenfoque de golpe hacia un punto, viñeta, franjas negras y destello de color
        cineFxPass = new THREE.ShaderPass({
          uniforms: { tDiffuse: { value: null }, uBlur: { value: 0 }, uCen: { value: new THREE.Vector2(.5, .5) }, uVig: { value: 0 }, uBars: { value: 0 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uDesat: { value: 0 }, uAsp: { value: 1.7 } },
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `
            uniform sampler2D tDiffuse; uniform float uBlur, uVig, uBars, uDesat, uAsp; uniform vec2 uCen; uniform vec4 uFlash; varying vec2 vUv;
            float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
            void main(){
              vec3 c;
              if (uBlur > .001) {
                vec2 d = vUv - uCen; float j = h(vUv * 731.) ;
                vec3 acc = vec3(0.); float wt = 0.;
                for (int i = 0; i < 12; i++) { float f = (float(i) + j) / 12.; float w = 1. - f * .6; acc += texture2D(tDiffuse, uCen + d * (1. - uBlur * f * .22)).rgb * w; wt += w; }
                c = acc / wt;
                // separación de color hacia afuera mientras dura el golpe
                c.r = mix(c.r, texture2D(tDiffuse, uCen + d * (1. + uBlur * .02)).r, .5 * min(1., uBlur));
              } else c = texture2D(tDiffuse, vUv).rgb;
              float l = dot(c, vec3(.299, .587, .114)); c = mix(c, vec3(l), uDesat);
              vec2 q = (vUv - .5) * vec2(uAsp, 1.); c *= 1. - uVig * smoothstep(.35, 1.1, length(q));
              c = mix(c, uFlash.rgb, uFlash.a);
              float bar = step(vUv.y, uBars) + step(1. - uBars, vUv.y); c *= 1. - bar;
              gl_FragColor = vec4(c, 1.);
            }`,
        });
        cineFxPass.enabled = false; composer.addPass(cineFxPass);
      }
    }
  } catch (e) { composer = null; }
  dep.onPasses({ composer, renderPass, bloomPass, caPass, gradePass });
  }
  // ================= Calidad gráfica adaptable =================
  // 0 Alta (bloom, sombras 2048, contornos) · 1 Media (sin bloom, sombras 1024) · 2 Baja (sin sombras ni contornos) · 3 Mínima (resolución reducida)
  // ================= Sistema Gráfico y Opciones Completas =================
  const GFX_LIMIT = { fps: 200, minDt: 1000 / 200, lastFrame: 0 };
  const GFX_CFG = {
    preset: "auto",
    style: "zenless",
    fpsLimit: 0,        // 0 = sin límite: lo que dé la pantalla (60, 144, 200 Hz...). Es preferencia del jugador, no del preset
    fpsUser: false,     // true si el jugador eligió un límite a mano
    shadows: "soft",
    bloom: "anime",
    scale: 1.0,
    outlines: true,
    speedlines: true,
    godrays: true,
    auras: true,
    dust: true,
    contactShadows: true,
    drawDist: 400,      // distancia de dibujado (m): lo que queda más lejos ni se manda a la GPU
    particles: 1.0,     // cantidad de partículas y efectos (0.2 .. 1.3)
    drs: true           // resolución dinámica: baja la resolución interna un poco antes de perder FPS
  };
  const PERF = window.CF_PERF || null;
  const GFX = { level: 0, ultra: false, softStep: 0, auto: true, post: true, names: ['Alta', 'Media', 'Baja', 'Mínima', 'Ultra baja'], acc: 0, frames: 0, bad: 0, good: 0, best: 0, cool: 6, soft: false, fps: 60, dynScale: 1.0, drs: true, shFrame: 0, shSkip: 0, shForce: true };
  window.estiloVisual = modo => {
    if (modo !== 'zenless' && modo !== 'classic') return 'usa estiloVisual("zenless") o estiloVisual("classic")';
    GFX_CFG.style = modo;
    gfxApply(true);
    return modo;
  };

  GFX.nombre = () => GFX.ultra ? 'Ultra' : GFX.names[GFX.level];
  function gfxSyncUI() {
    const beta = ZZZ_U.beta.value > 0.5;
    document.querySelectorAll('.gfxsel').forEach(el => { el.value = GFX_CFG.preset; });
    const dd = $('gfx-draw'); if (dd) dd.value = String(GFX_CFG.drawDist);
    const pa = $('gfx-particles'); if (pa) pa.value = String(GFX_CFG.particles);
    const dr = $('gfx-drs'); if (dr) dr.checked = GFX_CFG.drs !== false;
    const hw = $('gfx-hw');
    if (hw && PERF) {
      const I = PERF.INFO, rec = I.nivel === 'ultra' ? 'Ultra' : GFX.names[I.nivel];
      hw.textContent = 'Tu equipo: ' + (I.gpu ? I.gpu.replace(/^ANGLE \(|\)$/g, '').replace(/ Direct3D.*$/, '').replace(/ \(0x[0-9a-f]+\)/i, '').replace(/^(NVIDIA|AMD|Intel), /i, '').slice(0, 70) : 'GPU desconocida') +
        (I.nucleos ? ' · ' + I.nucleos + ' núcleos' : '') + (I.ram ? ' · ' + I.ram + ' GB' : '') + (I.movil ? ' · móvil' : '') +
        ' → recomendado: ' + rec + ' · ahora: ' + GFX.nombre() + (GFX.auto ? ' (auto)' : '') + ' · ' + Math.round(GFX.fps) + ' FPS';
    }
    const st = $('gfx-style'); if (st) st.value = GFX_CFG.style || 'zenless';
    const vv = $('gfx-vivo'); if (vv) { vv.value = String(VIVO.value); if (!vv._ok) { vv._ok = 1; vv.addEventListener('input', () => window.vivo(vv.value)); } }
    const fl = $('gfx-fps-limit'); if (fl) fl.value = String(GFX_CFG.fpsLimit);
    const sh = $('gfx-shadows');
    if (sh) {
      const oU = sh.querySelector('option[value="ultra"]'), oS = sh.querySelector('option[value="soft"]'), oH = sh.querySelector('option[value="hard"]');
      if (oU) { oU.hidden = !beta; oU.disabled = !beta; oU.textContent = 'Ultra (Suaves 2048)'; }
      if (oS) oS.textContent = beta ? 'Altas (Suaves HD)' : 'Altas (Suaves PCF)';
      if (oH) oH.textContent = beta ? 'Medias (Rápidas 1024)' : 'Medias (Rápidas)';
      sh.value = (!beta && GFX_CFG.shadows === 'ultra') ? 'soft' : GFX_CFG.shadows;
    }
    const bl = $('gfx-bloom'); if (bl) bl.value = GFX_CFG.bloom;
    const sc = $('gfx-scale'); if (sc) sc.value = String(GFX_CFG.scale);
    const ol = $('gfx-outlines'); if (ol) ol.checked = !!GFX_CFG.outlines;
    const sl = $('gfx-speedlines'); if (sl) sl.checked = !!GFX_CFG.speedlines;
    const gr = $('gfx-godrays'); if (gr) gr.checked = !!GFX_CFG.godrays;
    const au = $('gfx-auras'); if (au) au.checked = !!GFX_CFG.auras;
    const du = $('gfx-dust'); if (du) du.checked = !!GFX_CFG.dust;
    const cs = $('gfx-cshadows'); if (cs) cs.checked = !!GFX_CFG.contactShadows;
  }

  function gfxSave() {
    try {
      localStorage.setItem('bsb_gfx_cfg_v2', JSON.stringify(GFX_CFG));
      localStorage.setItem('bsb_gfx_v3', JSON.stringify({ level: GFX.level, auto: GFX.auto, best: GFX.best }));
    } catch (e) {}
  }

  const SHADOW_PROFILES_BETA = {
    pcdx:  { type: THREE.PCFShadowMap,     size: 1536, span: 52, near: 2, far: 205, bias: -0.00026, normalBias: 0.016 },
    ultra: { type: THREE.PCFShadowMap,     size: 1536, span: 48, near: 2, far: 185, bias: -0.00028, normalBias: 0.016 },
    soft:  { type: THREE.PCFShadowMap,     size: 1024, span: 38, near: 2, far: 165, bias: -0.00032, normalBias: 0.018 },
    hard:  { type: THREE.PCFShadowMap,     size: 1024, span: 42, near: 2, far: 165, bias: -0.00045, normalBias: 0.025 },
  };
  const SHADOW_PROFILES_PUBLIC = {
    pcdx:  { type: THREE.PCFShadowMap,     size: 1536, span: 82, near: 0.5, far: 265, bias: -0.0004, normalBias: 0.022 },
    soft:  { type: THREE.PCFShadowMap,     size: 1024, span: 78, near: 0.5, far: 260, bias: -0.0005, normalBias: 0.025 },
    hard:  { type: THREE.PCFShadowMap,     size: 1024, span: 78, near: 0.5, far: 260, bias: -0.0005, normalBias: 0.025 },
  };

  function applyDynamicScale() {
    const touch = dep.getTOUCH && dep.getTOUCH().enabled;
    const prMax = PERF ? PERF.STATE.prMax : (GFX.level >= 1 ? 1.25 : 1.5);
    const prCap = (WEAK_PC || LOW_PC) && !GFX.ultra ? 1.0 : touch ? Math.min(prMax, GFX.ultra ? 1.5 : 1.0) : prMax;
    const dpr = devicePixelRatio || 1;
    // Resolución física consistente incluso si el navegador tiene zoom (+ o -): limita el ancho físico en vez de cortar el DPR
    const isPcDx = GFX_CFG.preset === 'pcdx';
    const maxPhysW = (isPcDx ? 2048 : GFX.ultra ? 2048 : GFX.level === 0 ? 1920 : GFX.level === 1 ? 1500 : 1280);
    const drsFactor = (GFX.drs && GFX_CFG.drs !== false) ? GFX.dynScale : 1.0;
    const targetPr = dpr * (Number(GFX_CFG.scale) || 1.0) * drsFactor;
    const pr = Math.max(0.25, Math.min(targetPr, maxPhysW / Math.max(1, innerWidth)));
    renderer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight);
    if (composer) {
      composer.setPixelRatio && composer.setPixelRatio(pr);
      composer.setSize(GFX.post ? innerWidth : 16, GFX.post ? innerHeight : 16);
      if (bloomPass && bloomPass.setSize && GFX.post) {
        const hiBloom = !WEAK_PC && !LOW_PC && drsFactor >= 0.85 && (GFX.ultra || GFX.level === 0 || GFX_CFG.preset === 'pcdx');
        const bDiv = hiBloom ? 2 : (drsFactor < 0.85 ? 4 : 3);
        const maxW = hiBloom ? 640 : 384, maxH = hiBloom ? 360 : 256;
        bloomPass.setSize(Math.min(maxW, Math.max(128, Math.floor(innerWidth / bDiv))), Math.min(maxH, Math.max(96, Math.floor(innerHeight / bDiv))));
      }
    }
  }

  function gfxApply(save = true) {
    const WX = dep.getWX();
    const beta = ZZZ_U.beta.value > 0.5;
    const zzz = GFX_CFG.style !== 'classic';
    ZZZ_U.on.value = zzz ? 1 : 0;
    OUTLINE_MAT.color.setHex(zzz ? 0x0c0e1c : 0x080912);
    GFX_LIMIT.fps = Number(GFX_CFG.fpsLimit) || 0;
    // Si es 0 (ilimitado) o 200 FPS (pantallas de 200 Hz), minDt=0 para permitir rendimiento nativo a 200 Hz sin saltos
    GFX_LIMIT.minDt = GFX_LIMIT.fps > 0 ? (1000 / GFX_LIMIT.fps) : 0;
    if (window.CF_MOVIL) window.CF_MOVIL.aplicarLimite(GFX_LIMIT, GFX_CFG);   // solo en teléfono: ahorro de batería a 30 FPS (js/graficos/movil.js)
    const effShadows = (!beta && GFX_CFG.shadows === 'ultra') ? 'soft' : GFX_CFG.shadows;
    const wantShadows = effShadows !== 'off';
    const wasOn = renderer.shadowMap.enabled;
    const wasType = renderer.shadowMap.type;
    renderer.shadowMap.enabled = wantShadows;
    renderer.shadowMap.autoUpdate = false;
    sun.castShadow = wantShadows;
    if (wantShadows) {
      const table = beta ? SHADOW_PROFILES_BETA : SHADOW_PROFILES_PUBLIC;
      const prof = table[effShadows] || table.soft;
      const maxTex = (renderer.capabilities && renderer.capabilities.maxTextureSize) || 2048;
      const mapDim = Math.min(prof.size, maxTex);
      renderer.shadowMap.type = prof.type;
      sun.shadow.mapSize.set(mapDim, mapDim);
      const spanK = effShadows === 'ultra' ? 1.28 : 1.12;
      Object.assign(sun.shadow.camera, {
        left: -prof.span * spanK, right: prof.span * spanK, top: prof.span * spanK, bottom: -prof.span * spanK, near: prof.near, far: prof.far
      });
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.bias = prof.bias;
      sun.shadow.normalBias = prof.normalBias;
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      renderer.shadowMap.needsUpdate = true;
      GFX.shForce = true;
    } else {
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      renderer.shadowMap.needsUpdate = false;
    }
    if (dep.syncShadowReceivers) dep.syncShadowReceivers(beta);
    if (wasOn !== wantShadows || (wantShadows && wasType !== renderer.shadowMap.type)) {
      scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => { x.needsUpdate = true; }); } });
    }
    const wantPost = GFX_CFG.bloom !== 'off';
    if (wantPost) initPostProcessing();
    GFX.post = wantPost && !!composer;
    if (bloomPass) {
      bloomPass.enabled = wantPost;
      if (GFX_CFG.bloom === 'anime') {
        bloomPass.strength = zzz ? 0.28 : 0.16;
        bloomPass.radius = zzz ? 0.40 : 0.24;
        bloomPass.threshold = zzz ? 0.76 : 0.90;
      } else if (GFX_CFG.bloom === 'subtle') {
        bloomPass.strength = zzz ? 0.11 : 0.08;
        bloomPass.radius = zzz ? 0.20 : 0.16;
        bloomPass.threshold = zzz ? 0.89 : 0.97;
      }
    }
    if (gradePass) gradePass.enabled = wantPost;
    if (typeof WX !== 'undefined' && WX.sky && dep.updateCityWeather) dep.updateCityWeather(0, true);
    if (GFX_CFG.drs === false) GFX.dynScale = 1.0;
    if (PERF) {
      const pr = GFX_CFG.preset === 'pcdx' ? PERF.PRESETS.pcdx : GFX.ultra ? PERF.PRESETS.ultra : GFX_CFG.preset === 'comp' ? PERF.PRESETS.comp : PERF.PRESETS[GFX.level] || PERF.PRESETS[0];
      const St = PERF.STATE;
      St.nivel = GFX.level; St.ultra = GFX.ultra;
      St.fx = Math.max(0.15, Math.min(1.4, +GFX_CFG.particles || pr.fx));
      St.dest = pr.dest;
      St.dist = Math.max(80, Math.min(400, +GFX_CFG.drawDist || pr.dist));
      St.shEvery = pr.shEvery;
      St.prMax = pr.prMax;
      St.superficie = GFX.level <= 2;          // rayo para leer el color del material en cráteres
      if (GFX.softStep) { St.dist *= Math.pow(0.78, GFX.softStep); St.fx *= Math.pow(0.7, GFX.softStep); St.shEvery += GFX.softStep; }
    }
    // Escalado realista por gama de GPU: ACES Filmic en PC DirectX y anisotropía progresiva (16x / 8x / 4x / 1x)
    const isPcDx = GFX_CFG.preset === 'pcdx';
    if (THREE.ACESFilmicToneMapping != null) {
      renderer.toneMapping = (isPcDx || GFX.level <= 1) ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping;
      renderer.toneMappingExposure = isPcDx ? 1.24 : 1.18;
    }
    if (renderer.capabilities && renderer.capabilities.getMaxAnisotropy) {
      const cap = renderer.capabilities.getMaxAnisotropy() || 4;
      const wantAniso = (isPcDx || GFX.ultra) ? Math.min(16, cap) : GFX.level === 0 ? Math.min(8, cap) : GFX.level === 1 ? Math.min(4, cap) : 1;
      scene.traverse(o => {
        if (!o.isMesh || !o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m && m.map && m.map.generateMipmaps && m.map.anisotropy !== wantAniso) {
            m.map.anisotropy = wantAniso;
            m.map.needsUpdate = true;
          }
        }
      });
    }
    applyDynamicScale();
    OUTLINE_MAT.visible = !!GFX_CFG.outlines;
    if (PERF) dep.onPerf(PERF.STATE.fx, PERF.STATE.dest);
    else dep.onPerf([1, .8, .55, .35, .2][GFX.level] || 1, [1, 1, .8, .55, .3][GFX.level] || 1);
    performanceDecorations();
    gfxSyncUI();
    if (save) gfxSave();
  }

  function gfxApplyPreset(level, isAuto = false, save = true) {
    const pcdx = level === 'pcdx';
    const ultra = level === 'ultra' || pcdx;
    const comp = level === 'comp';
    level = ultra ? 0 : comp ? 2 : clamp(level | 0, 0, 4);
    GFX.level = level;
    GFX.ultra = ultra;
    GFX.softStep = 0;
    GFX.auto = !!isAuto;
    GFX_CFG.preset = isAuto ? 'auto' : pcdx ? 'pcdx' : ultra ? 'ultra' : comp ? 'comp' : String(level);
    const P = PERF ? (pcdx ? PERF.PRESETS.pcdx : ultra ? PERF.PRESETS.ultra : comp ? PERF.PRESETS.comp : PERF.PRESETS[level]) : null;
    if (P) {
      for (const k of ['shadows', 'bloom', 'scale', 'outlines', 'speedlines', 'godrays', 'auras', 'dust', 'contactShadows']) GFX_CFG[k] = P[k];
      GFX_CFG.drawDist = P.dist;
      GFX_CFG.particles = P.fx;
      if (GFX_CFG.drs == null) GFX_CFG.drs = true;
    }
    gfxApply(save);
  }

  function gfxSet(level, auto, save = true) {
    gfxApplyPreset(level, auto, save);
  }

  // nivel inicial del modo Auto: puntaje del equipo (js/graficos/rendimiento.js); si no está, la regla vieja
  const gfxAutoLevel = () => {
    if (PERF) { const I = PERF.detectar(renderer); return I.nivel; }
    return GFX.soft ? 4 : dep.getTOUCH().enabled ? 3 : WEAK_PC ? 3 : (LOW_PC || GFX.integrated) ? 2 : 0;
  };

  function gfxInit() {
    let savedCfg = null, savedV3 = null;
    try { savedCfg = JSON.parse(localStorage.getItem('bsb_gfx_cfg_v2') || 'null'); } catch (e) {}
    try { savedV3 = JSON.parse(localStorage.getItem('bsb_gfx_v3') || 'null'); } catch (e) {}
    try {
      const gl = renderer.getContext(), ext = gl && gl.getExtension('WEBGL_debug_renderer_info'), name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
      GFX.soft = /swiftshader|llvmpipe|software|basic render|softpipe/i.test(name);
      GFX.integrated = /intel.*(hd|uhd|iris)|radeon.*graphics|vega|mali|adreno|powervr|apple gpu|angle.*intel/i.test(name);
      GFX.gpu = name;
    } catch (e) {}
    if (savedCfg && typeof savedCfg === 'object') {
      if (savedCfg.preset === 'auto') gfxApplyPreset(gfxAutoLevel(), true, false);
      else if (savedCfg.preset === 'pcdx') gfxApplyPreset('pcdx', false, false);
      else if (savedCfg.preset === 'ultra') gfxApplyPreset('ultra', false, false);
      else if (savedCfg.preset === 'comp') gfxApplyPreset('comp', false, false);
      else if (savedCfg.preset !== 'custom' && savedCfg.preset != null) gfxApplyPreset(+savedCfg.preset, false, false);
      else GFX.auto = false;
      // con un preset (o Auto) solo se recuperan las preferencias propias; antes se pisaba todo el preset con lo
      // guardado y un límite de 60 FPS que Auto puso alguna vez quedaba trabado para siempre
      if (savedCfg.preset === 'custom') Object.assign(GFX_CFG, savedCfg);
      else for (const k of ['style', 'drs']) if (savedCfg[k] != null) GFX_CFG[k] = savedCfg[k];
      GFX_CFG.fpsUser = savedCfg.fpsUser === true;
      GFX_CFG.fpsLimit = GFX_CFG.fpsUser ? (Number(savedCfg.fpsLimit) || 0) : 0;
      gfxApply(false);
    } else if (savedV3 && savedV3.auto === false && typeof savedV3.level === 'number') {
      gfxApplyPreset(savedV3.level, false, false);
    } else if (typeof window !== 'undefined' && window.__CF_PC_APP && !GFX.soft && !WEAK_PC && !GFX.integrated) {
      // En CalFight_Rust.exe con GPU dedicada arranca en PC DirectX optimizado; en integradas usa Auto
      gfxApplyPreset('pcdx', false, false);
    } else {
      gfxApplyPreset(gfxAutoLevel(), true, false);
    }
    document.querySelectorAll('.gfxsel').forEach(el => el.addEventListener('change', () => {
      if (el.value === 'auto') gfxApplyPreset(gfxAutoLevel(), true);
      else if (el.value === 'custom') { GFX.auto = false; GFX_CFG.preset = 'custom'; gfxApply(true); }
      else if (el.value === 'pcdx') gfxApplyPreset('pcdx', false);
      else if (el.value === 'ultra') gfxApplyPreset('ultra', false);
      else if (el.value === 'comp') gfxApplyPreset('comp', false);
      else gfxApplyPreset(+el.value, false);
      GFX.bad = 0; GFX.cool = 6;
    }));
    // Controles exclusivos de Edición PC (CalFight_Rust.exe): DirectX 11 / DirectX 12 + preset PC DirectX
    if (typeof window !== 'undefined' && window.__CF_PC_APP) {
      document.querySelectorAll('.opt-pcdx').forEach(o => { o.hidden = false; o.style.display = ''; });
      const dxBox = $('pc-dx-box'), dxSel = $('gfx-dx-api'), dxBtn = $('gfx-dx-apply'), dxNote = $('gfx-dx-status');
      if (dxBox) dxBox.classList.remove('hidden');
      if (dxSel && window.__CF_PC_APP.dx) dxSel.value = window.__CF_PC_APP.dx;
      if (dxNote) dxNote.textContent = 'Activo: ' + (window.__CF_PC_APP.label || 'DirectX 12') + (window.__CF_PC_APP.ramGb ? (' · ' + window.__CF_PC_APP.ramGb + ' GB RAM · ' + window.__CF_PC_APP.cores + ' hilos · caché ' + window.__CF_PC_APP.ramCacheMb + ' MB') : '');
      if (dxBtn && dxSel) dxBtn.addEventListener('click', () => {
        const mode = dxSel.value === 'dx11' ? 'dx11' : 'dx12';
        dxBtn.disabled = true;
        dxBtn.textContent = 'Reiniciando...';
        fetch('/__cf_pc/dx?mode=' + mode + '&restart=1').catch(() => {});
      });
    }
    const gst = $('gfx-style');
    if (gst) gst.addEventListener('change', () => {
      GFX_CFG.style = gst.value === 'classic' ? 'classic' : 'zenless'; gfxApply(true);
    });
    const fl = $('gfx-fps-limit');
    if (fl) fl.addEventListener('change', () => {
      GFX_CFG.fpsLimit = Number(fl.value) || 0; GFX_CFG.fpsUser = GFX_CFG.fpsLimit > 0; gfxApply(true);   // no cambia el preset: es aparte
    });
    const sh = $('gfx-shadows');
    if (sh) sh.addEventListener('change', () => {
      GFX_CFG.shadows = (ZZZ_U.beta.value <= 0.5 && sh.value === 'ultra') ? 'soft' : sh.value;
      GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const bl = $('gfx-bloom');
    if (bl) bl.addEventListener('change', () => {
      GFX_CFG.bloom = bl.value; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const sc = $('gfx-scale');
    if (sc) sc.addEventListener('change', () => {
      GFX_CFG.scale = Number(sc.value) || 1.0; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const ol = $('gfx-outlines');
    if (ol) ol.addEventListener('change', () => {
      GFX_CFG.outlines = ol.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const sl = $('gfx-speedlines');
    if (sl) sl.addEventListener('change', () => {
      GFX_CFG.speedlines = sl.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const gr = $('gfx-godrays');
    if (gr) gr.addEventListener('change', () => {
      GFX_CFG.godrays = gr.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const au = $('gfx-auras');
    if (au) au.addEventListener('change', () => {
      GFX_CFG.auras = au.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const du = $('gfx-dust');
    if (du) du.addEventListener('change', () => {
      GFX_CFG.dust = du.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const cs = $('gfx-cshadows');
    if (cs) cs.addEventListener('change', () => {
      GFX_CFG.contactShadows = cs.checked; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const dd = $('gfx-draw');
    if (dd) dd.addEventListener('change', () => {
      GFX_CFG.drawDist = Number(dd.value) || 400; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const pa = $('gfx-particles');
    if (pa) pa.addEventListener('change', () => {
      GFX_CFG.particles = Number(pa.value) || 1; GFX_CFG.preset = 'custom'; GFX.auto = false; gfxApply(true);
    });
    const dr = $('gfx-drs');
    if (dr) dr.addEventListener('change', () => {
      GFX_CFG.drs = dr.checked; if (!dr.checked) GFX.dynScale = 1; gfxApply(true);
    });
    setInterval(() => { const hw = $('gfx-hw'); if (hw && hw.offsetParent) gfxSyncUI(); }, 1500);   // FPS en vivo mientras el menú está abierto
    const resetBtn = $('gfx-reset');
    if (resetBtn) resetBtn.addEventListener('click', () => {
      GFX_CFG.style = 'zenless';
      GFX_CFG.drs = true;
      gfxApplyPreset(gfxAutoLevel(), true, true);
    });
  }
  // llamado cada cuadro con el tiempo real: si durante 3 s seguidos va por debajo de ~42 FPS, baja un nivel
  // Auto reduce calidad después de varias mediciones malas; nunca cambia la física ni la frecuencia de red.
  function gfxWatch(rawDt){
    const G = dep.getG();
    if(document.hidden||rawDt<=0||rawDt>.5||!['play','title','menu'].includes(G.state)||G.paused||G.cine||G.viewer||dep.roomInputBlocked()){GFX.acc=GFX.frames=GFX.bad=GFX.good=0;return;}
    GFX.acc+=rawDt;GFX.frames++;GFX.cool=Math.max(0,GFX.cool-rawDt);if(GFX.acc<0.65)return;
    const elapsed=GFX.acc;GFX.fps=GFX.frames/elapsed;GFX.acc=GFX.frames=0;
    // DRS primero (también en presets fijos si está activada): ajusta la resolución interna antes de bajar de nivel
    const tgt=(GFX_LIMIT.fps>0&&GFX_LIMIT.fps<60)?GFX_LIMIT.fps:60;   // con límite de 30 FPS no se exige 60
    if(GFX.drs&&GFX_CFG.drs!==false){
      if(GFX.fps<tgt*.77&&GFX.dynScale>0.68){
        const step=GFX.fps<tgt*.5?0.12:0.07;
        const nextScale=Math.max(0.68,+(GFX.dynScale-step).toFixed(2));
        if(nextScale!==GFX.dynScale){GFX.dynScale=nextScale;applyDynamicScale();GFX.good=0;return;}
      }else if(GFX.fps>=tgt*.95&&GFX.dynScale<1.0){
        GFX.good+=elapsed;
        if(GFX.good>=2.4){
          GFX.dynScale=Math.min(1.0,+(GFX.dynScale+0.06).toFixed(2));
          applyDynamicScale();GFX.good=0;
        }
      }else{
        GFX.good=Math.max(0,GFX.good-elapsed);
      }
    }
    if(!GFX.auto||GFX_CFG.preset!=='auto')return;
    const weight=GFX.fps<tgt*.42?elapsed*2:GFX.fps<tgt*.7?elapsed:0;
    GFX.bad=weight>0?GFX.bad+weight:Math.max(0,GFX.bad-elapsed*2);
    if(GFX.bad>=2.2&&GFX.cool===0){
      // en plena pelea primero se recorta distancia, partículas y frecuencia de sombras (sin recompilar shaders = sin tirón);
      // cambiar de nivel (apagar sombras) recompila todo, así que solo pasa si los pasos suaves no alcanzan
      if(G.state==='play'&&GFX.softStep<2){GFX.softStep++;if(GFX.softStep===2&&bloomPass&&GFX_CFG.bloom!=='off'){GFX_CFG.bloom='off';}gfxApply(false);}
      else{const ss=GFX.softStep;
        if(GFX.ultra)gfxSet(0,true,false);
        else if(GFX.level<4){const next=Math.min(4,GFX.level+(GFX.fps<22?2:1));GFX.best=Math.max(GFX.best,next);gfxSet(next,true,false);}
        if(ss>1){GFX.softStep=1;gfxApply(false);}   // el nivel nuevo arranca con un recorte suave: no vuelve de golpe a todo al máximo
      }
      GFX.bad=0;GFX.cool=6;
    }
  }
  const PERF_FRAME={sea:0,far:0,plate:0,frame:0};
  function performanceDecorations(){
    const CITY = dep.getCITY();
    document.body.classList.toggle('lite-profiles',GFX.level>=2);
    const gMul = [1, 0.6, 0.25, 0, 0][GFX.level] ?? 0;
    if (CITY.grassMesh) { CITY.grassMesh.visible = gMul > 0; CITY.grassMesh.count = Math.floor((CITY.grassMax || 0) * gMul); }
    if (CITY.flowerMesh) { CITY.flowerMesh.visible = gMul > 0; CITY.flowerMesh.count = Math.floor((CITY.flowerMax || 0) * gMul); }
  }

  const _shSave = { n: 0, s: 0, kd: new V3(), rc: new THREE.Color(), rw: new THREE.Color() };
  const _rvClearCol = new THREE.Color();
  function renderView(sc, cm) {
    const reportFrameError = dep.getReportFrameError();
    const G = dep.getG(), SH = dep.getSH && dep.getSH();
    const inStudio = !!(SH && sc === SH.scene && ZZZ_U.beta.value > 0.5);
    // Throttling de shadow-map: evita recalcular sombras en cada fotograma o en pausa
    if (renderer.shadowMap.enabled && sun.castShadow) {
      const idlePaused = !!(G.paused && !G.mp && !G.cine && !inStudio);
      if (idlePaused && !GFX.shForce) {
        renderer.shadowMap.needsUpdate = false;
      } else {
        GFX.shFrame = (GFX.shFrame + 1) | 0;
        // las sombras del sol cambian poco: actualizar cada 2-3 cuadros ahorra gran parte del tiempo de GPU en monitores rápidos
        const every = PERF ? PERF.STATE.shEvery : 3;
        const cadence = (sc !== scene || inStudio) ? 1
          : (GFX.fps < 36 || GFX.dynScale < 0.80) ? Math.max(4, every) : every;
        const doSh = GFX.shForce || (GFX.shFrame % cadence) === 0;
        renderer.shadowMap.needsUpdate = doSh;
        if (doSh) GFX.shForce = false; else GFX.shSkip++;
      }
    }
    if (inStudio) {
      _shSave.n = ZZZ_U.night.value;
      _shSave.s = ZZZ_U.sunset.value;
      _shSave.kd.copy(ZZZ_U.keyDir.value);
      _shSave.rc.copy(ZZZ_U.rimCol.value);
      _shSave.rw.copy(ZZZ_U.rimWarm.value);
      ZZZ_U.night.value = 0.16;
      ZZZ_U.sunset.value = 0.0;
      if (SH.key) ZZZ_U.keyDir.value.copy(SH.key.position).normalize();
      if (SH.rim) ZZZ_U.rimCol.value.copy(SH.rim.color);
      ZZZ_U.rimWarm.value.setHex(0xffeed4);
    }
    if (PERF && sc === scene && cm === camera) PERF.distancia(sc, cm);
    try {
      if (!composer || !GFX.post) { renderer.render(sc, cm); return; }
      const target = renderer.getRenderTarget(), autoClear = renderer.autoClear, alpha = renderer.getClearAlpha(), color = renderer.getClearColor(_rvClearCol);
      let completed = false;
      try {
        if (bloomPass && GFX_CFG.bloom !== 'off' && ZZZ_U.beta.value > 0.5 && ZZZ_U.on.value > 0.5) {
          if (inStudio) {
            if (GFX_CFG.bloom === 'anime') {
              bloomPass.strength = 0.22;
              bloomPass.radius = 0.28;
              bloomPass.threshold = 0.84;
            } else {
              bloomPass.strength = 0.14;
              bloomPass.radius = 0.22;
              bloomPass.threshold = 0.92;
            }
          } else {
            const dusk = Math.max(ZZZ_U.night.value, ZZZ_U.sunset.value * 0.65);
            if (GFX_CFG.bloom === 'anime') {
              bloomPass.strength = 0.12 + dusk * 0.14;   // de dia menos brillo en arena y cosas claras; al atardecer y de noche sube
              bloomPass.radius = 0.24 + dusk * 0.12;
              bloomPass.threshold = 0.96 - dusk * 0.2;
            } else if (GFX_CFG.bloom === 'subtle') {
              bloomPass.strength = 0.09 + dusk * 0.06;
              bloomPass.radius = 0.18 + dusk * 0.08;
              bloomPass.threshold = 0.95 - dusk * 0.10;
            }
          }
        }
        // ciudad de noche: las luces (semáforos, farolas, carteles) florecen y dejan un resplandor suave (aspecto RTX)
        if (bloomPass && window.CF_BLOOM_URBANO > 0.02 && GFX_CFG.bloom !== 'off' && !inStudio) {
          const nb = window.CF_BLOOM_URBANO;
          bloomPass.strength += nb * 0.55; bloomPass.radius += nb * 0.22; bloomPass.threshold = Math.min(bloomPass.threshold, 0.96 - nb * 0.56);
        }
        // pantalla rota (window.CF_PANTALLA_ROTA, lo pone la cinemática)
        if (crackPass) {
          const pr = window.CF_PANTALLA_ROTA;
          crackPass.enabled = !!pr;
          if (pr) {
            const cu = crackPass.uniforms, dbc = renderer.getDrawingBufferSize(_v2s);
            cu.uT.value = (performance.now() - pr.t0) / 1000; cu.uC.value.set(pr.x, pr.y); cu.uAsp.value = dbc.x / Math.max(1, dbc.y);
            cu.uSeed.value = pr.seed || 1; cu.uOp.value = pr.op == null ? 1 : pr.op;
          }
        }
        if (cineFxPass) {
          const fx = window.CF_CINE_FX;
          cineFxPass.enabled = !!fx;
          if (fx) {
            const fu = cineFxPass.uniforms, dbf = renderer.getDrawingBufferSize(_v2s);
            fu.uBlur.value = fx.blur || 0; fu.uCen.value.set(fx.cx == null ? .5 : fx.cx, fx.cy == null ? .5 : fx.cy);
            fu.uVig.value = fx.vig || 0; fu.uBars.value = fx.bars || 0; fu.uDesat.value = fx.desat || 0; fu.uAsp.value = dbf.x / Math.max(1, dbf.y);
            const fl = fx.flash; if (fl) fu.uFlash.value.set(fl[0], fl[1], fl[2], fl[3]); else fu.uFlash.value.w = 0;
          }
        }
        // cinemáticas que piden más brillo (vacío de la ulti de Rocket/Chara): window.CF_CINE_BLOOM = { strength, radius, threshold }
        if (bloomPass && window.CF_CINE_BLOOM && GFX_CFG.bloom !== 'off') { const cb = window.CF_CINE_BLOOM; bloomPass.strength = cb.strength; bloomPass.radius = cb.radius; bloomPass.threshold = cb.threshold; }
        if (gradePass && gradePass.uniforms) {
          const u = gradePass.uniforms, db = renderer.getDrawingBufferSize(_v2s);
          if (u.uTexel?.value?.set) u.uTexel.value.set(1 / Math.max(1, db.x), 1 / Math.max(1, db.y));
          if (u.uZzz) u.uZzz.value = ZZZ_U.on.value;
          if (u.uBeta) u.uBeta.value = ZZZ_U.beta.value;
          if (u.uImpact) u.uImpact.value = ZZZ_U.impact.value;
          if (u.uImpactCol?.value?.copy) u.uImpactCol.value.copy(ZZZ_U.impactCol.value);
          if (u.uNight) u.uNight.value = ZZZ_U.night.value;
          if (u.uSunset) u.uSunset.value = ZZZ_U.sunset.value;
          if (u.uVivo) u.uVivo.value = VIVO.value;   // ShaderPass copia los uniforms: hay que pasarle el valor cada cuadro
        }
        if (aoPass) {
          const au = aoPass.uniforms, db2 = renderer.getDrawingBufferSize(_v2s);
          aoPass.enabled = VIVO.value > .02 && ZZZ_U.on.value > .5 && !G.grade;
          au.uTexel.value.set(1 / Math.max(1, db2.x), 1 / Math.max(1, db2.y));
          au.uNear.value = cm.near; au.uFar.value = cm.far;
          const asp = db2.x / Math.max(1, db2.y), py = .5 / Math.tan(cm.fov * Math.PI / 360);
          au.uProj.value.set(py / asp, py);
          au.uVivo.value = VIVO.value; au.uNight.value = ZZZ_U.night.value;
          // sol en pantalla: solo de día, mirando hacia él y con poco nublado
          const sd = ZZZ_U.sunDir.value, WXr = dep.getWX && dep.getWX();
          _aoSun.copy(sd).multiplyScalar(300).add(cm.position).project(cm);
          _aoFwd.set(0, 0, -1).applyQuaternion(cm.quaternion);
          const facing = _aoFwd.dot(sd), nub = WXr && WXr.cloud != null ? WXr.cloud : 0;
          au.uSunUv.value.set(_aoSun.x * .5 + .5, _aoSun.y * .5 + .5);
          au.uSunOn.value = (facing > 0 ? Math.min(1, Math.max(0, (facing - .05) / .5)) : 0) * Math.max(0, Math.min(1, sd.y * 6)) * (1 - ZZZ_U.night.value) * (1 - Math.min(1, nub) * .85) * Math.min(1, VIVO.value) * .9;
          au.uSunCol.value.setRGB(1, .88, .66).lerp(_aoCol.setRGB(1, .55, .32), ZZZ_U.sunset.value);
        }
        renderPass.scene = sc; renderPass.camera = cm;
        const prevAuto = renderer.info.autoReset;
        renderer.info.autoReset = false;
        renderer.info.reset();
        try { composer.render(); } finally { renderer.info.autoReset = prevAuto; }
        completed = true;
      } catch (error) { reportFrameError('imagen:shaders', error); GFX.post = false; }
      finally { renderer.setRenderTarget(target); renderer.autoClear = autoClear; renderer.setClearColor(color, alpha); }
      if (!completed) renderer.render(sc, cm);
    } finally {
      if (inStudio) {
        ZZZ_U.night.value = _shSave.n;
        ZZZ_U.sunset.value = _shSave.s;
        ZZZ_U.keyDir.value.copy(_shSave.kd);
        ZZZ_U.rimCol.value.copy(_shSave.rc);
        ZZZ_U.rimWarm.value.copy(_shSave.rw);
      }
    }
  }
  // paneles de cómic: tres cámaras a la vez (cara, cuerpo entero, detalle del arma/visor/mano)
  const PCAMS = [0, 1, 2].map(() => new THREE.PerspectiveCamera(35, 1, .05, 200));
  const PANEL_CUTS = [0, .36, .68, 1];
  function renderPanels(c) {
    const STAGE = dep.getSTAGE(), SHOTS = dep.getSHOTS(), PX = dep.PX, beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    const f = c.f, P = f.pos, F = fwd(f.yaw), R = rightOf(f.yaw), k = clamp((c.t - SHOTS[0]) / (SHOTS[1] - SHOTS[0]), 0, 1), W = innerWidth, H = innerHeight, sc = STAGE.on ? STAGE.scene : scene;
    const detail = f.spear ? f.spear.localToWorld(new V3(0, 0, 8 * PX)) : f.model.eyes ? f.model.eyes.getWorldPosition(new V3()) : f.model.armR.localToWorld(new V3(0, -10 * PX, 0));
    const hc = f.model.head.localToWorld(new V3(0, 4 * PX, 0)), cc = f.model.torso.localToWorld(new V3(0, 6 * PX, 0));
    const set = beta ? [
      cm => { cm.fov = 31; cm.position.set(hc.x + F.x * (1.62 - k * .32) + R.x * .34, hc.y + .06, hc.z + F.z * (1.62 - k * .32) + R.z * .34); cm.lookAt(hc); cm.rotateZ(.085); },
      cm => { const D = fwd(f.yaw - .78 - k * .28); cm.fov = 48; cm.position.set(P.x + D.x * 4.05, P.y + .15, P.z + D.z * 4.05); cm.lookAt(cc); cm.rotateZ(-.13); },
      cm => { const D = fwd(f.yaw + .94); cm.fov = 28; cm.position.set(detail.x + D.x * (.94 - k * .24), detail.y + .12, detail.z + D.z * (.94 - k * .24)); cm.lookAt(detail); cm.rotateZ(.15); },
    ] : [
      cm => { cm.fov = 34; cm.position.set(hc.x + F.x * (1.75 - k * .3) + R.x * .35, hc.y + .08, hc.z + F.z * (1.75 - k * .3) + R.z * .35); cm.lookAt(hc); cm.rotateZ(.06); },
      cm => { const D = fwd(f.yaw - .75 - k * .25); cm.fov = 50; cm.position.set(P.x + D.x * 4.2, P.y + .2, P.z + D.z * 4.2); cm.lookAt(cc); cm.rotateZ(-.1); },
      cm => { const D = fwd(f.yaw + .9); cm.fov = 30; cm.position.set(detail.x + D.x * (1.0 - k * .25), detail.y + .15, detail.z + D.z * (1.0 - k * .25)); cm.lookAt(detail); cm.rotateZ(.12); },
    ];
    renderer.setScissorTest(true);
    try { for (let i = 0; i < 3; i++) {
      if (i > 0 && renderer.shadowMap.enabled) renderer.shadowMap.needsUpdate = false;
      const x0 = PANEL_CUTS[i] * W, w = (PANEL_CUTS[i + 1] - PANEL_CUTS[i]) * W, cm = PCAMS[i];
      cm.up.set(0, 1, 0); set[i](cm); cm.aspect = w / H; cm.updateProjectionMatrix();
      renderer.setViewport(x0, 0, w, H); renderer.setScissor(x0, 0, w, H); renderer.render(sc, cm);
    }
    } finally { renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); }
  }
  function drawPanelBorders() {
    const G = dep.getG(), beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    const w = LC.width, h = LC.height, sl = h * (beta ? .09 : .06);
    if (beta) {
      const col = (G.cine && G.cine.f && G.cine.f.ch && G.cine.f.ch.color) || '#d7ff2f';
      LG.save();
      LG.strokeStyle = '#06080f'; LG.lineWidth = 10; LG.strokeRect(0, 0, w, h);
      LG.strokeStyle = col; LG.lineWidth = 2.5; LG.strokeRect(5, 5, w - 10, h - 10);
      for (let i = 1; i < 3; i++) {
        const x = PANEL_CUTS[i] * w;
        LG.fillStyle = '#06080f'; LG.beginPath(); LG.moveTo(x - 13 + sl, 0); LG.lineTo(x + 13 + sl, 0); LG.lineTo(x + 13 - sl, h); LG.lineTo(x - 13 - sl, h); LG.closePath(); LG.fill();
        LG.strokeStyle = '#ffffff'; LG.lineWidth = 3; LG.beginPath(); LG.moveTo(x - 15 + sl, 0); LG.lineTo(x - 15 - sl, h); LG.moveTo(x + 15 + sl, 0); LG.lineTo(x + 15 - sl, h); LG.stroke();
        LG.strokeStyle = col; LG.lineWidth = 3; LG.beginPath(); LG.moveTo(x + sl, 0); LG.lineTo(x - sl, h); LG.stroke();
      }
      LG.restore();
      linesDrawn = true;
      return;
    }
    for (let i = 1; i < 3; i++) {
      const x = PANEL_CUTS[i] * w;
      LG.fillStyle = '#000'; LG.beginPath(); LG.moveTo(x - 10 + sl, 0); LG.lineTo(x + 10 + sl, 0); LG.lineTo(x + 10 - sl, h); LG.lineTo(x - 10 - sl, h); LG.closePath(); LG.fill();
      LG.strokeStyle = '#fff'; LG.lineWidth = 3; LG.beginPath(); LG.moveTo(x - 13 + sl, 0); LG.lineTo(x - 13 - sl, h); LG.moveTo(x + 13 + sl, 0); LG.lineTo(x + 13 - sl, h); LG.stroke();
    }
    linesDrawn = true;
  }
  function renderMain() {
    const G = dep.getG(), STAGE = dep.getSTAGE();
    if (G.cine && G.cine.shot === 1) { renderPanels(G.cine); return; }
    renderView(STAGE.on ? STAGE.scene : scene, camera);
  }

  function drawLines(dt) {
    const G = dep.getG(), IMPACT = dep.getIMPACT();
    if (typeof GFX_CFG !== 'undefined' && !GFX_CFG.speedlines && !G.cine) {
      if (linesDrawn) { LG.clearRect(0, 0, LC.width, LC.height); linesDrawn = false; }
      return;
    }
    const beta = ZZZ_U.beta.value > .5 && ZZZ_U.on.value > .5;
    if (IMPACT.t > 0 && !beta && performance.now() >= IMPACT.until) IMPACT.t = 0;
    if (IMPACT.t > 0) {
      const w = LC.width, h = LC.height, cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
      LG.clearRect(0, 0, w, h); linesDrawn = true;
      for (let i = 0; i < (beta ? 40 : 34); i++) {
        const a = rand(0, TAU), da = beta ? rand(.01, .042) : rand(.015, .05), r0 = R * rand(beta ? .24 : .28, beta ? .58 : .55);
        LG.fillStyle = beta ? (i % 4 === 0 ? '#ffffff' : i % 4 === 3 ? '#0a0d1a' : IMPACT.col) : IMPACT.col;
        LG.globalAlpha = beta ? (i % 4 === 0 ? .88 : .92) : .92;
        LG.beginPath(); LG.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
        LG.lineTo(cx + Math.cos(a - da) * R * 1.15, cy + Math.sin(a - da) * R * 1.15); LG.lineTo(cx + Math.cos(a + da) * R * 1.15, cy + Math.sin(a + da) * R * 1.15);
        LG.closePath(); LG.fill();
      }
      LG.globalAlpha = 1; return;
    }
    const p = G.player;
    const inComboFinisher = p && p.action && (p.action.name?.includes('combo') && (p.combo >= 3 || p.action.name?.includes('combo_4')));
    const inHeavy = p && p.action && (p.action.ragdoll || (p.action.kb && p.action.kb > 10) || p.action.dash);
    const inFastSpeed = p && Math.hypot(p.vel.x, p.vel.z) > 13;
    const want = G.cine ? 1 : (G.state === 'play' && p && (p.dashT > 0 || p.dashAnimT > 0 || inComboFinisher || inHeavy || inFastSpeed)) ? .65 : (p && p.awak > 0 ? .16 : 0);
    G.linesI += (want - G.linesI) * Math.min(1, dt * 10);
    if (G.linesI < .03) { if (linesDrawn) { LG.clearRect(0, 0, LC.width, LC.height); linesDrawn = false; } return; }
    const w = LC.width, h = LC.height, cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2, I = G.linesI;
    LG.clearRect(0, 0, w, h); linesDrawn = true;
    const col = G.cine ? G.cine.f.ch.color : (p && p.ch ? p.ch.color : '#ffffff');
    for (let i = 0; i < 80 * I; i++) {
      const a = rand(0, TAU), r0 = R * rand(.36, .68), r1 = R * 1.08;
      if (beta && i % 7 === 0) { LG.strokeStyle = `rgba(10,12,24,${.42 * I})`; LG.globalAlpha = 1; }
      else { LG.strokeStyle = i % 3 ? `rgba(255,255,255,${.45 * I})` : col; LG.globalAlpha = i % 3 ? 1 : .65 * I; }
      LG.lineWidth = rand(1.5, 4.5);
      LG.beginPath(); LG.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); LG.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); LG.stroke();
    }
    LG.globalAlpha = 1;
  }

  const FPS = { el: null, n: 0, t: 0, on: false, ms: 0, worst: 0, jsAcc: 0, renAcc: 0 };
  try { FPS.on = localStorage.getItem('bsb_fps') === '1'; } catch (e) { FPS.on = false; }
  addEventListener('keydown', e => { if (e.code === 'F2') { e.preventDefault(); FPS.on = !FPS.on; try { localStorage.setItem('bsb_fps', FPS.on ? '1' : '0'); } catch (x) { } if ($('opt-fps')) $('opt-fps').checked = FPS.on; if (FPS.el) FPS.el.style.display = FPS.on ? 'block' : 'none'; } });
  function fpsTick(raw, jsMs = 0, renMs = 0) {
    if (!FPS.on && !FPS.el) return;
    if (!FPS.el) { FPS.el = document.createElement('div'); FPS.el.id = 'cf-fps'; FPS.el.style.cssText = 'position:fixed;top:6px;right:8px;z-index:99;pointer-events:none;font:700 12px/1.2 "Chakra Petch",monospace;color:#d7ff2f;text-shadow:0 1px 3px #000;background:#0008;padding:3px 7px;border-radius:5px;letter-spacing:.5px'; document.body.appendChild(FPS.el); }
    FPS.el.style.display = FPS.on ? 'block' : 'none'; FPS.n++; FPS.t += raw; FPS.ms = Math.max(FPS.ms, raw * 1000);
    FPS.jsAcc += jsMs; FPS.renAcc += renMs;
    if (FPS.t >= .4) {
      const fps = FPS.n / FPS.t;
      const frameMs = (1000 / Math.max(1, fps)).toFixed(1);
      const avgJs = (FPS.jsAcc / Math.max(1, FPS.n)).toFixed(1);
      const avgRen = (FPS.renAcc / Math.max(1, FPS.n)).toFixed(1);
      const info = renderer && renderer.info && renderer.info.render;
      const calls = info ? info.calls : 0;
      const trisK = info ? Math.round((info.triangles || 0) / 1000) : 0;
      FPS.el.style.color = fps >= 180 ? '#3ee07a' : fps >= 120 ? '#4fc3ff' : fps >= 50 ? '#d7ff2f' : fps >= 30 ? '#ffd23f' : '#ff4757';
      const drsNote = (GFX.auto && GFX.drs && GFX.dynScale < 0.99) ? (' · res ' + Math.round(GFX.dynScale * 100) + '%') : '';
      const dxTag = (typeof window !== 'undefined' && window.__CF_PC_APP && window.__CF_PC_APP.dx) ? (' · ' + window.__CF_PC_APP.dx.toUpperCase()) : '';
      FPS.el.textContent = `${Math.round(fps)} FPS · ${frameMs}ms (JS ${avgJs} · Ren ${avgRen}) · ${calls} calls · ${trisK}k tris${drsNote}${dxTag}`;
      FPS.n = 0; FPS.t = 0; FPS.ms = 0; FPS.jsAcc = 0; FPS.renAcc = 0;
    }
  }

  // ====================================================================
  // RESPLANDOR SOLAR SUAVE EN EL CIELO (sin líneas radiales sobre árboles)
  // ====================================================================
  const _grFwd = new THREE.Vector3(), _grSun = new THREE.Vector3(), _grProj = new THREE.Vector3();
  function updateGodRays() {
    const G = dep.getG(), WX = dep.getWX();
    const gr = $('game-godrays');
    if (!gr) return;
    const sunHidden = ZZZ_U.beta.value > 0.5
      ? ((typeof WX !== 'undefined' && WX.sunVis != null) ? (WX.sunVis < 0.05) : (sun.position.y <= 6))
      : (sun.position.y <= 6);
    if (!GFX_CFG.godrays || G.state !== 'play' || (G.cine && G.cine.shot === 1) || (typeof WX !== 'undefined' && WX.cloud > 0.65) || sunHidden) {
      gr.style.opacity = '0';
      return;
    }
    _grFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _grSun.copy(sun.position).sub(sun.target.position).normalize();
    const dot = _grFwd.dot(_grSun);
    if (dot > 0.05) {
      const sv = _grProj.copy(_grSun).multiplyScalar(150).project(camera);
      const sx = clamp((sv.x * 0.5 + 0.5) * 100, 10, 90);
      const sy = clamp((-sv.y * 0.5 + 0.5) * 100, -25, 12);
      gr.style.setProperty('--sx', sx.toFixed(1) + '%');
      gr.style.setProperty('--sy', sy.toFixed(1) + '%');
      const alpha = clamp((dot - 0.05) / 0.85, 0, 1) * 0.42;
      gr.style.opacity = alpha.toFixed(2);
    } else {
      gr.style.opacity = '0';
    }
  }

  return {
    LC, LG, sizeLines,
    get linesDrawn() { return linesDrawn; },
    set linesDrawn(v) { linesDrawn = v; },
    _v2s, initPostProcessing, GFX_LIMIT, GFX_CFG, GFX,
    gfxSyncUI, gfxSave, gfxApply, gfxApplyPreset, gfxSet, gfxAutoLevel,
    gfxInit, gfxWatch, PERF_FRAME, performanceDecorations, applyDynamicScale,
    renderView, PCAMS, PANEL_CUTS, renderPanels, drawPanelBorders,
    renderMain, drawLines, FPS, fpsTick, updateGodRays
  };
};
