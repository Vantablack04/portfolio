import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { infer, LABELS, MF_AFTER, MF_BEFORE, mu, UNIVERSE, type MF } from "../../lib/fuzzy";

const SET_COLORS = ["#22d3ee", "#38bdf8", "#a78bfa", "#c084fc", "#f472b6", "#fbbf24"];

function MFPlot({ mfs, range, value, labels, unit, fire }: { mfs: MF[]; range: readonly [number, number]; value?: number; labels: string[]; unit: string; fire?: number[] }) {
  const W = 320,
    H = 96,
    P = 6;
  const X = (x: number) => P + ((x - range[0]) / (range[1] - range[0])) * (W - 2 * P);
  const Y = (y: number) => H - 18 - y * (H - 30);
  const paths = mfs.map((m) => {
    const pts: string[] = [];
    for (let i = 0; i <= 160; i++) {
      const x = range[0] + (i / 160) * (range[1] - range[0]);
      pts.push(`${X(x).toFixed(1)},${Y(mu(m, x)).toFixed(1)}`);
    }
    return `M${X(range[0]).toFixed(1)},${Y(0).toFixed(1)}L` + pts.join("L") + `L${X(range[1]).toFixed(1)},${Y(0).toFixed(1)}Z`;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Fonctions d'appartenance (${unit})`}>
      <line x1={P} x2={W - P} y1={Y(0)} y2={Y(0)} stroke="rgba(255,255,255,0.12)" />
      {paths.map((d, i) => (
        <g key={i}>
          <motion.path
            d={d}
            fill={SET_COLORS[i]}
            fillOpacity={fire ? 0.06 + 0.3 * fire[i] : 0.06}
            stroke={SET_COLORS[i]}
            strokeWidth={fire && fire[i] > 0 ? 2 : 1.2}
            strokeOpacity={fire && fire[i] > 0 ? 1 : 0.55}
            animate={{ d }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
        </g>
      ))}
      {value !== undefined && (
        <g>
          <line x1={X(value)} x2={X(value)} y1={6} y2={Y(0)} stroke="#fff" strokeWidth={1.5} strokeDasharray="3 3" />
          <circle cx={X(value)} cy={6} r={3} fill="#fff" />
        </g>
      )}
      <text x={P} y={H - 4} fill="#64748b" fontSize={7} fontFamily="JetBrains Mono Variable">
        {range[0]} {unit}
      </text>
      <text x={W - P} y={H - 4} fill="#64748b" fontSize={7} fontFamily="JetBrains Mono Variable" textAnchor="end">
        {range[1]} {unit}
      </text>
      <title>{labels.join(" · ")}</title>
    </svg>
  );
}

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        <span className="font-mono text-sm text-white tabular-nums">
          {value.toFixed(step < 1 ? 1 : 0)} {unit}
        </span>
      </div>
      <input
        type="range"
        className="slider w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ["--p" as string]: `${((value - min) / (max - min)) * 100}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

export function FuzzyPlayground() {
  const [dist, setDist] = useState(2.6);
  const [ang, setAng] = useState(16);
  const [opt, setOpt] = useState(true);
  const mfs = opt ? MF_AFTER : MF_BEFORE;
  const out = useMemo(() => infer(mfs, dist, ang), [mfs, dist, ang]);
  const other = useMemo(() => infer(opt ? MF_BEFORE : MF_AFTER, dist, ang), [opt, dist, ang]);
  const visible = Math.abs(ang) <= 33;

  return (
    <div className="grid gap-0 lg:grid-cols-[1.25fr_1fr]">
      <div className="space-y-5 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase">Entrées · perception</div>
          <div className="flex rounded-lg bg-white/5 p-0.5 text-xs">
            {[
              { v: false, l: "Réglage manuel" },
              { v: true, l: "Optimisé PSO" },
            ].map((o) => (
              <button
                key={o.l}
                onClick={() => setOpt(o.v)}
                className={`relative rounded-md px-3 py-1.5 transition ${opt === o.v ? "text-ink-950" : "text-slate-300"}`}
              >
                {opt === o.v && <motion.span layoutId="mf-toggle" className="absolute inset-0 rounded-md bg-cyan" transition={{ type: "spring", stiffness: 400, damping: 30 }} />}
                <span className="relative">{o.l}</span>
              </button>
            ))}
          </div>
        </div>
        <Slider label="Distance de la personne" value={dist} min={0} max={10} step={0.1} unit="m" onChange={setDist} />
        <MFPlot mfs={mfs.distance} range={UNIVERSE.distance} value={dist} labels={LABELS.distance} unit="m" fire={out.fireD} />
        <Slider label="Azimut (négatif = gauche)" value={ang} min={-90} max={90} step={1} unit="°" onChange={setAng} />
        <MFPlot mfs={mfs.angle} range={UNIVERSE.angle} value={ang} labels={LABELS.angle} unit="°" fire={out.fireA} />
        {!visible && <div className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-300">Hors du champ de la caméra (±33°) : sur le robot réel, la cible serait perdue.</div>}
      </div>

      <div className="flex flex-col gap-5 border-t border-white/5 p-5 lg:border-t-0 lg:border-l">
        <div>
          <div className="mb-3 font-mono text-[10px] tracking-widest text-slate-500 uppercase">Base de 25 règles · activation</div>
          <div className="grid grid-cols-[auto_repeat(5,1fr)] gap-1 text-[9px]">
            <span />
            {LABELS.angle.map((l) => (
              <span key={l} className="truncate text-center text-slate-500">
                {l}
              </span>
            ))}
            {out.strength.map((row, i) => (
              <div key={i} className="contents">
                <span className="self-center pr-1 text-right whitespace-nowrap text-slate-500">{LABELS.distance[i]}</span>
                {row.map((s, j) => (
                  <motion.div
                    key={j}
                    className="aspect-[1.6] rounded"
                    animate={{ backgroundColor: `rgba(34,211,238,${0.05 + s * 0.9})`, scale: s > 0 ? 1 : 0.92 }}
                    transition={{ duration: 0.25 }}
                    title={`${LABELS.distance[i]} × ${LABELS.angle[j]} : ${s.toFixed(2)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { l: "Vitesse", v: out.v, o: other.v, unit: "m/s", max: 2, dec: 2 },
            { l: "Rotation", v: out.w, o: other.w, unit: "°/s", max: 45, dec: 1 },
          ].map((g) => (
            <div key={g.l} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
              <div className="text-[11px] text-slate-400">{g.l}</div>
              <div className="mt-1 font-display text-2xl font-semibold text-white tabular-nums">
                {g.v.toFixed(g.dec)}
                <span className="ml-1 text-xs font-normal text-slate-500">{g.unit}</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-cyan to-violet"
                  animate={{ width: `${(Math.abs(g.v) / g.max) * 100}%` }}
                  transition={{ type: "spring", stiffness: 140, damping: 20 }}
                />
              </div>
              <div className="mt-1.5 font-mono text-[10px] text-slate-500">
                {opt ? "manuel" : "PSO"} : {g.o.toFixed(g.dec)} {g.unit}
              </div>
            </div>
          ))}
        </div>

        <div className="relative grid h-28 place-items-center overflow-hidden rounded-xl border border-white/5 bg-white/[0.02]">
          <svg viewBox="-60 -50 120 70" className="h-full">
            <path d="M0 0 L-35 -54 A64 64 0 0 1 35 -54 Z" fill="rgba(34,211,238,0.08)" />
            <motion.g animate={{ rotate: out.w * 1.2 }} style={{ originX: "0px", originY: "0px" }}>
              <line x1="0" y1="0" x2="0" y2={-10 - out.v * 18} stroke="#22d3ee" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="0" cy={-10 - out.v * 18} r="2.5" fill="#22d3ee" />
            </motion.g>
            <rect x="-9" y="-7" width="18" height="14" rx="4" fill="#0a0d16" stroke="#fff" strokeWidth="1.5" />
            <circle
              cx={Math.sin((ang * Math.PI) / 180) * Math.min(dist, 4) * 11}
              cy={-Math.cos((ang * Math.PI) / 180) * Math.min(dist, 4) * 11}
              r="4"
              fill={visible ? "#fbbf24" : "#f43f5e"}
            />
          </svg>
          <span className="absolute bottom-1.5 left-2 font-mono text-[9px] text-slate-500">vue de dessus · flèche = commande</span>
        </div>
      </div>
    </div>
  );
}
