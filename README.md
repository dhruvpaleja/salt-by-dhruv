# Run inspector for Salt (concept)

Unsolicited concept by Dhruv Paleja, not affiliated with Salt AI.

Live: https://salt-by-dhruv.chindhru.workers.dev

- `site/`: the page (Vite, React, Tailwind 4, framer-motion, lenis). The inspector is plain React state: it streams the six steps, retries a historian timeout, fails readably on a gap with the next step, gates the work order on `approve:work_order` (run-as-user), and exports the run record as JSON.
- `method.py` / `method.js` (and `site/src/method.js`): the same charge pump check (rate model by OLS, residual z, one-sided CUSUM). Both print trip 05:22, z max 17.51 on the demo data.
- `gen.py`: makes `p201a.csv`, synthetic data (not real plant data).

```
python gen.py && python method.py p201a.csv
cd site && npm install && npm run build
```

Logo, fonts, crystal video and industry images belong to Salt.
