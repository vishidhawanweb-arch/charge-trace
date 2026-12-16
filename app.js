import { parseCsv, analyse } from './engine.js';
import { SAMPLES } from './samples.js';
const $ = id => document.getElementById(id);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? '', className: cls ?? '' });
Object.keys(SAMPLES).forEach(k => $('sample').append(el('option', k)));

function chart(samples) {
  const W = 1000, H = 260, L = 44, B = 28, w = samples.map(s => s.v * s.a), max = Math.max(...w, 1) * 1.1, end = samples.at(-1).t, start = samples[0].t;
  const x = t => L + (t - start) / (end - start) * (W - L - 10), y = p => H - B - p / max * (H - B - 10);
  const ticks = [0, .25, .5, .75, 1];
  $('chart').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Charging power over time">` +
    ticks.map(k => `<line x1="${L}" x2="${W - 10}" y1="${y(max * k)}" y2="${y(max * k)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(max * k) + 4}" text-anchor="end">${(max * k).toFixed(0)} W</text><text x="${x(start + (end - start) * k)}" y="${H - 8}" text-anchor="${k === 1 ? 'end' : 'middle'}">${Math.round((start + (end - start) * k) / 60)} min</text>`).join('') +
    `<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${samples.map((s, i) => `${x(s.t)},${y(w[i])}`).join(' ')}"/></svg>`;
}
function render() {
  const { samples, rejected } = parseCsv($('csv').value), r = analyse(samples, { ratedWatts: Number($('rated').value) || 18 });
  $('stats').replaceChildren(); $('findings').replaceChildren(); $('chart').replaceChildren();
  $('rejected').textContent = rejected.length ? `${rejected.length} row(s) ignored. First: line ${rejected[0].line}, ${rejected[0].reason}.` : `${samples.length} samples read, none rejected.`;
  if (!r.grade) { $('findings').append(el('p', r.reason, 'warn')); return; }
  chart(samples);
  [[`${r.grade} · ${r.score}`, 'Score out of 100'], [`${r.peak.toFixed(1)} W`, 'Peak power'], [`${r.wh.toFixed(2)} Wh`, 'Energy delivered'], [`${r.mah.toFixed(0)} mAh`, 'Charge delivered'], [r.dropouts.length, 'Dropouts']].forEach(([v, l], i) => {
    const d = el('div'); d.append(el('b', v, i ? '' : { Good: 'ok', Fair: 'warn', Poor: 'bad' }[r.grade]), el('span', l)); $('stats').append(d); });
  if (!r.findings.length) $('findings').append(el('p', 'No problems found in this session.', 'ok'));
  r.findings.forEach(f => { const d = el('p'); d.append(el('b', `${f.title} (−${f.points}). `), `${f.evidence}. ${f.advice}`); $('findings').append(d); });
}
$('sample').onchange = () => { $('csv').value = SAMPLES[$('sample').value]; render(); };
$('csv').oninput = $('rated').oninput = render;
$('file').onchange = async e => { if (e.target.files[0]) { $('csv').value = await e.target.files[0].text(); render(); } };
$('sample').onchange();
