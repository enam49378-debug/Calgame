// Opciones: pinta el tramo lleno de cada deslizador (variable CSS --v) para el estilo del menú de configuración.
(() => {
  const root = () => document.getElementById('pause-settings');
  const pinta = r => { const mn = +r.min || 0, mx = +r.max || 100, v = Math.max(0, Math.min(1, ((+r.value) - mn) / ((mx - mn) || 1))); r.style.setProperty('--v', (v * 100).toFixed(1) + '%'); };
  const todos = () => { const p = root(); if (p) p.querySelectorAll('input[type=range]').forEach(pinta); };
  document.addEventListener('input', e => { const t = e.target; if (t && t.matches && t.matches('#pause-settings input[type=range]')) pinta(t); }, true);
  const arma = () => {
    const p = document.getElementById('pause'); if (!p) return false;
    new MutationObserver(todos).observe(p, { attributes: true, subtree: true, attributeFilter: ['class'] });
    p.addEventListener('click', () => setTimeout(todos, 0), true); todos(); return true;
  };
  if (!arma()) document.addEventListener('DOMContentLoaded', arma);
})();
