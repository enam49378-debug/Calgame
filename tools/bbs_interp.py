"""Interpolaciones EXACTAS del mod BBS (bbs-cml 3.0 beta-14), para todos los conversores de películas (.dat) al juego.

Sacadas del propio mod (javap sobre mchorse/bbs_mod/utils/interps/*: Interpolations, Easings, EasingInterp, SplineInterp,
SplineMath, Lerps, InterpContext, Interpolation; y utils/keyframes: KeyframeSegment, BezierUtils, DoubleKeyframeFactory,
NumericSplineSampling). Verificadas contra el mod con tools/pruebas_bbs/OraculoInterp.java (ver docs/BBS.md).

Las 44 interpolaciones de BBS:
  linear constant step smoothstep smootherstep
  sine_* circle_* quad_* cubic_* quart_* quint_* exp_* back_* elastic_* bounce_*   (cada una _in, _out, _inout)
  cubic hermite bezier bspline akima makima tcb nurbs monotone

Cómo se guarda una interpolación en el .dat (Interpolation.fromData): un texto "hermite", un mapa
{"key": "tcb", "args": [v1, v2, v3, v4]} o una lista ["tcb", v1, v2, v3, v4]. Los argumentos (v1..v4) cambian la curva:
  step: v1 = escalones, v2 = sesgo (-1..1), v3 = redondeo (+ arriba, - al más cercano, 0 abajo)
  back_*: v1 suma al rebote (1.70158) · elastic_*: v1 suma a 10 · bounce_*: v1 suma a 4.5, v2 suma a 5
  cubic: v1 y v2 empujan los vecinos · tcb: v1 tensión, v2 continuidad, v3 sesgo · nurbs: pesos (v3, v1, v2, v4)

Dos maneras de evaluar un segmento, igual que el mod:
  interp_pose(...)  poses y transform (PoseKeyframeFactory / TransformKeyframeFactory): bezier = hermite, sin bordes.
  interp_numero(...) pistas de un solo número (cámara, fov, color...): bezier con manijas (lx, ly, rx, ry; por defecto 5, 0)
                     y bordes de nurbs (NumericSplineSampling).
"""
import math

NOMBRES = ['linear', 'constant', 'step', 'smoothstep', 'smootherstep'] + \
    [f'{e}_{m}' for e in ('sine', 'circle', 'quad', 'cubic', 'quart', 'quint', 'exp', 'back', 'elastic', 'bounce') for m in ('in', 'out', 'inout')] + \
    ['cubic', 'hermite', 'bezier', 'bspline', 'akima', 'tcb', 'nurbs', 'makima', 'monotone']
ALIAS = {'const': 'constant'}


def norm(v):
    """Valor guardado en el .dat -> (nombre, (v1, v2, v3, v4)). Lo desconocido pasa a 'linear' (como Map.getOrDefault del mod)."""
    args = (0.0, 0.0, 0.0, 0.0)
    if isinstance(v, dict):
        a = list(v.get('args') or [])
        if len(a) >= 4: args = tuple(float(x) for x in a[:4])
        v = v.get('key')
    elif isinstance(v, (list, tuple)):
        if len(v) >= 5: args = tuple(float(x) for x in v[1:5])
        v = v[0] if v else None
    name = ALIAS.get(v, v) if isinstance(v, str) else None
    return (name if name in NOMBRES else 'linear'), args


def conocida(v):
    n = v.get('key') if isinstance(v, dict) else (v[0] if isinstance(v, (list, tuple)) and v else v)
    return ALIAS.get(n, n) in NOMBRES or n in (None, '')


# ---------------- Lerps ----------------
def lerp(a, b, x):
    return a + (b - a) * x


def cubic(p0, p1, p2, p3, x):                                     # Lerps.cubic
    A = p3 - p2 - p0 + p1; B = p0 - p1 - A; C = p2 - p0
    return ((A * x + B) * x + C) * x + p1


def cubic_hermite(p0, p1, p2, p3, x):                             # Lerps.cubicHermite (Catmull-Rom)
    h = -.5 * p0 + 1.5 * p1 - 1.5 * p2 + .5 * p3
    j = p0 - 2.5 * p1 + 2 * p2 - .5 * p3
    k = -.5 * p0 + .5 * p2
    return ((h * x + j) * x + k) * x + p1


