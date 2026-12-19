// Convierte origen/Main.dc.html (diseño de Claude) en una web estática en web/. Uso: node build.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'origen/Main.dc.html'), 'utf8');
let tpl = src.slice(src.indexOf('<x-dc>') + 6, src.indexOf('</x-dc>'));
const css = tpl.match(/<style>([\s\S]*?)<\/style>/)[1];
tpl = tpl.replace(/<helmet>[\s\S]*?<\/helmet>/, '').replace(/<!--[\s\S]*?-->/g, '');
const logic = src.match(/<script[^>]*data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1];
// En el diseño es un marco fijo; en un móvil real ocupa toda la pantalla.
const FRAME = 'width: 390px; height: 844px;';
if (!tpl.includes(FRAME)) throw new Error('No encuentro el marco de 390x844');
tpl = tpl.replace(FRAME, 'width: 100%; max-width: 480px; margin: 0 auto; height: 100vh; height: 100dvh;');

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: '\u00a0' };
const dec = (s) => s.replace(/&(#?\w+);/g, (m, e) => { if (!(e in ENT)) throw new Error('Entidad ' + m); return ENT[e]; });
const ref = (p, sc) => {
  p = p.trim();
  if (/^(true|false|null|-?\d+(\.\d+)?)$/.test(p)) return p;
  if (!/^[A-Za-z_]\w*(\.\w+)*$/.test(p)) throw new Error('Expresión no admitida: ' + p);
  const [h, ...r] = p.split('.');
  return (sc.includes(h) ? h + '_' : 'v.' + h) + r.map((x) => '?.' + x).join('');
};
const val = (s, sc) => {
  const one = s.match(/^\s*\{\{([^}]*)\}\}\s*$/);
  if (one) return ref(one[1], sc);
  const parts = s.split(/\{\{([^}]*)\}\}/);
  if (parts.length === 1) return JSON.stringify(dec(s));
  return parts.map((p, i) => (i % 2 ? `(${ref(p, sc)} ?? '')` : JSON.stringify(dec(p)))).join('+');
};
const VOID = new Set(['input', 'img', 'br', 'hr']);
const tok = tpl.match(/<\/?[a-zA-Z][^\s>\/]*(?:\s+[\w:-]+(?:="[^"]*")?)*\s*\/?>|[^<]+/g);
if (tok.join('') !== tpl) throw new Error('HTML no reconocido');
let i = 0;
function kids(close, sc) {
  const out = [];
  while (i < tok.length) {
    const t = tok[i++];
    if (t[0] !== '<') {
      t.replace(/\s+/g, ' ').split(/(\{\{[^}]*\}\})/).filter(Boolean).forEach((p) => out.push(val(p[0] === '{' ? p : p, sc)));
      continue;
    }
    if (t[1] === '/') { if (t.slice(2, -1).trim() !== close) throw new Error('Cierre inesperado ' + t); return out; }
    const tag = t.match(/^<([^\s>\/]+)/)[1], at = {};
    for (const m of t.slice(tag.length + 1).matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) at[m[1]] = m[2] ?? '';
    if (tag === 'sc-if') { out.push(`(${val(at.value, sc)} ? [${kids(tag, sc)}] : null)`); continue; }
    if (tag === 'sc-for') {
      const list = val(at.list, sc);
      out.push(`(${list} || []).map((${at.as}_) => h(F, null, ${kids(tag, sc.concat(at.as))}))`); continue;
    }
    const props = Object.entries(at).map(([k, x]) => {
      if (tag === 'input' && k === 'onChange') k = 'onInput';
      return JSON.stringify(k) + ':' + val(x, sc);
    });
    const ch = VOID.has(tag) || /\/>$/.test(t) ? [] : kids(tag, sc);
    out.push(`h(${JSON.stringify(tag)},{${props}}${ch.length ? ',' + ch : ''})`);
  }
  if (close) throw new Error('Falta cerrar ' + close);
  return out;
}
const body = kids(null, []);
const js = `/* Generado por build.js: no editar a mano */
${fs.readFileSync(path.join(__dirname, 'vendor/preact.min.js'), 'utf8').replace(/\/\/# sourceMappingURL.*/, '')}
(function(){'use strict';
const {h, Fragment: F, Component: DCLogic, render} = preact;
${logic}
class App extends Component { render() { const v = this.renderVals(); return h(F, null, ${body}); } }
render(h(App), document.getElementById('app'));
})();
`;
const face = (n, f, ws) => ws.map((w) => `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(fonts/${f}-latin-${w}-normal.woff2) format('woff2')}`).join('\n');
const ver = require('crypto').createHash('sha256').update(js + css).digest('hex').slice(0, 10);
fs.writeFileSync(path.join(__dirname, 'web/app.js'), js);
fs.writeFileSync(path.join(__dirname, 'web/estilos.css'), face('Inter', 'inter', [400, 500, 600, 700]) + '\n' + face('Space Grotesk', 'space-grotesk', [500, 600, 700]) + '\nhtml{background:#E2E5E0}' + css);
fs.writeFileSync(path.join(__dirname, 'web/index.html'), `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#0F6E5C">
<title>PRE-IT · Salud y autocuidado</title>
<link rel="icon" href="icono.svg" type="image/svg+xml">
<link rel="stylesheet" href="estilos.css?v=${ver}">
</head>
<body>
<div id="app"></div>
<noscript>Activa JavaScript para usar PRE-IT.</noscript>
<script src="app.js?v=${ver}"></script>
</body>
</html>
`);
console.log('Web generada, versión ' + ver);
