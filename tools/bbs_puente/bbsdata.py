"""Lee y escribe los .dat de BBS (formato "BBS1", el de las películas) conservando el tipo de cada valor.

Cada valor es un Val(tipo, valor):
  0 mapa (dict str -> Val) · 1 lista (list de Val) · 2 texto · 3 byte · 4 short · 5 int · 6 float · 7 long · 8 double
  9/10/11 arreglos de byte/short/int
Así una película se puede abrir, cambiar y guardar sin que BBS note diferencia.
"""
import gzip
import struct


class Val:
    __slots__ = ('t', 'v')

    def __init__(self, t, v):
        self.t = t
        self.v = v

    def __repr__(self):
        return 'Val(%d, %r)' % (self.t, self.v)


# ---- atajos para crear valores
def M(**kw):
    return Val(0, dict(kw))


def L(items):
    return Val(1, list(items))


def S(s):
    return Val(2, str(s))


def B(n):
    return Val(3, int(n))


def I(n):
    return Val(5, int(n))


def F(x):
    return Val(6, float(x))


def D(x):
    return Val(8, float(x))


class _R:
    def __init__(self, b):
        self.b = b
        self.i = 0

    def take(self, fmt):
        v = struct.unpack_from(fmt, self.b, self.i)
        self.i += struct.calcsize(fmt)
        return v[0]

    def utf(self):
        n = self.take('>H')
        v = self.b[self.i:self.i + n].decode('utf-8', 'replace')
        self.i += n
        return v


_FMT = {3: '>b', 4: '>h', 5: '>i', 6: '>f', 7: '>q', 8: '>d'}
_ARR = {9: '>b', 10: '>h', 11: '>i'}


def read(path):
    """Devuelve (raíz Val, comprimido?)"""
    raw = open(path, 'rb').read()
    gz = raw[:2] == b'\x1f\x8b'
    if gz:
        raw = gzip.decompress(raw)
    assert raw[:4] == b'BBS1', 'no es un archivo BBS1'
    r = _R(raw)
    r.i = 4
    kt = r.take('>B')
    kfmt = {0: '>B', 1: '>H', 2: '>i'}[kt]
    keys = {}
    for _ in range(r.take(kfmt)):
        k = r.take(kfmt)
        keys[k] = r.utf()

    def val():
        t = r.take('>B')
        if t == 0:
            return Val(0, {keys[r.take(kfmt)]: val() for _ in range(r.take('>i'))})
        if t == 1:
            return Val(1, [val() for _ in range(r.take('>i'))])
        if t == 2:
            return Val(2, r.utf())
        if t in _FMT:
            return Val(t, r.take(_FMT[t]))
        if t in _ARR:
            return Val(t, [r.take(_ARR[t]) for _ in range(r.take('>i'))])
        raise ValueError('tipo %d desconocido en %d' % (t, r.i - 1))

    root = val()
    assert r.i == len(raw), 'sobran bytes'
    return root, gz


def _collect(v, keys):
    if v.t == 0:
        for k, x in v.v.items():
            keys.setdefault(k, len(keys))
            _collect(x, keys)
    elif v.t == 1:
        for x in v.v:
            _collect(x, keys)


def dumps(root):
    keys = {}
    _collect(root, keys)
    n = len(keys)
    kt, kfmt = (0, '>B') if n < 256 else ((1, '>H') if n < 65536 else (2, '>i'))
    out = bytearray(b'BBS1')
    out += struct.pack('>B', kt) + struct.pack(kfmt, n)

    def utf(s):
        b = s.encode('utf-8')
        return struct.pack('>H', len(b)) + b
    for k, i in keys.items():
        out += struct.pack(kfmt, i) + utf(k)

    def w(v):
        out.append(v.t)
        if v.t == 0:
            out.extend(struct.pack('>i', len(v.v)))
            for k, x in v.v.items():
                out.extend(struct.pack(kfmt, keys[k]))
                w(x)
        elif v.t == 1:
            out.extend(struct.pack('>i', len(v.v)))
            for x in v.v:
                w(x)
        elif v.t == 2:
            out.extend(utf(v.v))
        elif v.t in _FMT:
            out.extend(struct.pack(_FMT[v.t], v.v))
        elif v.t in _ARR:
            out.extend(struct.pack('>i', len(v.v)))
            for x in v.v:
                out.extend(struct.pack(_ARR[v.t], x))
        else:
            raise ValueError('tipo %d' % v.t)
    w(root)
    return bytes(out)


def write(path, root, gz=True):
    data = dumps(root)
    open(path, 'wb').write(gzip.compress(data) if gz else data)


def plain(v):
    """Val -> datos normales de Python (para leer cómodo)"""
    if v.t == 0:
        return {k: plain(x) for k, x in v.v.items()}
    if v.t == 1:
        return [plain(x) for x in v.v]
    return v.v
