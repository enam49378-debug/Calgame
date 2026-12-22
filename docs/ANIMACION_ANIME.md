# Animación estilo anime · Guía del sistema

Cómo se animan los personajes en Blockstrike / CalFight con estilo **anime de battlegrounds**: poses marcadas, peso, fluidez y un cuerpo que se respeta a sí mismo. Está escrita para que **cualquier IA o persona** pueda crear o retocar animaciones en este estilo sin repetir los errores que ya se cometieron.

La implementación de referencia es el Ulti de Javicubito:

| Archivo | Qué es |
|---|---|
| `tools/autor_javi_ulti_anime.py` | **Generador.** Las animaciones se escriben como código: poses clave, curvas y solvers. Es la fuente de verdad. |
| `blockbench/Javicubito/Javicubito_Ulti_Editar.bbmodel` | Resultado para ver y retocar en Blockbench. Lo **sobrescribe** el generador. |
| `blockbench/Javicubito/Javicubito_Ulti_Editar.antes_anime.bbmodel` | Copia de seguridad de las animaciones antiguas. |
| `tools/autor_javi_habilidades_anime.py` | Generador de las 4 habilidades normales (mismo motor). Escribe `Javicubito_Habilidades_Editar.bbmodel`; con `--importar` lleva al juego lo que haya en ese archivo (incluidos retoques a mano), conserva los `contacts` del código y guarda copia de los clips viejos en `blockbench/Javicubito/_respaldo_habilidades/`. |
| `tools/importar_javi_ulti_bbmodel.py` | Pasa las animaciones del `.bbmodel` al juego (`personajes/javi/Skills/Ulti/Animation/*.json`) y regenera `js/habilidades.js`. |
| `personajes/javi/Skills/Ulti/Code/despertar_javi.js` | Lógica del Ulti: **cuándo** suena, salta o brilla cada cosa. Las animaciones deben coincidir con estos tiempos. |
| `js/habilidades.js` | Se **genera** a partir de los archivos de `personajes/`. No se edita a mano. |

---

## 1. Flujo de trabajo

```text
 diseñar poses (código)                    personajes/.../Code/*.js
        │                                  (tiempos de efectos)
        ▼                                          │
 autor_javi_ulti_anime.py ──► _Ulti_Editar.bbmodel ─┤──► importar_javi_ulti_bbmodel.py ──► juego
   · spline entre poses        (ver en Blockbench)  │      · deshace el espejo de ejes
   · suelo / saltos                                 │      · compila a 120 muestras/s
   · choques de brazos                              │      · regenera js/habilidades.js
   · orientación de la lanza                        │
   · 1 keyframe por cuadro                          │
```

Comandos (desde `F:\blockstrike`):

```powershell
python tools\autor_javi_ulti_anime.py --revisar
```
Solo informa: pies contra el suelo y brazos dentro de la cabeza o el torso. No escribe nada.

```powershell
python tools\autor_javi_ulti_anime.py --render revisar.png --solo-render
```
Hoja de cuadros PNG (vista lateral y 3/4) para revisar las poses sin escribir el modelo.

```powershell
python tools\autor_javi_ulti_anime.py
```
Escribe el `.bbmodel`. La primera vez guarda un backup.

```powershell
python tools\importar_javi_ulti_bbmodel.py
```
Lleva las animaciones al juego.

**Regla de oro:** si alguien retoca una pose a mano en Blockbench, **hay que pasar ese ajuste al generador** o se pierde la próxima vez que se genere. Para encontrar qué cambió, se compara el `.bbmodel` contra lo que produce el generador, cuadro por cuadro (ver §9).

---

## 2. Esqueleto y medidas (formato BBS)

```text
anchor (0,16,0)
└─ low_anchor (0,0,0)          ← pivote en los PIES: inclinar esto inclina todo el cuerpo desde el suelo
   ├─ low_body (0,12,0)        ← cadera: inclinar el torso y la cabeza
   │  ├─ body (0,24,0)         ← hombros: torsión (Y); hijos: torso y brazos
   │  │  ├─ torso
   │  │  ├─ right_arm (6,22,0)  → right_arm_item (mano, origen 6,12,0): la lanza
   │  │  └─ left_arm (-6,22,0)
   │  └─ head (0,24,0)         ← OJO: la cabeza cuelga de low_body, NO de body
   ├─ right_leg (1.9,12,0)
   └─ left_leg (-1.9,12,0)     ← las piernas cuelgan de low_anchor, NO de la cadera
```

