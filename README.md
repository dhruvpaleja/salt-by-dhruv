# Run inspector for Salt (concept)

Unsolicited concept by Dhruv Paleja, not affiliated with Salt AI. Live: https://dhruvpaleja.github.io/salt-by-dhruv/

- `method.py` / `method.js`: the same charge pump check (rate model by OLS, residual z, one-sided CUSUM). Both print trip 05:22, z max 17.51 on the demo data.
- `gen.py`: makes `p201a.csv`, synthetic data (not real plant data).
- `index.html`: streams the run, retries a timeout, fails readably on a gap, gates the work order on approval, and exports the run record.

```
python gen.py && python method.py p201a.csv
```
