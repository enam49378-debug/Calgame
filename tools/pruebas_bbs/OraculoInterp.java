// Oráculo: evalúa las interpolaciones REALES del jar de BBS para comparar con tools/bbs_interp.py.
// Uso (lo hace solo tools/pruebas_bbs/comparar_interp.py):
//   javac -cp <jar> -d <tmp> OraculoInterp.java && java -cp <jar>;<tmp> OraculoInterp > salida.txt
import java.util.*;
import mchorse.bbs_mod.utils.interps.*;
import mchorse.bbs_mod.utils.keyframes.BezierUtils;

public class OraculoInterp {
    public static void main(String[] a) {
        Random r = new Random(1234);
        List<String> nombres = new ArrayList<>(Interpolations.MAP.keySet());
        Collections.sort(nombres);
        for (String n : nombres) {
            IInterp it = Interpolations.MAP.get(n);
            for (int i = 0; i < 60; i++) {
                InterpContext c = new InterpContext();
                double a0 = r.nextGaussian() * 3, aa = r.nextGaussian() * 3, b = r.nextGaussian() * 3, b0 = r.nextGaussian() * 3;
                if (i % 7 == 0) { a0 = aa; }                 // vecinos repetidos (bordes de pista)
                if (i % 11 == 0) { b0 = b; }
                double x = i == 0 ? 0 : i == 1 ? 1 : r.nextDouble();
                c.set(a0, aa, b, b0, x);
                boolean ini = i % 5 == 0, fin = i % 3 == 0;
                c.setBoundary(ini, fin);
                double w0 = 1 + r.nextDouble(), w1 = 1, w2 = 1 + r.nextDouble(), w3 = 1 + r.nextDouble();
                c.weights(w0, w1, w2, w3);
                double v1 = 0, v2 = 0, v3 = 0, v4 = 0;
                if (i >= 20) { v1 = r.nextGaussian() * 2; v2 = r.nextGaussian(); v3 = r.nextGaussian(); v4 = r.nextGaussian(); }
                if (n.equals("step") && i >= 20) v1 = 2 + r.nextInt(8);
                c.extra(v1, v2, v3, v4);
                double res = it.interpolate(c);
                System.out.println(String.join(" ", n, d(a0), d(aa), d(b), d(b0), d(x), d(v1), d(v2), d(v3), d(v4),
                    ini ? "1" : "0", fin ? "1" : "0", d(w0), d(w1), d(w2), d(w3), d(res)));
            }
        }
        for (int i = 0; i < 80; i++) {                         // bezier con manijas (pistas de un número)
            double va = r.nextGaussian() * 5, vb = r.nextGaussian() * 5;
            float ta = r.nextInt(40), tb = ta + 1 + r.nextInt(30);
            float rx = (float) (r.nextDouble() * 12), ry = (float) (r.nextGaussian() * 3), lx = (float) (r.nextDouble() * 12), ly = (float) (r.nextGaussian() * 3);
            float x = (float) r.nextDouble();
            double res = BezierUtils.get(va, vb, ta, tb, rx, ry, lx, ly, x);
            System.out.println(String.join(" ", "BEZ", d(va), d(vb), d(ta), d(tb), d(rx), d(ry), d(lx), d(ly), d(x), d(res)));
        }
    }
    static String d(double v) { return Double.toString(v); }
}
