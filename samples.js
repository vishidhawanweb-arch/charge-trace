// Synthetic sessions generated from formulas. No real device data.
const make = fn => 'seconds,volts,amps\n' + Array.from({ length: 121 }, (_, i) => { const t = i * 10, [v, a] = fn(t, i); return `${t},${v.toFixed(3)},${Math.max(0, a).toFixed(3)}`; }).join('\n');
const taper = t => t < 700 ? 2 : 2 * Math.exp(-(t - 700) / 350);
export const SAMPLES = {
  'Healthy 18 W charge': make((t, i) => [9 + 0.03 * Math.sin(i), taper(t)]),
  'Loose connector': make((t, i) => [9 + 0.04 * Math.sin(i), (t > 300 && t < 360) || (t > 620 && t < 660) ? 0 : taper(t)]),
  'Weak cable': make((t, i) => [5 + 0.35 * Math.sin(i * 1.7), 1.05 + 0.08 * Math.sin(i / 3)]),
};