- Unidades en píxeles. Suelo en y = 0. Piernas de 12 px (de 0 a 12), torso de 12 px (de 12 a 24), cabeza de 8 px. Brazos de 12 px con el hombro en y = 22. Todas las partes miden 4 px de ancho.
- **No hay rodillas ni codos.** Para "doblar" una pierna se sube su `position.y`: se mete dentro de la cadera y se ve más corta, como una rodilla doblada. Es el truco estándar en modelos de bloques.
- La lanza vive en `right_arm_item`. En su espacio local va de z = −11 (regatón) a z = +22 (punta). Se saca de la espalda en un momento fijo del código (antes de eso la mano va vacía).

---

## 3. Ejes: lo más importante (y lo que más se rompió)

Hay **dos convenciones** y confundirlas voltea la animación entera.

### 3.1 Convención interna (generador = juego = `Javicubito_BBS.bbmodel`)

| Canal | Signo | Efecto |
|---|---|---|
| rot X | **+** | torso o cabeza se inclinan **adelante** · brazo o pierna colgando va **atrás** |
| rot X | **−** | brazo o pierna colgando va **adelante**; −90 = brazo horizontal al frente; −180 = brazo arriba |
| rot Y | **+** | gira hacia la **derecha** del personaje |
| rot Z | **+** | brazo derecho **colgando** se abre hacia afuera (el izquierdo se abre con Z −) · el torso se ladea hacia su izquierda |
| pos Z | **−** | adelante |
| pos Y | **+** | arriba |
| pos X | **+** | hacia la **izquierda** del personaje |

⚠️ **Brazo levantado (rot X entre −120 y −200):** el sentido de Z se **invierte**. Para abrir en V un brazo derecho levantado se usa Z **negativo**. Este error metía las manos en la cara en el segundo salto.

### 3.2 `_Ulti_Editar.bbmodel` está espejado

En ese archivo, inclinarse adelante es X **negativo** (ahí la carrera tiene el torso en −22.5, mientras que en el BBS es +20.5). La conversión es su propia inversa:

```text
rotación (x, y, z) → (−x, −y, z)
posición (x, y, z) → (−x,  y, z)
```

- El generador la aplica al escribir (`to_editar`).
- El importador la deshace al leer (`editar_a_juego`).
- **Antes de escribir cualquier animación nueva para otro archivo, comprueba su convención:** busca una animación conocida (por ejemplo "correr") y mira el signo de la X de `low_body`. Si está al revés, en Blockbench se verá volteado (inclinado hacia atrás, con la cadera afuera).

---

## 4. Principios del estilo anime

1. **Poses que se leen en silueta.** Cada pose clave debe entenderse sola: guardia, carga, liberación, dardo, agotado. Exagera los ángulos más de lo que parece necesario.
2. **Anticipación → acción → asentamiento.** Antes de saltar se agacha y lleva los brazos atrás. Antes de un tajo levanta el brazo y gira el torso al revés. Después del golpe se pasa un poco y vuelve.
3. **Fluidez = sin frenos.** El aspecto robótico venía de frenar en cada pose (velocidad 0 en cada key). Las poses se unen con un **spline continuo** (`"sp"`). Solo se frena donde se quiere un golpe o una pausa (`"io"`, `"out"`).
4. **Acción superpuesta (follow-through).** La cadera manda y el resto llega después. Retrasos en `LAG`: cadera y piernas 0 s, `body` 0.025 s, brazos 0.045–0.06 s, cabeza 0.05 s, lanza 0.07 s.
5. **Peso.** Al aterrizar el cuerpo absorbe (piernas `pos.y` +2 unos cuadros). Antes del salto, carga. Los saltos son **parábolas** (`arc()`), no rectas. Los pies plantados **no se hunden ni flotan**.
6. **Tiempo para que se note.** Si la animación "casi no se nota", le falta duración, no detalle. Referencias que funcionaron: estiramiento de ~1.2 s, cada saltito de ~0.25–0.32 s en el aire, la carga en cuclillas de ~0.7 s y un ciclo de carrera de 0.66 s.
7. **Vibración de poder suave.** Usa `shake()`: ruido continuo de 6–14 Hz y 0.3–1.5°. **Nunca** alternes +/− cuadro a cuadro, porque se ve como un error.
8. **El cuerpo es sólido.** Un brazo nunca atraviesa la cabeza ni el torso: rodea. Lo garantiza el solver de choques (§6.4).
9. **Correr de verdad.** Se inclina **todo el cuerpo desde los pies** (`low_anchor` X ≈ +10) y además el torso (`low_body` X ≈ +20). Las piernas **aterrizan delante de la cadera**. Si solo se inclina el torso con las piernas atrás, parece que levanta el trasero.

