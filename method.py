"""charge-pump-check v3 (concept). Pure Python, no deps.
Separates a change in flow rate from a change in the machine:
1. fit vibration ~ a + b*flow on a baseline window (OLS)
2. residual z-scores against the baseline residual spread
3. one-sided CUSUM drift test on z (k=0.5, h=5)
usage: python method.py p201a.csv  -> prints the run result as JSON"""
import csv, json, math, sys

def run(rows, baseline_until='04:59', k=0.5, h=5.0):
    base = [r for r in rows if r['time'] <= baseline_until]
    if len(base) < 20:
        raise ValueError(f'baseline window has {len(base)} rows, needs 20+')
    xs = [r['flow'] for r in base]; ys = [r['vib'] for r in base]
    n = len(xs); mx = sum(xs) / n; my = sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx == 0:
        raise ValueError('flow never changes in the baseline, so rate and machine cannot be separated')
    b = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    a = my - b * mx
    res_b = [y - (a + b * x) for x, y in zip(xs, ys)]
    sd = math.sqrt(sum(e * e for e in res_b) / (n - 2))
    S = 0.0; trip = None; out = []
    for r in rows:
        pred = a + b * r['flow']; z = (r['vib'] - pred) / sd
        S = max(0.0, S + z - k)
        if trip is None and r['time'] > baseline_until and S > h:
            trip = r['time']
        out.append({'time': r['time'], 'pred': round(pred, 4), 'z': round(z, 2), 'cusum': round(S, 2)})
    post = [o for o in out if o['time'] > baseline_until]
    zmax = max(post, key=lambda o: o['z'])
    return {'model': {'a': round(a, 4), 'b': round(b, 5), 'sd': round(sd, 4), 'n_baseline': n},
            'trip_time': trip, 'z_max': zmax['z'], 'z_max_time': zmax['time'],
            'z_last': out[-1]['z'], 'status': 'elevated' if trip else 'normal', 'points': out}

def load(path):
    with open(path, newline='') as f:
        return [{'time': r['time'], 'flow': float(r['flow_m3h']), 'vib': float(r['vib_mm_s'])} for r in csv.DictReader(f)]

if __name__ == '__main__':
    res = run(load(sys.argv[1]))
    res.pop('points')
    print(json.dumps(res, indent=1))