def b_spline(p0, p1, p2, p3, x):                                  # Lerps.bSpline
    x2 = x * x; x3 = x2 * x
    return ((1 - 3 * x + 3 * x2 - x3) / 6) * p0 + ((4 - 6 * x2 + 3 * x3) / 6) * p1 + \
        ((1 + 3 * x + 3 * x2 - 3 * x3) / 6) * p2 + (x3 / 6) * p3


def bezier(p0, p1, p2, p3, t):                                    # Lerps.bezier (de Casteljau)
    a = lerp(p0, p1, t); b = lerp(p1, p2, t); c = lerp(p2, p3, t)
    return lerp(lerp(a, b, t), lerp(b, c, t), t)


def bezier_x(x1, x2, x, eps=5.000000237487257e-4):               # Lerps.bezierX: busca t con bezier(0, x1, x2, 1, t) = x
    t = x; cur = bezier(0, x1, x2, 1, t)
    paso = math.copysign(0.10000000149011612, x - cur)
    n = 0
    while abs(x - cur) > eps and n < 10000:
        prev = paso; t += paso
        cur = bezier(0, x1, x2, 1, t)
        if math.copysign(paso, x - cur) != prev: paso *= -.25
        n += 1
    return t


# ---------------- Easings ----------------
def _elastic_in(x, v):
    v += 10
    return -(2 ** (v * x - v)) * math.sin((x * 10 - 10.75) * 2.0943951023931953)


def _bounce_in(x, a, b):
    return 1 - abs(math.cos(a * math.pi * x) * math.exp(-b * x))


EASE = {
    'quad': lambda A, x: x * x,
    'cubic': lambda A, x: x * x * x,
    'quart': lambda A, x: x * x * x * x,
    'quint': lambda A, x: x * x * x * x * x,
    'exp': lambda A, x: (2 ** (10 * (x - 1)) - .001) / .999,
    'back': lambda A, x: ((1.70158 + A[0]) + 1) * x * x * x - (1.70158 + A[0]) * x * x,
    'elastic': lambda A, x: _elastic_in((x + .025) * .975, A[0]),
    'bounce': lambda A, x: 1 - _bounce_in(1 - x, 4.5 + A[0], 5 + A[1]),
    'sine': lambda A, x: 1 - math.sin((1 - x) * math.pi / 2),
    'circle': lambda A, x: 1 - math.sqrt(max(0.0, 1 - x * x)),
}


def _ease(fam, modo, A, x):
    e = EASE[fam]
    if modo == 'in': return e(A, x)
    if modo == 'out': return 1 - e(A, 1 - x)
    if x < .5: return e(A, x * 2) / 2                             # Easings.inOut
    u = (x - .5) * 2
    return (1 - e(A, 1 - u)) / 2 + .5


def _step(A, a, b, x):                                            # Interpolations$1 (step con escalones)
    n = math.floor(max(1.0, A[0]))
    if n <= 1: return a
    sesgo = min(1.0, max(-1.0, A[1]))
    if sesgo > 0: x = lerp(x, EASE['exp'](None, x), sesgo)
    if sesgo < 0: x = lerp(x, 1 - EASE['exp'](None, 1 - x), -sesgo)
    if A[2] > 0: x = math.ceil(x * n) / n
    elif A[2] < 0: x = math.floor(x * n + .5) / n                 # Math.round
    else: x = math.floor(x * n) / n
    return lerp(a, b, x)


# ---------------- SplineMath ----------------
def hermite(p0, p1, m0, m1, x):
    x2 = x * x; x3 = x2 * x
    return (2 * x3 - 3 * x2 + 1) * p0 + (-2 * x3 + 3 * x2) * p1 + (x3 - 2 * x2 + x) * m0 + (x3 - x2) * m1


def _tangente(a, b, c, d):
    s = c + d
    return (a + b) / 2 if s < 1e-9 else (c * a + d * b) / s


