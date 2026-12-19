"""Compara tools/bbs_interp.py con el jar de BBS (las 44 interpolaciones + bezier con manijas). Necesita un JDK 21.
Uso: python tools/pruebas_bbs/comparar_interp.py ["ruta/al/bbs-cml.jar"]"""
import glob, os, shutil, subprocess, sys, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))
import bbs_interp as BI

jar = sys.argv[1] if len(sys.argv) > 1 else (glob.glob(r'F:/Modrinth app/profiles/bbs cml 3.0/mods/bbs-cml-*.jar') or [None])[0]
if not jar: sys.exit('No encuentro el jar de bbs-cml; pásalo como argumento.')
jdk = shutil.which('javac') and os.path.dirname(shutil.which('javac')) or (glob.glob(r'C:/Program Files/Eclipse Adoptium/jdk-21*/bin') or [''])[0]
tmp = tempfile.mkdtemp()
subprocess.run([os.path.join(jdk, 'javac'), '-cp', jar, '-d', tmp, os.path.join(AQUI, 'OraculoInterp.java')], check=True)
out = subprocess.run([os.path.join(jdk, 'java'), '-cp', jar + os.pathsep + tmp, 'OraculoInterp'], check=True, capture_output=True, text=True).stdout
mal = {}; tot = {}
for ln in out.splitlines():
    p = ln.split()
    if p[0] == 'BEZ':
        va, vb, ta, tb, rx, ry, lx, ly, x, res = map(float, p[1:])
        mio = BI.bezier_utils(va, vb, ta, tb, rx, ry, lx, ly, x); n = 'bezier(manijas)'
    else:
        n = p[0]; v = list(map(float, p[1:]))
        a0, a, b, b0, x, v1, v2, v3, v4, ini, fin, w0, w1, w2, w3, res = v
        if n == 'nurbs': mio = BI.nurbs(a0, a, b, b0, x, (w0, w1, w2, w3), ini > 0, fin > 0)
        else: mio = BI.evaluar(BI.ALIAS.get(n, n), (v1, v2, v3, v4), a0, a, b, b0, x, ini > 0, fin > 0)
    tot[n] = tot.get(n, 0) + 1
    if abs(mio - res) > 1e-4 * max(1, abs(res)): mal.setdefault(n, []).append((ln, mio))
faltan = [n for n in tot if n not in BI.NOMBRES and n not in BI.ALIAS and n != 'bezier(manijas)']
print(f'{len(tot)} interpolaciones, {sum(tot.values())} casos; distintas: {sum(len(v) for v in mal.values())}')
for n, v in mal.items(): print(' ', n, len(v), 'ej:', v[0])
if faltan: print('  el mod tiene y bbs_interp no:', faltan)
sys.exit(1 if mal or faltan else 0)