---

## 5. Herramientas del generador

### 5.1 Poses: `P(...)`
```python
P(la=(rx,ry,rz), lap=(x,y,z),   # low_anchor rot / pos
  lb=..., lbp=...,              # low_body
  bd=..., hd=...,               # body, head
  ra=..., rap=..., al=..., alp=...,   # brazos
  rl=..., rlp=..., ll=..., llp=...,   # piernas
  it=..., it_sp=(theta, spin, 0))     # lanza (ver 6.3)
```
Una pose clave solo lista lo que cambia: lo demás se hereda de la anterior.

### 5.2 Línea de tiempo: `Timeline([(t, tramo, pose), ...])`
El segundo valor indica **cómo se llega** a esa pose:

| tramo | uso |
|---|---|
| `"sp"` | **por defecto.** Spline Catmull-Rom continuo, sin frenar. |
| `"io"` | llega frenando suave (pausas, fin de clip). |
| `"out"` | golpe rápido que frena al final (mirada que sube, impacto). |
| `"in"` | arranca lento y acelera (anticipación). |
| `"back"` | se pasa un poco y vuelve (overshoot suave). |
| `"lin"` | lineal (casi nunca). |

Un tramo que no es `"sp"` pone la tangente en 0 en sus dos poses (ahí sí frena).

### 5.3 Otras piezas
- `stretch(side, k)`: estiramiento con un brazo arriba detrás de la cabeza y la otra mano jalándolo por encima. `side=+1` sube el derecho; `side=-1` es el espejo. `k` va de 0 a 1 y es la profundidad. Los valores base salieron de un ajuste hecho a mano en Blockbench.
- `run_pose(phi)`: carrera procedural (φ de 0 a 1). Usa un spline periódico para las piernas (`LEG_PTS`), retraso de fase en cabeza y brazos, y contra-rotación de hombros y cadera.
- `warp(anclas)` + `bake(..., tmap=...)`: estira una animación ya diseñada a otra duración, alineando momentos clave (por ejemplo, que el vaho del jadeo caiga en 1.25 s).
- `arc(t, despegue, aterrizaje, altura)`: salto parabólico.
- `CADA_CUADRO = True`: escribe un keyframe por cuadro (24 fps) en vez de reducirlos.

---

## 6. Solvers: lo que hace que se vea "bien hecho"

Corren en este orden dentro de `finish_frames()`, cuadro por cuadro:

### 6.1 Suelo (`ground_offsets`)
`planted(t)` dice qué pies están apoyados. Con eso se baja o sube `low_anchor` para que el pie apoyado más alto toque y = 0. Si el otro pie quedaría enterrado, esa pierna se mete en la cadera. Así, al abrir las piernas el cuerpo baja solo (como en la física real).
- **En el aire** (`planted` vacío): la altura parte del pie más bajo en el suelo **más** el arco del salto. Antes se interpolaba desde la pose agachada y los pies se enterraban 2 px al despegar.

### 6.2 Choques de brazos (`resolve_arm_collisions`)
El brazo se modela con 8 puntos y 2 px de radio, y se compara contra las cajas de la cabeza y el torso. Si se mete más de `PEN_TOL` (0.5 px), se busca el **desvío mínimo** de rotación X/Z que lo saca y se **suaviza entre cuadros** sin perder el desvío necesario. Hace 6 pasadas: las 4 primeras suavizan y las 2 últimas corrigen exacto. Cuando un brazo pasa de adelante a atrás de la cabeza, la rodea.

### 6.3 Lanza (`solve_spear`)
`it_sp=(theta, spin, 0)` dice **hacia dónde apunta la punta en el mundo**, y el solver calcula la rotación de la mano.
- `theta`: 0 = al frente horizontal · 90 = abajo · −90 = arriba · ±180 = atrás.
- `spin`: vueltas extra en grados (360 = un molinete). La continuidad entre cuadros evita saltos.
- Si la punta va a pasar por el suelo, elige un `theta` que la haga ir por arriba (por ejemplo −168 en vez de 192).

### 6.4 Verificación
`--revisar` debe dar "ok" en todo: pie mínimo ≥ −0.3 px y choque de brazo ≤ 0.6 px.

---

## 7. Sincronizar con el código del juego

