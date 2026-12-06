import { AnimatePresence, motion, useInView, useScroll, useTransform } from "framer-motion";
import Lenis from "lenis";
import { useEffect, useRef, useState } from "react";
import { parseCsv, runMethod } from "./method.js";

const ease = [0.22, 1, 0.36, 1];
const REPO = "https://github.com/dhruvpaleja/salt-by-dhruv";
const WORDS = ["what ran.", "what failed.", "why.", "what's next.", "who approved."];
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString().slice(11, 23);
const f2 = (x) => (x >= 0 ? "+" : "") + x.toFixed(1);
const secs = (t0) => ((performance.now() - t0) / 1000).toFixed(1) + "s";
async function sha256(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- motion helpers ---------- */
function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    const lenis = new Lenis({ lerp: 0.1 });
    let id = 0;
    const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
    id = requestAnimationFrame(raf);
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#") return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -76 }); }
    };
    document.addEventListener("click", onClick);
    return () => { cancelAnimationFrame(id); lenis.destroy(); document.removeEventListener("click", onClick); };
  }, []);
}

function Reveal({ children, delay = 0, className = "", y = 18, as = "div", ...rest }) {
  const M = motion[as];
  return (
    <M className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 1, delay, ease }} {...rest}>
      {children}
    </M>
  );
}

const B = "inline-flex items-center justify-center whitespace-nowrap rounded-[4px] font-medium tracking-[-0.02em] transition duration-300 active:scale-[.98]";
const FILL = "bg-ac text-black hover:-translate-y-0.5 hover:bg-[#6fcac2]";
const LINE = "border border-tx/90 text-white hover:-translate-y-0.5 hover:bg-white/5";
const MD = "h-12 px-6 text-[16px]";
const btn = `${B} ${MD}`;
const btnFill = `${B} ${MD} ${FILL}`;
const btnLine = `${B} ${MD} ${LINE}`;

/* ---------- nav ---------- */
function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on(); window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}
      className={`fixed inset-x-0 top-7 z-50 border-b transition-colors duration-300 ${scrolled ? "border-white/[.07] bg-bg/80 backdrop-blur-xl" : "border-transparent"}`}>
      <div className="mx-auto flex h-[64px] max-w-[1240px] items-center gap-8 px-5 sm:h-[74px] sm:px-6">
        <a href="https://www.salt.ai" aria-label="Salt"><img src="logo.png" alt="salt" width="118" height="34" className="h-[30px] w-auto sm:h-[34px]" /></a>
        <nav className="hidden items-center gap-7 text-[14px] text-mu lg:flex">
          <a href="#run" className="transition hover:text-white">The run</a>
          <a href="#industries" className="transition hover:text-white">Industries</a>
          <a href="#contract" className="transition hover:text-white">The contract</a>
          <a href={REPO} className="transition hover:text-white">Code</a>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <span className="hidden sm:block"><a href={REPO} className={btnLine}>View the code</a></span>
          <a href="#run" className={`${B} ${FILL} h-10 px-4 text-[14px] sm:h-12 sm:px-6 sm:text-[16px]`}>Run it</a>
        </div>
      </div>
    </motion.header>
  );
}

