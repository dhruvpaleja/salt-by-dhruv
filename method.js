// charge-pump-check v3 (concept): same math as method.py, so the browser and Python agree.
function runMethod(rows, baselineUntil = '04:59', k = 0.5, h = 5) {
  const base = rows.filter(r => r.time <= baselineUntil);
  if (base.length < 20) throw new Error(`Baseline window has ${base.length} rows; the method needs 20 or more.`);
  const n = base.length, mx = base.reduce((s, r) => s + r.flow, 0) / n, my = base.reduce((s, r) => s + r.vib, 0) / n;
  const sxx = base.reduce((s, r) => s + (r.flow - mx) ** 2, 0);
  if (sxx === 0) throw new Error('Flow never changes in the baseline, so a rate change cannot be told apart from a machine change.');
  const b = base.reduce((s, r) => s + (r.flow - mx) * (r.vib - my), 0) / sxx, a = my - b * mx;
  const sd = Math.sqrt(base.reduce((s, r) => s + (r.vib - (a + b * r.flow)) ** 2, 0) / (n - 2));
  let S = 0, trip = null; const points = [];
  for (const r of rows) {
    const pred = a + b * r.flow, z = (r.vib - pred) / sd;
    S = Math.max(0, S + z - k);
    if (trip === null && r.time > baselineUntil && S > h) trip = r.time;
    points.push({ time: r.time, flow: r.flow, vib: r.vib, pred, z, cusum: S });
  }
  const post = points.filter(p => p.time > baselineUntil);
  const zmax = post.reduce((m, p) => (p.z > m.z ? p : m), post[0]);
  // naive comparison: raw vibration threshold (mean + 3 sd of the first 40 min), no rate model
  const first = rows.slice(0, 40), m0 = first.reduce((s, r) => s + r.vib, 0) / first.length;
  const s0 = Math.sqrt(first.reduce((s, r) => s + (r.vib - m0) ** 2, 0) / (first.length - 1));
  const naive = rows.find(r => r.vib > m0 + 3 * s0);
  return { model: { a, b, sd, n }, trip, zmax: zmax.z, zmaxTime: zmax.time, zlast: points[points.length - 1].z,
           status: trip ? 'elevated' : 'normal', points, naive: naive ? naive.time : null, naiveLimit: m0 + 3 * s0, h };
}
function parseCsv(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/); const cols = head.split(',');
  return lines.map(l => { const v = l.split(','); const o = Object.fromEntries(cols.map((c, i) => [c, v[i]]));
    return { time: o.time, flow: parseFloat(o.flow_m3h), vib: parseFloat(o.vib_mm_s) }; });
}
if (typeof module !== 'undefined') module.exports = { runMethod, parseCsv };