El juego decide **cuánto tiempo** se reproduce cada clip y **cuándo** ocurren los efectos. Si el `.bbmodel` dura más que la fase del código, el final **nunca se ve**: el intro original duraba 2.83 s y el juego lo cortaba a 2.10 s.

Tiempos actuales del Ulti de Javicubito (`despertar_javi.js`):

| Fase | Clip | Rango | Eventos dentro del clip |
|---|---|---|---|
| 1 | `ulti_intro` | 0.00–3.40 | estiramiento hasta 1.2 · salto 1 despega 1.30 y cae 1.58 · salto 2 despega 1.72 y cae 2.04 · saca la lanza 2.16 · latigazo 2.36 · se agacha 2.66 · rayos 2.80/2.98/3.14/3.30 |
| 2 | `ulti_correr` (bucle 0.66 s) | 3.40–8.40 | el juego lo acelera de ×1.0 a ×1.85 |
| 2 | `ulti_impulso` (0.55 s) | ventanas 4.20, 5.40, 6.60, 7.70 | dardo |
| 3 | `ulti_cansado` | 8.40–10.60 | derrape hasta 0.50 · vaho de los jadeos 1.25 / 1.70 / 2.10 |
| 4 | `ulti_serio` | 10.60–12.20 | brillo de ojos 0.52 · estallido 1.10 |

**Para cambiar una duración** hay que tocar las dos cosas: la constante del clip en el generador (`INTRO_LEN`, `CANS_REAL`, ...) y las constantes y `once(...)` del `.js`. Después hay que correr el importador, que regenera `js/habilidades.js`. Ten en cuenta que alargar el Ulti también alarga la invulnerabilidad (`iframes = DUR + .35`).

Cuenta con el `LAG`: si la cabeza tiene que estar arriba en 0.38 s, su pose clave va unos 0.04–0.05 s antes.

---

### 7.1 Animaciones base de Javi (quieto, caminar, correr)

- Las hace `python tools/autor_javi_base.py` (22 clips en `personajes/javi/Animation/`; `--salida carpeta` para probar sin tocar el juego, `--revisar` para no escribir nada). Después: `python tools/actualizar_personajes.py` y subir `?v=` de `js/animations.js`.
- Se arman desde el mundo: primero los pies clavados al piso, después la cadera, el pecho, los brazos y la lanza, cada parte un poco más tarde que la anterior.
- **`paso`** en el clip = bloques que avanza por ciclo. El juego adelanta el ciclo con lo que el cuerpo recorre de verdad (`f.bbPaso` en `js/game.js`), así el pie apoyado no patina a ninguna velocidad. Un clip sin `paso` sigue con el ritmo fijo de antes.
- **`sinLag`** en el clip = ya trae su propio desfase entre partes; el juego no le suma el retraso de `Animator.play` y lo mezcla girando por el camino corto (`mezclaGiros`).
- `pasoReal` (en `js/game.js`) gira la cadera hacia donde va (diagonales y curvas) e inclina el pecho al arrancar, frenar y doblar.
- Para mirar sin abrir el juego: `python tools/previa_clips.py hoja|video|medir ...`. Dentro del juego: `tools/trailer/grabar_base.js` (`BASE.grabar` y `BASE.medir`).
- `tools/autor_javi_mov_bg.py` ya no escribe estos clips (sigue con aterrizajes, caída y guardar la lanza). Los `.bbmodel` conservan las versiones viejas.

## 8. Receta: animar algo nuevo en este estilo

1. **Lee el código del juego** que reproduce el clip: duración, si es bucle, momentos de sonidos y efectos, cuándo aparece el arma.
2. **Comprueba la convención de ejes** del `.bbmodel` de destino (§3).
3. **Escribe la historia en tiempos:** `0.00 relajado → 0.30 anticipación → 0.38 golpe → ... → fin = pose desde la que sigue el siguiente clip`.
4. **Define las poses clave** con `P()`. Exagera los ángulos y usa el retraso de la cabeza para dar intención (mira antes de moverse).
5. **Une las poses con `"sp"`.** Pon `"out"` solo en golpes y `"io"` solo en pausas y al final.
6. **Define `planted(t)` y `air(t)`:** qué pies tocan el suelo y la parábola de cada salto.
7. **Añade `extra(t, p)`** para la respiración y la vibración de poder con `shake()`, en ventanas de tiempo concretas.
8. **Ejecuta `--render X --solo-render`** y mira la hoja. ¿Se lee cada pose? ¿Se inclina hacia donde debe? ¿La lanza apunta bien?
9. **Ejecuta `--revisar`.** Todo tiene que dar "ok".
10. **Escribe el modelo, revisa en Blockbench a velocidad real** y después importa.