/* ---------- hero ---------- */
function RotatingWord({ word }) {
  return (
    <span className="relative -mb-[0.16em] inline-block h-[1.16em] overflow-hidden align-top leading-[1.06] text-ac">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="inline-flex" initial="hidden" animate="show" exit="exit">
          {word.split("").map((ch, k) => (
            <motion.span key={k} className="inline-block whitespace-pre"
              variants={{ hidden: { y: "105%", opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)" }, exit: { y: "-105%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.24, delay: k * 0.008, ease: "easeIn" } } }}
              transition={{ duration: 0.55, delay: k * 0.022, ease }}>{ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const FEED = [
  ["run.started", "run_as: shift lead"], ["step.started", "read"], ["step.retry", "historian.timeout, 2 s"], ["step.done", "read · 121 rows"],
  ["step.done", "validate · no gaps"], ["step.done", "fit · sd 0.048"], ["step.done", "drift · trip 05:22"], ["approval.requested", "approve:work_order"],
  ["approval.granted", "process engineer"], ["run.finished", "released"],
];
function LiveFeed() {
  const [n, setN] = useState(4);
  useEffect(() => { const t = setInterval(() => setN((v) => v + 1), 1500); return () => clearInterval(t); }, []);
  const rows = Array.from({ length: 4 }, (_, k) => ({ k: n - 3 + k, e: FEED[(n - 3 + k) % FEED.length] }));
  return (
    <div className="w-[min(86vw,330px)] rounded-[4px] border border-white/10 bg-p2/80 p-4 shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)] backdrop-blur-md">
      <div className="mb-3 flex items-center gap-2 font-mono text-[11px] text-mu">
        <span className="h-1.5 w-1.5 rounded-full bg-ac" style={{ animation: "blink 1.4s infinite" }} />charge-pump-check · events
      </div>
      <div className="relative h-[104px] overflow-hidden">
        <AnimatePresence initial={false}>
          {rows.map(({ k, e }, i) => (
            <motion.div key={k} layout initial={{ opacity: 0, y: 16, filter: "blur(4px)" }} animate={{ opacity: 1 - (3 - i) * 0.2, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5, ease }} className="flex h-[26px] items-center gap-2 truncate font-mono text-[12px]">
              <span className={e[0].includes("retry") || e[0].includes("approval.req") ? "text-warn" : "text-ac"}>{e[0]}</span><span className="truncate text-mu">{e[1]}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yCrystal = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const rCrystal = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const yText = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((v) => v + 1), 2400); return () => clearInterval(t); }, []);
  const rise = (k) => ({ initial: { opacity: 0, y: 24, filter: "blur(10px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 1.1, delay: 0.1 + k * 0.1, ease } });
  return (
    <section ref={ref} className="relative overflow-x-clip pt-[96px] sm:pt-[132px]">
      <div aria-hidden className="grain pointer-events-none absolute inset-0 [mask-image:linear-gradient(#000_60%,transparent)]" />
      <div aria-hidden className="glow pointer-events-none absolute right-[-10%] top-[8%] h-[640px] w-[760px]" />
      <div className="relative mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)] items-center gap-8 px-5 sm:px-6 lg:min-h-[640px] lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <motion.div style={{ y: yText }}>
          <h1 className="font-serif text-[clamp(38px,10.6vw,56px)] font-bold leading-[1.04] tracking-[-0.05em] text-white sm:text-[clamp(60px,6.1vw,92px)] sm:leading-[1]">
            <motion.span className="block" {...rise(0)}>One question.</motion.span>
            <motion.span className="block whitespace-nowrap" {...rise(1)}>See <RotatingWord word={WORDS[i % WORDS.length]} /></motion.span>
          </h1>
          <motion.p {...rise(2)} className="mt-6 max-w-[34ch] text-[18px] leading-[1.5] text-mu sm:mt-8 sm:text-[20px]">
            The shift lead's question from your homepage, running for real. Each step streams, a bad read retries, a broken export fails in plain words, and the work order waits for the person cleared to release it.
          </motion.p>
          <motion.div {...rise(3)} className="mt-8 grid gap-3 sm:flex">
            <a href="#run" className={`${B} ${FILL} h-[52px] px-6 text-[16px] sm:h-12`}>Run the pipeline</a>
            <a href={REPO} className={`${B} ${LINE} h-[52px] px-6 text-[16px] sm:h-12`}>Read the code</a>
          </motion.div>
          <motion.p {...rise(4)} className="mt-5 flex items-center gap-2 text-[13px] text-mu2">
            <span className="h-1.5 w-1.5 rounded-full bg-ac" />Working demo · same math in Python and JS · synthetic data
          </motion.p>
        </motion.div>
        <div className="relative mx-auto h-[340px] w-full max-w-[520px] sm:h-[460px] lg:h-[560px]">
          <motion.div style={{ y: yCrystal, rotate: rCrystal }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, delay: 0.2, ease }}
            className="absolute inset-0">
            <video src="m/crystal.mp4" poster="m/crystal.jpg" autoPlay muted loop playsInline aria-hidden
              className="h-full w-full object-cover mix-blend-lighten [mask-image:radial-gradient(closest-side,#000_62%,transparent)]" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.7, ease }}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 sm:bottom-6 lg:left-auto lg:right-0 lg:translate-x-0">
            <LiveFeed />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ---------- the inspector ---------- */
const STEPS = [["read", "Read historian export"], ["validate", "Validate input"], ["fit", "Fit rate model"], ["drift", "Residuals + drift test"], ["advise", "Write advisory"], ["wo", "Draft work order"]];

function Seg({ label, value, options, onChange }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="shrink-0 text-[13px] text-mu">{label}</span>
      <div role="group" aria-label={label} className="flex min-w-0 overflow-x-auto rounded-[4px] border border-ln2 [scrollbar-width:none]">
        {options.map(([v, t]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
            className={`shrink-0 px-3 py-2 text-[13px] transition ${value === v ? "bg-p3 text-tx" : "text-mu hover:text-tx"}`}>{t}</button>
        ))}
      </div>
    </div>
  );
}

function Dot({ st }) {
  const base = "mt-[3px] h-[18px] w-[18px] shrink-0 rounded-full border-2";
  if (st === "run") return <span className={`${base} border-ac border-t-transparent`} style={{ animation: "spin .8s linear infinite" }} />;
  if (st === "ok") return <span className={`${base} border-ac bg-ac`} />;
  if (st === "fail") return <span className={`${base} border-bad bg-bad`} />;
  if (st === "wait") return <span className={`${base} border-warn`} />;
  return <span className={`${base} border-ln2`} />;
}

function chartSvg(R) {
  const P = R.points, W = 1200, H = 330, L = 50, Rr = 20, T = 18, B = 34, h1 = 190;
  const x = (i) => L + ((W - L - Rr) * i) / (P.length - 1);
  const vs = P.flatMap((p) => [p.vib, p.pred]).concat([R.naiveLimit]);
  const lo = Math.min(...vs) - 0.05, hi = Math.max(...vs) + 0.05;
  const y = (v) => T + h1 * (1 - (v - lo) / (hi - lo));
  const cmax = Math.max(...P.map((p) => p.cusum), R.h * 1.4), y2 = (v) => T + h1 + 30 + 70 * (1 - v / cmax);
  const path = (f, yy) => P.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yy(f(p)).toFixed(1)}`).join("");
  const it = (t) => P.findIndex((p) => p.time === t);
  let s = "";
  for (const t of ["04:00", "04:30", "05:00", "05:30", "06:00"]) { const i = it(t); s += `<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${H - B}" stroke="#1d1d24"/><text x="${x(i)}" y="${H - 12}" text-anchor="middle">${t}</text>`; }
  s += `<rect x="${L}" y="${T}" width="${x(it("04:59")) - L}" height="${h1}" fill="#5fbeb6" opacity=".05"/><text x="${L + 8}" y="${T + 14}">baseline window</text>`;
  s += `<line x1="${L}" x2="${W - Rr}" y1="${y(R.naiveLimit)}" y2="${y(R.naiveLimit)}" stroke="#e46a6a" stroke-dasharray="5 5" opacity=".7"/><text x="${W - Rr}" y="${y(R.naiveLimit) - 6}" text-anchor="end" style="fill:#e46a6a">raw alarm limit</text>`;
  s += `<path class="ln" d="${path((p) => p.pred, y)}" fill="none" stroke="#8a8a96" stroke-width="1.5" stroke-dasharray="3 3"/>`;
  s += `<path class="ln" d="${path((p) => p.vib, y)}" fill="none" stroke="#e2e2e6" stroke-width="1.6"/>`;
  const ni = it(R.naive); s += `<circle cx="${x(ni)}" cy="${y(P[ni].vib)}" r="6" fill="none" stroke="#e46a6a" stroke-width="2"/><text x="${x(ni) + 10}" y="${y(P[ni].vib) - 14}" style="fill:#e46a6a">${R.naive} raw alarm: flow went up</text>`;
  const ti = it(R.trip); s += `<line x1="${x(ti)}" x2="${x(ti)}" y1="${T}" y2="${H - B}" stroke="#5fbeb6" stroke-width="1.5"/><text x="${x(ti) + 8}" y="${T + 14}" style="fill:#5fbeb6">${R.trip} drift test trips</text>`;
  s += `<text x="${L - 8}" y="${y(hi - 0.05)}" text-anchor="end">mm/s</text>`;
  s += `<line x1="${L}" x2="${W - Rr}" y1="${y2(R.h)}" y2="${y2(R.h)}" stroke="#5fbeb6" stroke-dasharray="4 4" opacity=".6"/><text x="${W - Rr}" y="${y2(R.h) - 6}" text-anchor="end">h = 5</text>`;
  s += `<path class="ln" d="${path((p) => Math.min(p.cusum, cmax), y2)}" fill="none" stroke="#5fbeb6" stroke-width="1.8"/><text x="${L + 8}" y="${T + h1 + 44}">CUSUM on residual z</text>`;
  s += `<text x="${W - Rr}" y="${T + h1 - 6}" text-anchor="end">— vibration   - - model from flow</text>`;
  return s;
}

function Inspector() {
  const ref = useRef(null), logRef = useRef(null), token = useRef(0), data = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 30%"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const [role, setRole] = useState("lead");
  const [scn, setScn] = useState("clean");
  const [run, setRun] = useState(null);
  const [res, setRes] = useState(null);
  const [ready, setReady] = useState(false);
  const busy = run && (run.status === "running");

  useEffect(() => { fetch("p201a.csv").then((r) => r.text()).then((t) => { const csv = t.trim(); data.current = { csv, rows: parseCsv(csv) }; setRes(runMethod(data.current.rows)); setReady(true); }); }, []);
  useEffect(() => { if (inView && ready && !run) go(); }, [inView, ready]); // eslint-disable-line
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = 1e6; }, [run?.events.length]);

  async function go() {
    const my = ++token.current, alive = () => token.current === my;
    const { csv, rows: all } = data.current;
    const id = "run_" + Math.random().toString(36).slice(2, 8);
    const patch = (p) => alive() && setRun((r) => ({ ...r, ...p }));
    const step = (i, p) => alive() && setRun((r) => ({ ...r, steps: r.steps.map((s, k) => (k === i ? { ...s, ...p } : s)) }));
    const ev = (e, d) => alive() && setRun((r) => ({ ...r, events: [...r.events, { t: now(), ev: e, ...d }] }));
    setRun({ id, status: "running", run_as: role === "lead" ? "shift lead" : "process engineer", scenario: scn, started: new Date().toISOString(), steps: STEPS.map(() => ({ st: "", d: "queued", tm: "" })), events: [{ t: now(), ev: "run.started", run_id: id, run_as: role === "lead" ? "shift lead" : "process engineer" }], answer: null, approval: null });
    // 1 read
    let t0 = performance.now(); step(0, { st: "run", d: "reading p201a.csv" }); ev("step.started", { step: "read" });
    if (scn === "retry") {
      await sleep(900); if (!alive()) return;
      step(0, { st: "run", d: <span className="text-warn">attempt 1: historian timeout after 30 s · retrying in 2 s (1 of 3)</span> });
      ev("step.retry", { step: "read", attempt: 1, error: "historian.timeout", backoff_s: 2 });
      await sleep(1400);
    } else await sleep(500);
    if (!alive()) return;
    const inGap = (t) => t >= "04:20" && t <= "04:44";
    const rows = scn === "gap" ? all.filter((r) => !inGap(r.time)) : all;
    const text = scn === "gap" ? csv.split("\n").filter((l) => !inGap(l.slice(0, 5))).join("\n") : csv;
    const sha = await sha256(text);
    patch({ sha, rows: rows.length });
    step(0, { st: "ok", d: `${rows.length} rows · sha256 ${sha.slice(0, 12)}…${scn === "retry" ? " · ok on attempt 2" : ""}`, tm: secs(t0) });
    ev("step.done", { step: "read", rows: rows.length, attempts: scn === "retry" ? 2 : 1 });
    // 2 validate
    t0 = performance.now(); step(1, { st: "run", d: "checking columns, order and gaps" }); ev("step.started", { step: "validate" });
    await sleep(450); if (!alive()) return;
    const m = (s) => +s.slice(0, 2) * 60 + +s.slice(3);
    const gaps = []; for (let i = 1; i < rows.length; i++) if (m(rows[i].time) - m(rows[i - 1].time) > 1) gaps.push([rows[i - 1].time, rows[i].time]);
    const baseRows = rows.filter((r) => r.time <= "04:59").length;
    if (gaps.length) {
      const [a, b] = gaps[0];
      const from = `${a.slice(0, 3)}${String(+a.slice(3) + 1).padStart(2, "0")}`, to = `${b.slice(0, 3)}${String(+b.slice(3) - 1).padStart(2, "0")}`;
      step(1, { st: "fail", tm: secs(t0), d: <><span className="text-bad">No rows from {from} to {to}.</span> The rate model needs a continuous baseline, and the gap leaves {baseRows} of 60 minutes with a split in the middle.<br /><b className="font-medium text-tx">Next:</b> re-export 04:00 to 06:00 from the historian, or set the baseline to 04:45-04:59 and accept a weaker model.</> });
      for (let i = 2; i < STEPS.length; i++) step(i, { st: "", d: "skipped: input failed validation" });
      ev("step.failed", { step: "validate", error: "input.gap", from: a, to: b, next: "re-export or narrow baseline" });
      patch({ status: "failed", finished: new Date().toISOString(), answer: "gap" });
      return;
    }
    step(1, { st: "ok", d: `4 columns typed · ${rows.length} rows · no gaps · baseline ${baseRows} rows`, tm: secs(t0) });
    ev("step.done", { step: "validate", baseline_rows: baseRows });
    // 3 fit, 4 drift
    t0 = performance.now(); step(2, { st: "run", d: "OLS on 04:00 to 04:59" }); ev("step.started", { step: "fit" });
    await sleep(600); if (!alive()) return;
    const R = runMethod(rows); setRes(R);
    step(2, { st: "ok", d: `vibration = ${R.model.a.toFixed(3)} + ${R.model.b.toFixed(4)} × flow · residual sd ${R.model.sd.toFixed(3)} mm/s`, tm: secs(t0) });
    ev("step.done", { step: "fit", a: +R.model.a.toFixed(4), b: +R.model.b.toFixed(5), sd: +R.model.sd.toFixed(4) });
    t0 = performance.now(); step(3, { st: "run", d: "z-scores and CUSUM (k 0.5, h 5)" }); ev("step.started", { step: "drift" });
    await sleep(600); if (!alive()) return;
    step(3, { st: "ok", tm: secs(t0), d: <>drift test tripped at <b className="font-medium text-tx">{R.trip}</b> · z max {f2(R.zmax)} at {R.zmaxTime} · flow change at 04:40 absorbed by the model</> });
    ev("step.done", { step: "drift", trip_time: R.trip, z_max: +R.zmax.toFixed(2) });
    // 5 advise
    t0 = performance.now(); step(4, { st: "run", d: "writing the answer in the run's own numbers" });
    await sleep(500); if (!alive()) return;
    step(4, { st: "ok", d: "advisory: engineer review before release", tm: secs(t0) }); ev("step.done", { step: "advise" });
    // 6 work order
    step(5, { st: "wait", d: "drafted · waiting for approve:work_order" });
    ev("approval.requested", { step: "wo", permission: "approve:work_order" });
    patch({ status: "waiting_for_approval", answer: "ok", result: { status: R.status, trip_time: R.trip, z_max: +R.zmax.toFixed(2) } });
  }

  function approve() {
    const at = new Date().toISOString();
    setRun((r) => ({ ...r, approval: { by: "process engineer", at }, status: "released", finished: at,
      steps: r.steps.map((s, k) => (k === 5 ? { ...s, st: "ok", d: "released by process engineer" } : s)),
      events: [...r.events, { t: now(), ev: "approval.granted", step: "wo", by: "process engineer" }, { t: now(), ev: "run.finished", status: "released" }] }));
  }

  function download() {
    const r = run, rec = { run_id: r.id, pipeline: "charge-pump-check", method_version: 3, published_by: "process engineering", run_as: r.run_as, scenario: r.scenario, started: r.started, finished: r.finished || null, status: r.status, inputs_sha256: r.sha, rows: r.rows, result: r.result || null, approval: r.approval, events: r.events };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(rec, null, 2)], { type: "application/json" })); a.download = r.id + ".json"; a.click();
  }

  const eng = role === "eng";
  const lab = "mb-3 text-[11px] uppercase tracking-[0.14em] text-mu";
  return (
    <section id="run" className="relative mx-auto max-w-[1240px] px-3 pt-16 sm:px-6 sm:pt-24">
      <motion.div ref={ref} style={{ scale }} initial={{ opacity: 0, y: 40, filter: "blur(10px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, margin: "-80px" }} transition={{ duration: 1.1, ease }}
        className="overflow-hidden rounded-[4px] border border-ln2 bg-p1 shadow-[0_60px_120px_-60px_rgba(95,190,182,.25)]">
        <div className="flex flex-col gap-3 border-b border-ln bg-p2 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between lg:px-5">
          <div className="flex items-center gap-3 font-medium">
            <span className="flex gap-1.5" aria-hidden><i className="h-2.5 w-2.5 rounded-full bg-ln2" /><i className="h-2.5 w-2.5 rounded-full bg-ln2" /><i className="h-2.5 w-2.5 rounded-full bg-ln2" /></span>
            charge-pump-check <span className="font-mono text-[13px] font-normal text-mu">v3 · P-201A</span>
          </div>
          <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Seg label="Run as" value={role} onChange={setRole} options={[["lead", "Shift lead"], ["eng", "Process engineer"]]} />
            <Seg label="Scenario" value={scn} onChange={setScn} options={[["clean", "Clean export"], ["retry", "Historian timeout"], ["gap", "Export with a gap"]]} />
            <button onClick={go} disabled={!ready || busy} className={`${B} ${FILL} h-10 px-4 text-[14px] font-bold disabled:opacity-50`}>{busy ? "Running…" : run ? "Run again" : "Run pipeline"}</button>
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)_360px]">
          <div className="border-b border-ln p-4 lg:border-b-0 lg:border-r lg:p-5">
            <p className={lab}>Chat</p>
            <p className="mb-1.5 text-[12px] text-mu">Shift lead · 06:02</p>
            <div className="rounded-[4px] bg-p3 px-3.5 py-3 text-[14px] leading-[1.45]">Charge pump looks noisy. Worn bearing, or just a different flow rate?</div>
            <div className="mt-2.5 flex items-center gap-2.5 rounded-[4px] border border-ln2 px-3 py-2.5 text-[12px]">
              <i className="block h-[30px] w-[26px] shrink-0 rounded-[4px] bg-[#1f3b39]" />
              <div><b className="font-mono font-medium">p201a.csv</b><br /><span className="text-mu">04:00 to 06:00 · 121 rows · <a className="text-ac" href="p201a.csv">open</a></span></div>
            </div>
            <AnimatePresence>
              {run?.answer && (
                <motion.div initial={{ opacity: 0, y: 12, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease }}
                  className="mt-4 rounded-[4px] border border-ln2 p-3.5 text-[13px] leading-[1.5] [overflow-wrap:anywhere]">
                  {run.answer === "gap" ? (
                    <p><span className="text-mu">Answer:</span> I couldn't run the pump check. The export is missing 25 minutes (04:20 to 04:44), and the method needs a clean baseline to tell a flow change from a machine change. Can you re-export 04:00 to 06:00?</p>
                  ) : (
                    <>
                      <p className="mb-1.5"><span className="text-mu">Inputs:</span> historian export 04:00 to 06:00, P-201A ({run.rows} rows)</p>
                      <p className="mb-1.5"><span className="text-mu">Method:</span> charge-pump-check v3, published by process engineering</p>
                      <p className="mb-1.5"><span className="text-mu">Computed vs assumed:</span> rate model, residuals, drift test. Assumed: nothing</p>
                      <p><span className="text-mu">Advisory:</span> engineer review before the work order is released</p>
                      <div className="mt-2.5 border-t border-ln pt-2.5 text-[14px]">Status elevated, likely bearing wear, not flow. The flow rise at 04:40 is explained by the rate model. Residuals climb from 05:10, the drift test trips at {res?.trip}, and z reaches {res && f2(res.zmax)} by {res?.zmaxTime}. {run.status === "released" ? "The work order is released." : "A work order is drafted and waiting for an engineer."}</div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="border-b border-ln p-4 lg:border-b-0 lg:border-r lg:p-5">
            <p className={lab}>Run <span className="font-mono normal-case tracking-normal">{run?.id || "not started"}</span></p>
            <ul>
              {(run?.steps || STEPS.map(() => ({ st: "", d: "queued", tm: "" }))).map((s, k) => (
                <li key={k} className="grid grid-cols-[26px_minmax(0,1fr)_auto] items-start gap-2.5 border-b border-ln py-[11px]">
                  <Dot st={s.st} />
                  <div><div className="text-[14px] font-medium">{STEPS[k][1]}</div><div className="mt-[3px] text-[12.5px] leading-[1.45] text-mu [overflow-wrap:anywhere]">{s.d}</div></div>
                  <div className="font-mono text-[12px] text-mu2">{s.tm}</div>
                </li>
              ))}
            </ul>
            {run?.status === "waiting_for_approval" && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex flex-wrap items-center gap-2.5 text-[12.5px] text-mu">
                <button onClick={approve} disabled={!eng} className="rounded-[4px] border border-warn px-3 py-2 font-medium text-warn transition hover:bg-warn/10 disabled:cursor-not-allowed disabled:border-ln2 disabled:text-mu2 disabled:hover:bg-transparent">Approve and release work order</button>
                <span>{eng ? "You hold approve:work_order." : "Shift lead can view, not release. Switch Run as to process engineer."}</span>
              </motion.div>
            )}
          </div>

          <div className="p-4 lg:p-5">
            <p className={lab}>Run record</p>
            <dl className="grid grid-cols-[118px_minmax(0,1fr)] gap-x-2.5 gap-y-[7px] text-[12.5px]">
              <dt className="text-mu">Status</dt><dd>{run ? run.status : "starts when you scroll here"}</dd>
              <dt className="text-mu">Run as</dt><dd>{eng ? "process engineer" : "shift lead"}</dd>
              <dt className="text-mu">Method</dt><dd className="font-mono">charge-pump-check v3</dd>
              <dt className="text-mu">Inputs sha256</dt><dd className="break-all font-mono">{run?.sha ? run.sha.slice(0, 24) + "…" : "…"}</dd>
              <dt className="text-mu">Rows</dt><dd>{run?.rows || "…"}</dd>
              <dt className="text-mu">Result</dt><dd>{run?.result ? `${run.result.status}, trip ${run.result.trip_time}` : "…"}</dd>
              <dt className="text-mu">Cost centre</dt><dd>{eng ? "CC-4410 · Unit 2 rotating equipment" : <span className="italic text-mu2">hidden: not cleared</span>}</dd>
              <dt className="text-mu">Approver</dt><dd>{run?.approval ? `${run.approval.by} · ${run.approval.at.slice(11, 19)}` : <span className="italic text-mu2">none yet</span>}</dd>
            </dl>
            <div ref={logRef} className="mt-3.5 h-[190px] overflow-auto rounded-[4px] border border-ln bg-[#0b0b0e] p-2.5 font-mono text-[11.5px] leading-[1.55] text-[#b6b6c0]">
              {run?.events.map((e, k) => { const { t, ev, ...d } = e; return <div key={k}><span className="text-ac">{ev}</span> {JSON.stringify(d)}</div>; })}
            </div>
            {run && run.status !== "running" && <button onClick={download} className="mt-2.5 text-[13px] text-ac hover:underline">Download run record (JSON)</button>}
          </div>
        </div>

        <div className="border-t border-ln px-3 pb-4 pt-4 sm:px-5">
          <p className={`${lab} px-1`}>What the method saw</p>
          <div className="overflow-x-auto [scrollbar-width:thin]">
            <svg viewBox="0 0 1200 330" className="min-w-[720px] [&_text]:fill-mu [&_text]:font-mono [&_text]:text-[11px]" dangerouslySetInnerHTML={{ __html: res ? chartSvg(res) : "" }} />
          </div>
        </div>
      </motion.div>
      <p className="mt-3 px-1 text-[12.5px] text-mu2">The data is synthetic, generated for this demo (gen.py in the repo). The timeout and the gap are scenarios you can switch on, not real incidents.</p>
    </section>
  );
}

/* ---------- industries marquee (their own images and labels) ---------- */
const IND = [
  { src: "m/energy-plant.jpg", t: "Energy & Utilities" }, { src: "m/life-lab.jpg", t: "Life Sciences" }, { src: "m/fin-tower.jpg", t: "Financial Services" },
  { src: "m/energy-grid.jpg", t: "Energy & Utilities" }, { src: "m/public.jpg", t: "Public Sector" }, { src: "m/life-dna.jpg", t: "Life Sciences" }, { src: "m/energy-wind.jpg", t: "Energy & Utilities" },
];
function Industries() {
  const items = [...IND, ...IND];
  return (
    <section id="industries" className="pt-24 sm:pt-32">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <Reveal as="h2" className="max-w-[16ch] font-serif text-[clamp(36px,9.4vw,44px)] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[clamp(44px,4.8vw,68px)]">Built for high-compliance environments.</Reveal>
        <Reveal delay={0.08} as="p" className="mt-5 max-w-[52ch] text-[17px] leading-[1.55] text-mu sm:text-[18px]">The same run record works wherever a regulator, an auditor or a shift supervisor will ask what happened. Every input hashed, every method versioned, every approval named.</Reveal>
      </div>
      <div className="mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)] sm:mt-14">
        <div className="flex w-max gap-3 pl-3 hover:[animation-play-state:paused] sm:gap-5" style={{ animation: "ticker 56s linear infinite" }}>
          {items.map((s, k) => (
            <figure key={k} className="group relative aspect-[4/3] w-[72vw] shrink-0 overflow-hidden rounded-[4px] border border-white/[.06] bg-p2 transition duration-500 hover:-translate-y-1.5 sm:w-[380px]">
              <img src={s.src} alt={k < IND.length ? s.t : ""} loading="lazy" className="h-full w-full object-cover opacity-85 transition duration-700 group-hover:scale-[1.04] group-hover:opacity-100" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-4 pb-3.5 pt-10 text-[15px] font-medium tracking-[-0.02em] text-white">{s.t}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-3 max-w-[1240px] px-5 text-[12.5px] text-mu2 sm:px-6">Images are Salt's own, from salt.ai.</p>
    </section>
  );
}

/* ---------- contract + method ---------- */
function Contract() {
  const pre = "overflow-auto rounded-[4px] border border-ln bg-[#0b0b0e] p-4 font-mono text-[12.5px] leading-[1.6] text-[#c9c9d2] sm:p-5";
  return (
    <section id="contract" className="mx-auto max-w-[1240px] px-5 pt-24 sm:px-6 sm:pt-32">
      <Reveal as="h2" className="font-serif text-[clamp(36px,9.4vw,44px)] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[clamp(44px,4.8vw,68px)]">The contract the Agent calls.</Reveal>
      <Reveal delay={0.08} as="p" className="mt-5 max-w-[60ch] text-[17px] leading-[1.55] text-mu sm:text-[18px]">The pipeline is a tool with typed inputs, structured outputs and a fixed set of events. The chat, the canvas, a CMMS or a Slack bot all call the same thing and get the same record back.</Reveal>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <Reveal className="transition duration-500 hover:-translate-y-1">
<pre className={pre}><span className="text-[#6d6d78]">// pipeline-as-tool: charge-pump-check@3</span>{`
{
  "inputs": {
    "export":   { "type": "file/csv", "columns": ["time","tag","flow_m3h","vib_mm_s"] },
    "baseline": { "type": "time_range", "default": "04:00-04:59", "min_rows": 20 }
  },
  "outputs": {
    "status":     { "enum": ["normal","elevated"] },
    "trip_time":  { "type": "time", "nullable": true },
    "z_max":      { "type": "number" },
    "work_order": { "type": "draft", "requires": "approve:work_order" }
  },
  "events": ["step.started","step.retry","step.failed",
             "step.done","approval.requested","approval.granted"],
  "retry":  { "on": ["historian.timeout"], "max": 3, "backoff_s": [2,4,8] },
  "audit":  ["inputs_sha256","method_version","run_as","approver"]
}`}</pre>
        </Reveal>
        <Reveal delay={0.08} className="transition duration-500 hover:-translate-y-1">
<pre className={pre}><span className="text-[#6d6d78]"># method.py: the same math the page runs, pure Python</span>{`
def run(rows, baseline_until=`}<span className="text-ac">'04:59'</span>{`, k=0.5, h=5.0):
    base = [r for r in rows if r[`}<span className="text-ac">'time'</span>{`] <= baseline_until]
    if len(base) < 20:
        raise ValueError(f`}<span className="text-ac">{"'baseline window has {len(base)} rows, needs 20+'"}</span>{`)
`}<span className="text-[#6d6d78]">{`    # 1. vibration ~ a + b*flow on the baseline (OLS)
    # 2. residual z against the baseline spread
    # 3. one-sided CUSUM on z: S = max(0, S + z - k), trip when S > h`}</span>{`
    ...

$ python method.py p201a.csv
{ "trip_time": "05:22", "z_max": 17.51, "status": "elevated" }
`}<span className="text-[#6d6d78]"># the run at the top of this page prints the same numbers</span></pre>
        </Reveal>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href={REPO} className={btnLine}>Open the repo</a>
        <a href="method.py" className={`${btn} text-mu hover:text-white`}>method.py</a>
        <a href="gen.py" className={`${btn} text-mu hover:text-white`}>gen.py</a>
      </div>
    </section>
  );
}

const POINTS = [
  ["Failures a shift lead can act on", "A gap in the export doesn't throw a stack trace. It says which minutes are missing, why the method needs them, and the next step: re-export or narrow the window."],
  ["Run-as-user, visible", "The shift lead sees the advisory and the draft work order but can't release it, and the cost centre stays hidden. Switch to process engineer and the approval lands in the audit log."],
  ["One method, two runtimes", "method.py and method.js share the math and agree to the second decimal. I built this with Claude Code and checked every number against the Python run myself."],
];
function Points() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pt-24 sm:px-6 sm:pt-32">
      <Reveal as="h2" className="font-serif text-[clamp(36px,9.4vw,44px)] font-bold leading-[1.02] tracking-[-0.045em] text-white sm:text-[clamp(44px,4.8vw,68px)]">What I paid attention to.</Reveal>
      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] border-t border-ln md:grid-cols-3">
        {POINTS.map(([h, p], k) => (
          <Reveal key={h} delay={k * 0.08} className={`border-ln py-6 md:py-8 ${k < 2 ? "border-b md:border-b-0 md:border-r md:pr-8" : ""} ${k > 0 ? "md:pl-8" : ""}`}>
            <h3 className="text-[19px] font-medium tracking-[-0.02em] text-white">{h}</h3>
            <p className="mt-2.5 text-[15px] leading-[1.55] text-mu">{p}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Me() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-10 pt-20 sm:px-6 sm:pt-28">
      <Reveal className="flex flex-col gap-6 rounded-[4px] border border-ln2 bg-p2 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <p className="max-w-[70ch] text-[17px] leading-[1.55]">I'm Dhruv, a fullstack engineer (TypeScript, React, Node/NestJS, Python) who builds with Claude Code and MCP every day. For Soul Yatri I built a NestJS backend with 157 Prisma models, WhatsApp Business API and an MCP server, all with coding agents. Remote, and I can join immediately.</p>
        <a href="https://dhruvpaleja.vercel.app" className={`${btnFill} shrink-0`}>See my work</a>
      </Reveal>
    </section>
  );
}

function ConceptStrip() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-7 items-center justify-center gap-1.5 border-b border-white/10 bg-[#0b0b0c] px-3 text-center text-[12px] leading-none text-white/80" style={{ fontFamily: "system-ui, sans-serif" }}>
      <span>Concept by <a href="https://dhruvpaleja.vercel.app" className="text-white underline underline-offset-2">Dhruv Paleja</a> &middot; not Salt&rsquo;s official site</span>
    </div>
  );
}

export default function App() {
  useSmoothScroll();
  return (
    <>
      <ConceptStrip />
      <Nav />
      <main>
        <Hero />
        <Inspector />
        <Industries />
        <Contract />
        <Points />
        <Me />
      </main>
      <footer className="mx-auto max-w-[1240px] px-5 pb-12 pt-4 text-[12.5px] leading-[1.6] text-mu sm:px-6">
        Unsolicited concept by <a className="text-tx underline underline-offset-2" href="https://dhruvpaleja.vercel.app">Dhruv Paleja</a>, not affiliated with Salt AI. The charge pump scenario follows the example on salt.ai; all data here is synthetic and the method is my own simple version, not Salt's. Logo, fonts, crystal video and industry images belong to Salt. Code: <a className="text-tx underline underline-offset-2" href={REPO}>github.com/dhruvpaleja/salt-by-dhruv</a>.
      </footer>
    </>
  );
}