def akima(a0, a, b, b0, x, modified=False):
    d0 = a - a0; d1 = b - a; d2 = b0 - b
    e0 = 2 * d0 - d1; e1 = 2 * d2 - d1
    if modified:
        t0 = _tangente(d0, d1, abs(d2 - d1) + abs(d2 + d1) / 2, abs(d0 - e0) + abs(d0 + e0) / 2)
        t1 = _tangente(d1, d2, abs(e1 - d2) + abs(e1 + d2) / 2, abs(d1 - d0) + abs(d1 + d0) / 2)
    else:
        t0 = _tangente(d0, d1, abs(d1 - d0), abs(e0 - d0))
        t1 = _tangente(d1, d2, abs(d2 - d1), abs(d1 - d0))
    return hermite(a, b, t0, t1, x)


def _finito(v, d):
    return v if math.isfinite(v) else d


def tcb(a0, a, b, b0, x, A):
    T, C, B = _finito(A[0], 0), _finito(A[1], 0), _finito(A[2], 0)
    d0 = a - a0; d1 = b - a; d2 = b0 - b
    m0 = (1 - T) * ((1 + C) * (1 + B) * d0 + (1 - C) * (1 - B) * d1) / 2
    m1 = (1 - T) * ((1 - C) * (1 + B) * d1 + (1 + C) * (1 - B) * d2) / 2
    return hermite(a, b, m0, m1, x)


def _tan_monotona(d0, d1):
    if d0 == 0 or d1 == 0 or math.copysign(1, d0) != math.copysign(1, d1): return 0.0
    return 2 / (1 / d0 + 1 / d1)


def monotone(a0, a, b, b0, x):
    return hermite(a, b, _tan_monotona(a - a0, b - a), _tan_monotona(b - a, b0 - b), x)


def peso(v):                                                      # SplineMath.weight
    return v if math.isfinite(v) and v > 0 else 1.0


def nurbs(a0, a, b, b0, x, W, inicio=False, fin=False):
    x2 = x * x; x3 = x2 * x
    p0 = 2 * a - b if inicio else a0
    p3 = 2 * b - a if fin else b0
    w0, w1, w2, w3 = (peso(w) for w in W)
    m = max(w0, w1, w2, w3)
    c0 = (1 - 3 * x + 3 * x2 - x3) * (w0 / m)
    c1 = (4 - 6 * x2 + 3 * x3) * (w1 / m)
    c2 = (1 + 3 * x + 3 * x2 - 3 * x3) * (w2 / m)
    c3 = x3 * (w3 / m)
    s = c0 + c1 + c2 + c3
    return a if abs(s) < 1e-12 else (c0 * p0 + c1 * a + c2 * b + c3 * p3) / s


# ---------------- evaluación de un segmento ----------------
def evaluar(name, A, a0, a, b, b0, x, inicio=False, fin=False, pesos=(1.0, 1.0, 1.0, 1.0)):
    """IInterp.interpolate(ctx) tal cual, con ctx = (a0, a, b, b0, x) y los argumentos A = (v1..v4) del cuadro de la izquierda."""
    if name == 'linear': return lerp(a, b, x)
    if name == 'constant': return a
    if name == 'step': return _step(A, a, b, x)
    if name == 'smoothstep': return lerp(a, b, x * x * (3 - 2 * x))
    if name == 'smootherstep': return lerp(a, b, x * x * x * (x * (x * 6 - 15) + 10))
    if '_' in name:
        fam, modo = name.rsplit('_', 1)
        return lerp(a, b, _ease(fam, modo, A, x))
    if name == 'cubic': return cubic(a0 + A[0], a, b, b0 + A[1], x)
    if name in ('hermite', 'bezier'): return cubic_hermite(a0, a, b, b0, x)
    if name == 'bspline': return b_spline(2 * a - b if inicio else a0, a, b, 2 * b - a if fin else b0, x)
    if name == 'akima': return akima(a0, a, b, b0, x, False)
    if name == 'makima': return akima(a0, a, b, b0, x, True)
    if name == 'tcb': return tcb(a0, a, b, b0, x, A)
    if name == 'monotone': return monotone(a0, a, b, b0, x)
    if name == 'nurbs':                                            # Interpolation.interpolate: los argumentos pisan los pesos
        W = [peso(A[2]) if A[2] != 0 else pesos[0], peso(A[0]) if A[0] != 0 else pesos[1],
             peso(A[1]) if A[1] != 0 else pesos[2], peso(A[3]) if A[3] != 0 else pesos[3]]
        return nurbs(a0, a, b, b0, x, W, inicio, fin)
    return lerp(a, b, x)


