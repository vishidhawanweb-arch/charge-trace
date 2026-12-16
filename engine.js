// Pure analysis functions: no DOM, so they can be tested in Node.

/** Parse "seconds,volts,amps" CSV. Returns {samples, rejected}; bad rows are reported, never guessed. */
export function parseCsv(text) {
  const samples = [], rejected = [];
  text.trim().split(/\r?\n/).forEach((line, i) => {
    if (i === 0 && /[a-z]/i.test(line)) return; // header
    if (!line.trim()) return;
    const parts = line.split(',').map(p => p.trim());
    const [t, v, a] = parts.map(Number);
    const last = samples[samples.length - 1];
    if (parts.length !== 3 || parts.some(p => p === '') || [t, v, a].some(n => !Number.isFinite(n))) rejected.push({ line: i + 1, reason: 'not three numbers' });
    else if (v < 0 || a < 0) rejected.push({ line: i + 1, reason: 'negative reading' });
    else if (last && t <= last.t) rejected.push({ line: i + 1, reason: 'time went backwards' });
    else samples.push({ t, v, a });
  });
  return { samples, rejected };
}

/** Trapezoidal integration of power (Wh) and current (mAh). */
export function integrate(samples) {
  let wh = 0, mah = 0;
  for (let i = 1; i < samples.length; i++) {
    const p = samples[i - 1], q = samples[i], hours = (q.t - p.t) / 3600;
    wh += ((p.v * p.a + q.v * q.a) / 2) * hours;
    mah += ((p.a + q.a) / 2) * 1000 * hours;
  }
  return { wh, mah };
}

/** A dropout is a run of samples below `floor` amps after charging has started and before it last stops. */
export function findDropouts(samples, floor = 0.05) {
  const live = samples.map(s => s.a >= floor);
  const first = live.indexOf(true), last = live.lastIndexOf(true), out = [];
  for (let i = first; i >= 0 && i <= last; i++) {
    if (live[i]) continue;
    const start = i;
    while (!live[i]) i++;
    out.push({ from: samples[start].t, to: samples[i].t });
  }
  return out;
}

/** Score a session out of 100. Every deduction carries its evidence. */
export function analyse(samples, { ratedWatts = 18 } = {}) {
  if (samples.length < 3) return { grade: null, reason: 'At least 3 valid samples are needed.' };
  const watts = samples.map(s => s.v * s.a), peak = Math.max(...watts);
  const active = samples.filter(s => s.a >= 0.05);
  const { wh, mah } = integrate(samples), dropouts = findDropouts(samples);
  const mean = active.length ? active.reduce((n, s) => n + s.v, 0) / active.length : 0;
  const ripple = active.length ? Math.sqrt(active.reduce((n, s) => n + (s.v - mean) ** 2, 0) / active.length) / mean : 0;
  const findings = [];
  const cut = (points, title, evidence, advice) => findings.push({ points, title, evidence, advice });
  if (peak < ratedWatts * 0.7) cut(peak < ratedWatts * 0.4 ? 45 : 25, 'Low peak power', `${peak.toFixed(1)} W measured against ${ratedWatts} W rated`, 'Try another cable first, then another adapter.');
  if (dropouts.length) cut(Math.min(40, 15 * dropouts.length), 'Charging interrupted', `${dropouts.length} dropout(s), first at ${dropouts[0].from}s`, 'Reseat the connector and check for debris.');
  if (ripple > 0.04) cut(15, 'Unstable voltage', `${(ripple * 100).toFixed(1)}% variation`, 'Test on a different power outlet or adapter.');
  const score = Math.max(0, 100 - findings.reduce((n, f) => n + f.points, 0));
  return { score, grade: score >= 85 ? 'Good' : score >= 60 ? 'Fair' : 'Poor', peak, wh, mah, ripple, dropouts, findings };
}
