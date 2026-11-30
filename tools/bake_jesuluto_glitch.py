"""Hornea el modelo y las 6 animaciones de Jesuluto-CalFight_Glitch_Cartoon-v2.bbmodel -> js/graficos/jesuluto_glitch.js."""
import base64
import json
import math
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP_SRC = Path(r'C:\Users\jesul\.gemini\antigravity\brain\93af0205-b28b-4875-83d0-3aa7ac983135\.user_uploaded\media_1795839440826_7af47d61.zip')
MODEL_DIR = ROOT / 'personajes' / 'jesuluto' / 'Model'
BB_PATH = MODEL_DIR / 'Jesuluto-CalFight_Glitch_Cartoon-v2.bbmodel'
SKIN_OUT = ROOT / 'personajes' / 'jesuluto' / 'skin_glitch.png'
OUT_JS = ROOT / 'js' / 'graficos' / 'jesuluto_glitch.js'

FPS = 60
ANIM_MAP = {
    'idle': 'idle_AS_glitch_cartoon',
    'run_front': 'run_front_AS_glitch_cartoon',
    'walk_front': 'walk_front_AS_glitch_cartoon',
    'walk_back': 'walk_back_AS_glitch_cartoon',
    'walk_right': 'walk_right_AS_glitch_cartoon',
    'walk_left': 'walk_left_AS_glitch_cartoon',
}
DEFAULT = (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 1.0, 1.0)


class _Query:
    def __init__(self, t):
        self.anim_time = t
        self.head_pitch = 0.0
        self.head_yaw = 0.0


class _BBMath:
    @staticmethod
    def sin(deg):
        return math.sin(math.radians(deg))

    @staticmethod
    def cos(deg):
        return math.cos(math.radians(deg))

    @staticmethod
    def abs(x):
        return abs(x)

    @staticmethod
    def pow(a, b):
        return a ** b

    @staticmethod
    def max(a, b):
        return max(a, b)


def eval_point(expr, t):
    if expr is None or expr == '':
        return 0.0
    if not isinstance(expr, str):
        return float(expr)
    q = _Query(t)
    v = float(eval(expr, {'__builtins__': {}}, {'math': _BBMath, 'q': q, 'query': q}))
    if not math.isfinite(v):
        raise ValueError(f'Non-finite Molang value at t={t}: {expr}')
    return v


def sample_channel(kfs, t, ch):
    rel = sorted((k for k in kfs if k.get('channel') == ch), key=lambda k: float(k.get('time', 0)))
    if not rel:
        return (1.0, 1.0, 1.0) if ch == 'scale' else (0.0, 0.0, 0.0)
    # Si todos los keyframes son expresiones en t=0 (como _AS_glitch_cartoon), evaluar directo at t
    if len(rel) == 1:
        dp = rel[0]['data_points'][0]
        return tuple(eval_point(dp.get(ax, 1.0 if ch == 'scale' else 0.0), t) for ax in ('x', 'y', 'z'))
    times = [float(k.get('time', 0)) for k in rel]
    if t <= times[0]:
        dp = rel[0]['data_points'][0]
        return tuple(eval_point(dp.get(ax, 1.0 if ch == 'scale' else 0.0), t) for ax in ('x', 'y', 'z'))
    if t >= times[-1]:
        dp = rel[-1]['data_points'][0]
        return tuple(eval_point(dp.get(ax, 1.0 if ch == 'scale' else 0.0), t) for ax in ('x', 'y', 'z'))
    idx = 0
    for i in range(len(times) - 1):
        if times[i] <= t <= times[i + 1]:
            idx = i
            break
    dp0 = rel[idx]['data_points'][0]
    dp1 = rel[idx + 1]['data_points'][0]
    h = max(1e-9, times[idx + 1] - times[idx])
    u = (t - times[idx]) / h
    v0 = tuple(eval_point(dp0.get(ax, 1.0 if ch == 'scale' else 0.0), t) for ax in ('x', 'y', 'z'))
    v1 = tuple(eval_point(dp1.get(ax, 1.0 if ch == 'scale' else 0.0), t) for ax in ('x', 'y', 'z'))
    return tuple(a + (b - a) * u for a, b in zip(v0, v1))


def bake_anim(anim):
    dur = float(anim['length'])
    n_frames = max(2, round(dur * FPS))
    bones = {}
    for am in anim.get('animators', {}).values():
        bname = am.get('name')
        kfs = am.get('keyframes', [])
        if not bname or not kfs:
            continue
        rows = []
        for f in range(n_frames + 1):
            t = (f / n_frames) * dur
            px, py, pz = sample_channel(kfs, t, 'position')
            rx, ry, rz = (math.radians(a) for a in sample_channel(kfs, t, 'rotation'))
            sx, sy, sz = sample_channel(kfs, t, 'scale')
            row = tuple(round(v, 4) for v in (px, py, pz, rx, ry, rz, sx, sy, sz))
            rows.append(row)
        if any(row != DEFAULT for row in rows):
            bones[bname] = [list(r) for r in rows]
    return {'dur': round(dur, 4), 'loop': anim.get('loop') == 'loop', 'bones': bones}


def main():
    if ZIP_SRC.exists():
        MODEL_DIR.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(ZIP_SRC) as zf:
            BB_PATH.write_bytes(zf.read('Jesuluto-CalFight_Glitch_Cartoon-v2.bbmodel'))
    assert BB_PATH.exists(), f'No existe {BB_PATH}'
    model = json.loads(BB_PATH.read_text(encoding='utf-8'))

    tex_b64 = model['textures'][1]['source']
    SKIN_OUT.write_bytes(base64.b64decode(tex_b64.split(',', 1)[1]))

    by_name = {a['name']: a for a in model.get('animations', [])}
    clips = {}
    for key, src_name in ANIM_MAP.items():
        assert src_name in by_name, f'Falta animacion {src_name}'
        clips[key] = bake_anim(by_name[src_name])

    payload = {'skin': tex_b64, 'clips': clips}
    OUT_JS.write_text(
        '// GENERADO por tools/bake_jesuluto_glitch.py desde personajes/jesuluto/Model/Jesuluto-CalFight_Glitch_Cartoon-v2.bbmodel\n'
        '// Forma Glitch Cartoon del Despertar de Jesuluto (skin + 6 animaciones Molang horneadas a 60 fps).\n'
        'window.CF_JL_GLITCH = ' + json.dumps(payload, separators=(',', ':')) + ';\n',
        encoding='utf-8',
        newline='\n',
    )
    print(f'Guardado {OUT_JS} ({OUT_JS.stat().st_size} bytes)')
    for k, c in clips.items():
        print(f'  {k}: dur={c["dur"]}s, bones={len(c["bones"])} -> {sorted(c["bones"].keys())}')


if __name__ == '__main__':
    main()