def interp_pose(raw, a0, a, b, b0, x):
    """Un componente de una pose o transform (PoseKeyframeFactory): bezier = hermite, sin bordes."""
    name, A = norm(raw)
    return evaluar(name, A, a0, a, b, b0, x)


def interp_numero(kf_pre, kf_a, kf_b, kf_post, x):
    """Pista de un número (DoubleKeyframeFactory + NumericSplineSampling). Cada kf es un dict del .dat (tick, value, interp, lx...)."""
    name, A = norm(kf_a.get('interp'))
    va, vb = float(kf_a['value']), float(kf_b['value'])
    if name == 'bezier':                                           # BezierUtils.get con las manijas
        return bezier_utils(va, vb, kf_a['tick'], kf_b['tick'], kf_a.get('rx', 5.0), kf_a.get('ry', 0.0), kf_b.get('lx', 5.0), kf_b.get('ly', 0.0), x)
    nurbs_ = name == 'nurbs'
    w = lambda k: peso(norm(k.get('interp'))[1][0]) if norm(k.get('interp'))[0] == 'nurbs' else 1.0
    return evaluar(name, A, float(kf_pre['value']), va, vb, float(kf_post['value']), x,
                   inicio=nurbs_ and kf_pre is kf_a, fin=nurbs_ and kf_post is kf_b, pesos=(w(kf_pre), 1.0, w(kf_b), w(kf_post)))


def bezier_utils(a, b, ta, tb, rx, ry, lx, ly, x):
    if x <= 0: return a
    if x >= 1: return b
    dt = tb - ta; dv = b - a
    if dv == 0: dv = 1e-5
    x1 = rx / dt; y1 = ry / dv; x2 = (dt - lx) / dt; y2 = (dv + ly) / dv
    eps = max(min(5e-4, 1 / dv * 5e-4), 1e-5)
    x1 = min(1.0, max(0.0, x1)); x2 = min(1.0, max(0.0, x2))
    return bezier(0, y1, y2, 1, bezier_x(x1, x2, x, eps)) * dv + a


# ---------------- muestreo de una pista (KeyframeChannel.findSegment + KeyframeSegment) ----------------
def segmento(kfs, x):
    """(preA, a, b, postB, x01) del segmento que toca en el tick x, o (kf, None, ...) si está fuera. kfs ordenados por tick."""
    n = len(kfs)
    if n == 1 or x < kfs[0]['tick']: return kfs[0], None, None, None, 0.0
    if x >= kfs[-1]['tick']: return kfs[-1], None, None, None, 0.0
    lo, hi = 0, n - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if kfs[mid]['tick'] < x: lo = mid + 1
        else: hi = mid - 1
    bi = lo
    if kfs[bi]['tick'] == math.floor(x) and bi < n - 1: bi += 1
    ai = bi - 1 if bi - 1 >= 0 else bi
    a, b = kfs[ai], kfs[bi]
    pre = kfs[ai - 1] if ai - 1 >= 0 else a
    post = kfs[ai + 2] if ai + 2 < n else b
    dur = float(a.get('duration') or 0) or (b['tick'] - a['tick'])
    t = 0.0 if dur == 0 else min(max((x - a['tick']) / dur, 0.0), 1.0)
    return pre, a, b, post, t


def muestrear_numero(kfs, x, defecto=0.0):
    """Valor de una pista de un número (cámara, fov...) en el tick x, exacto al mod."""
    if not kfs: return defecto
    kfs = sorted(kfs, key=lambda q: q['tick'])
    pre, a, b, post, t = segmento(kfs, x)
    if a is None: return float(pre['value'])
    return interp_numero(pre, a, b, post, t)