---

## 9. Errores que ya pasaron (no repetirlos)

| Síntoma | Causa | Solución |
|---|---|---|
| Corriendo "levanta el trasero" | Torso inclinado hacia atrás por el eje X espejado; piernas pateando hacia adelante | Revisar la convención (§3). Inclinar desde `low_anchor` y aterrizar con el pie delante de la cadera. |
| Todo se ve volteado en Blockbench | Se escribió en la convención del juego en un archivo espejado | `to_editar()` al escribir y `editar_a_juego()` al importar |
| "Va muy rápido, casi no se nota" | Pocas décimas para muchas acciones; el juego cortaba el clip | Alargar el clip **y** los tiempos del `.js` |
| Movimiento robótico | Easing `io` en cada pose (frena en cada key) y temblor cuadro a cuadro | Spline `"sp"`, `LAG` y `shake()` continuo |
| Pies enterrados al despegar | La altura en el aire se interpolaba desde la pose agachada | En el aire, la altura parte del cuerpo estirado más `arc()` |
| Manos dentro de la cara | Signo de Z invertido con el brazo levantado | Z negativo para abrir el brazo derecho levantado, más el solver de choques |
| Brazos atraviesan la cabeza al pasar atrás | Interpolación directa entre poses | `resolve_arm_collisions` |
| Se pierde un retoque hecho en Blockbench | El generador sobrescribe el archivo | Comparar `.bbmodel` contra el generador y copiar los valores al código |
| La punta de la lanza se entierra | `theta` demasiado abajo con la mano baja | Bajar `theta` o subir el brazo; el render muestra la altura de la punta |
| El importador falla con texto | `data_points` guardados como texto (`"12"`) | El generador escribe números; el importador convierte con `float()` |

**Comparar un retoque manual contra el generador** (para pasarlo al código):
```python
import json, autor_javi_ulti_anime as A
fr = A.bake_intro()
gen = {(b, ch, round(t, 4)): A.to_editar(ch, p[b][k])
       for t, p in fr for b in A.BONES for ch, k in (("rotation", "rot"), ("position", "pos"))}
d = json.load(open("../blockbench/Javicubito/Javicubito_Ulti_Editar.bbmodel", encoding="utf-8"))
anim = next(a for a in d["animations"] if a["name"] == "ulti_intro")
for v in anim["animators"].values():
    for k in v["keyframes"]:
        key = (v["name"], k["channel"], round(float(k["time"]), 4))
        val = tuple(float(k["data_points"][0][c]) for c in "xyz")
        g = gen.get(key)
        if g and max(abs(val[i] - g[i]) for i in range(3)) > 0.05:
            print(key, "manual", val, "generador", g)
```
Los valores que muestra están en la convención del `_Editar`. Para pasarlos al generador hay que convertirlos con la misma fórmula de §3.2.

---

## 10. Poses de referencia (convención interna)

```python
GUARD  = guardia de lancero: lb=(5,20,0)  hd=(-4,-22,0)  ra=(-12,4,16) lanza θ=22
         al=(-38,-10,4)  rl=(16,8,5)  ll=(-20,12,-3)
RELAX  = de pie tranquilo, lanza en la espalda: lb=(3,0,0) brazos (2,0,±8) piernas (±5,0,±3)
HUNCH  = agotado sobre la lanza clavada: lb=(40,6,0) hd=(18,-4,0) ra=(-34,10,6) lanza θ=52
         al=(-62,-4,12) (mano en la rodilla)  rl=(22,0,7) ll=(-26,0,-5)
SPRINT = low_anchor X=+10, low_body X≈20±3, body Y=±17 (contra la cadera), cabeza X≈-25 (mira al frente)
         brazo der. lanza en ristre (-6,6,18) θ≈4 · brazo izq. ninja (64,-8,-16)
         piernas: contacto -34° (delante) → empuje +40 → patada +60 → rodilla al frente -50
DARDO  = low_anchor 30, low_body 31 (casi horizontal), brazo der. -128 con la lanza θ≈0, brazo izq. +54
VELOCISTA = low_anchor 17, low_body 38, cabeza -47, pierna izq. -70 (delante), der. +52 (atrás),
         mano izq. al suelo (-62,6,8), lanza atrás θ=-168
```
