import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildLUT, MF_AFTER, MF_BEFORE } from "../../lib/fuzzy";
import { DT, SCENARIOS, simulate, type SimTrace } from "../../lib/sim";
import { useCanvasLoop } from "../ui/primitives";

type Pair = { before: SimTrace; after: SimTrace };

let LUTS: { b: ReturnType<typeof buildLUT>; a: ReturnType<typeof buildLUT> } | null = null;

const COL_BEFORE = "#94a3b8";
const COL_AFTER = "#22d3ee";
const COL_PERSON = "#fbbf24";

export function FollowSim() {
  const [scIdx, setScIdx] = useState(0);
  const [traces, setTraces] = useState<Pair[] | null>(null);
  const [playing, setPlaying] = useState(true);
  const k = useRef(0);
  const [hud, setHud] = useState({ k: 0 });

  // calcul (une fois) des deux contrôleurs sur tous les scénarios
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (!LUTS) LUTS = { b: buildLUT(MF_BEFORE), a: buildLUT(MF_AFTER) };
      setTraces(SCENARIOS.map((sc) => ({ before: simulate(LUTS!.b, sc), after: simulate(LUTS!.a, sc) })));
    }, 50);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    k.current = 0;
  }, [scIdx]);

  const pair = traces?.[scIdx];
  const bounds = useMemo(() => {
    if (!pair) return null;
    const pts = [...pair.before.person, ...pair.before.robot.map((r) => [r[0], r[1]]), ...pair.after.robot.map((r) => [r[0], r[1]])];
    const xs = pts.map((p) => p[0]),
      ys = pts.map((p) => p[1]);
    return { x0: Math.min(...xs) - 1.2, x1: Math.max(...xs) + 1.2, y0: Math.min(...ys) - 1.2, y1: Math.max(...ys) + 1.2 };
  }, [pair]);

  const acc = useRef(0);
  const canvas = useCanvasLoop(
    (ctx, w, h, _t, dt) => {
      ctx.clearRect(0, 0, w, h);
      if (w < 80 || h < 80) return;
      if (!pair || !bounds) {
        ctx.fillStyle = "#64748b";
        ctx.font = "12px JetBrains Mono Variable, monospace";
        ctx.fillText("Calcul des trajectoires…", 20, 30);
        return;
      }
      const n = pair.after.person.length;
      if (playing) {
        acc.current += dt * 1.6; // lecture accélérée ×1.6
        while (acc.current >= DT) {
          acc.current -= DT;
          k.current++;
          if (k.current >= n + 15) k.current = 0;
        }
      }
      const kk = Math.min(k.current, n - 1);

      const sx = (w - 32) / (bounds.x1 - bounds.x0);
      const sy = (h - 32) / (bounds.y1 - bounds.y0);
      const s = Math.min(sx, sy);
      const ox = (w - (bounds.x1 - bounds.x0) * s) / 2;
      const oy = (h - (bounds.y1 - bounds.y0) * s) / 2;
      const X = (x: number) => ox + (x - bounds.x0) * s;
      const Y = (y: number) => h - (oy + (y - bounds.y0) * s);

      // grille 1 m
      ctx.strokeStyle = "rgba(148,163,184,0.07)";
      ctx.lineWidth = 1;
      for (let gx = Math.ceil(bounds.x0); gx <= bounds.x1; gx++) {
        ctx.beginPath();
        ctx.moveTo(X(gx), 0);
        ctx.lineTo(X(gx), h);
        ctx.stroke();
      }
      for (let gy = Math.ceil(bounds.y0); gy <= bounds.y1; gy++) {
        ctx.beginPath();
        ctx.moveTo(0, Y(gy));
        ctx.lineTo(w, Y(gy));
        ctx.stroke();
      }

      // trajectoire complète de la personne (pointillés)
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = "rgba(251,191,36,0.25)";
      ctx.beginPath();
      pair.after.person.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
      ctx.stroke();
      ctx.setLineDash([]);

      const drawRobot = (tr: SimTrace, color: string, label: string) => {
        // trace
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= kk; i++) {
          const [x, y] = tr.robot[i];
          i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y));
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
        const [x, y, psi] = tr.robot[kk];
        const lost = tr.lost[kk];
        const r = (psi * Math.PI) / 180;
        // cône de vision ±33°
        const R = 3.2 * s;
        const grad = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), R);
        const base = lost ? "244,63,94" : color === COL_AFTER ? "34,211,238" : "148,163,184";
        grad.addColorStop(0, `rgba(${base},0.28)`);
        grad.addColorStop(1, `rgba(${base},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(X(x), Y(y));
        ctx.arc(X(x), Y(y), R, -r - (33 * Math.PI) / 180, -r + (33 * Math.PI) / 180);
        ctx.closePath();
        ctx.fill();
        // corps
        ctx.save();
        ctx.translate(X(x), Y(y));
        ctx.rotate(-r);
        ctx.fillStyle = "#0a0d16";
        ctx.strokeStyle = lost ? "#f43f5e" : color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-9, -7, 18, 14, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = lost ? "#f43f5e" : color;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(3, -4);
        ctx.lineTo(3, 4);
        ctx.fill();
        ctx.restore();
        ctx.font = "600 10px JetBrains Mono Variable, monospace";
        ctx.fillStyle = lost ? "#f43f5e" : color;
        ctx.fillText(lost ? `${label} · CIBLE PERDUE` : label, X(x) + 12, Y(y) - 10);
      };

      drawRobot(pair.before, COL_BEFORE, "avant");
      drawRobot(pair.after, COL_AFTER, "après PSO");

      // personne
      const [px, py] = pair.after.person[kk];
      ctx.fillStyle = "rgba(251,191,36,0.18)";
      ctx.beginPath();
      ctx.arc(X(px), Y(py), 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COL_PERSON;
      ctx.beginPath();
      ctx.arc(X(px), Y(py), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "600 10px JetBrains Mono Variable, monospace";
      ctx.fillText("personne", X(px) + 12, Y(py) + 4);

      if (kk % 3 === 0 && hud.k !== kk) setHud({ k: kk });
    },
    [pair, bounds, playing],
  );

  const sc = SCENARIOS[scIdx];
  const kk = pair ? Math.min(hud.k, pair.after.person.length - 1) : 0;
  const stat = (tr: SimTrace | undefined) => {
    if (!tr) return { d: "–", lost: "–", cost: "–" };
    const lostSoFar = tr.lost.slice(0, kk + 1).filter(Boolean).length / (kk + 1);
    return {
      d: tr.d[kk].toFixed(2) + " m",
      lost: Math.round(lostSoFar * 100) + " %",
      cost: tr.cost.toLocaleString("fr-FR", { maximumFractionDigits: 2 }),
    };
  };
  const sb = stat(pair?.before),
    sa = stat(pair?.after);

  return (
    <div className="grid lg:grid-cols-[1fr_260px]">
      <div className="relative">
        <canvas ref={canvas} className="block aspect-[4/3] w-full sm:aspect-[16/10]" aria-label={`Simulation du scénario ${sc.name}`} />
        <div className="absolute top-3 left-3 flex gap-1.5">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-ink-950/80 text-white backdrop-blur hover:border-cyan"
            aria-label={playing ? "Pause" : "Lecture"}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            onClick={() => (k.current = 0)}
            className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-ink-950/80 text-white backdrop-blur hover:border-cyan"
            aria-label="Recommencer"
          >
            <RotateCcw size={14} />
          </button>
        </div>
        <div className="absolute right-3 bottom-3 rounded-md bg-ink-950/70 px-2 py-1 font-mono text-[10px] text-slate-400 backdrop-blur">
          t = {(kk * DT).toFixed(1)} s · FOV ±33° · latence 0,3 s
        </div>
      </div>

      <div className="flex flex-col gap-4 border-t border-white/5 p-4 lg:border-t-0 lg:border-l">
        <div>
          <div className="mb-2 font-mono text-[10px] tracking-widest text-slate-500 uppercase">Scénario</div>
          <div className="flex flex-wrap gap-1.5">
            {SCENARIOS.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setScIdx(i)}
                className={`rounded-lg px-2.5 py-1.5 text-xs transition ${i === scIdx ? "bg-cyan text-ink-950" : "bg-white/5 text-slate-300 hover:bg-white/10"}`}
              >
                {s.name}
                {s.validation && <span className="ml-1 opacity-60">(val.)</span>}
              </button>
            ))}
          </div>
        </div>
        {[
          { label: "Contrôleur d'origine", color: COL_BEFORE, s: sb },
          { label: "Optimisé par PSO", color: COL_AFTER, s: sa },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-white">
              <span className="h-2 w-2 rounded-full" style={{ background: c.color }} />
              {c.label}
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div>
                <dt className="text-slate-500">distance</dt>
                <dd className="text-slate-200 tabular-nums">{c.s.d}</dd>
              </div>
              <div>
                <dt className="text-slate-500">perte</dt>
                <dd className="text-slate-200 tabular-nums">{c.s.lost}</dd>
              </div>
              <div>
                <dt className="text-slate-500">coût</dt>
                <dd className="text-slate-200 tabular-nums">{c.s.cost}</dd>
              </div>
            </dl>
          </div>
        ))}
        <p className="mt-auto text-[11px] leading-relaxed text-slate-500">
          Portage TypeScript de la simulation du stage (même modèle, mêmes règles, mêmes paramètres optimisés), calculé en direct
          dans votre navigateur.
        </p>
      </div>
    </div>
  );
}
