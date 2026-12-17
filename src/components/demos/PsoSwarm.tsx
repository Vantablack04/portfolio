// Visualisation pédagogique du PSO global-best (24 particules, 40 itérations,
// inertie 0,9 → 0,4, c1 = 1,6, c2 = 1,8 : les réglages du stage) sur un paysage 2D multimodal.
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCanvasLoop } from "../ui/primitives";

const NP = 24,
  ITERS = 40;

// paysage de coût multimodal (type Rastrigin, minimum global nul en (0,68 ; 0,36))
const GX = 0.68,
  GY = 0.36;
const f = (x: number, y: number) => {
  const X = (x - GX) * 7,
    Y = (y - GY) * 7;
  return 0.55 * (X * X + Y * Y) + 2.2 * (2 - Math.cos(2 * Math.PI * X * 0.5) - Math.cos(2 * Math.PI * Y * 0.5));
};
const F_MAX = 30;

function init(seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const P = Array.from({ length: NP }, () => {
    const x = r(),
      y = r();
    return { x, y, vx: (r() - 0.5) * 0.1, vy: (r() - 0.5) * 0.1, bx: x, by: y, bf: f(x, y), trail: [] as [number, number][] };
  });
  let g = P[0];
  for (const p of P) if (p.bf < g.bf) g = p;
  return { P, gx: g.bx, gy: g.by, gf: g.bf, it: 0, hist: [g.bf], rand: r };
}

export function PsoSwarm() {
  const [seed, setSeed] = useState(7);
  const st = useRef(init(seed));
  const bg = useRef<HTMLCanvasElement | null>(null);
  const acc = useRef(0);
  const [iter, setIter] = useState(0);
  const [best, setBest] = useState(st.current.gf);

  useEffect(() => {
    st.current = init(seed);
    acc.current = 0;
    setIter(0);
  }, [seed]);

  const ref = useCanvasLoop(
    (ctx, w, h, _t, dt) => {
      // fond : carte de chaleur du coût (calculée une fois par taille)
      if (!bg.current || bg.current.width !== Math.round(w) || bg.current.height !== Math.round(h)) {
        const c = document.createElement("canvas");
        c.width = Math.round(w);
        c.height = Math.round(h);
        const cx = c.getContext("2d")!;
        const img = cx.createImageData(c.width, c.height);
        // palette : bas coût = clair (cyan → blanc), haut coût = bleu nuit, avec isolignes
        const stops = [
          [8, 10, 22],
          [30, 27, 75],
          [88, 52, 160],
          [34, 160, 210],
          [190, 245, 255],
        ];
        for (let j = 0; j < c.height; j++)
          for (let i = 0; i < c.width; i++) {
            const v = Math.min(Math.sqrt(f(i / c.width, j / c.height) / F_MAX), 1);
            const t = Math.pow(1 - v, 1.6) * (stops.length - 1);
            const a = Math.min(Math.floor(t), stops.length - 2),
              u = t - a;
            const iso = Math.abs(((v * 14) % 1) - 0.5) > 0.46 ? 1.25 : 1;
            const k = (j * c.width + i) * 4;
            for (let ch = 0; ch < 3; ch++) img.data[k + ch] = Math.min(255, (stops[a][ch] * (1 - u) + stops[a + 1][ch] * u) * iso);
            img.data[k + 3] = 255;
          }
        cx.putImageData(img, 0, 0);
        // isolignes
        bg.current = c;
      }
      ctx.drawImage(bg.current, 0, 0, w, h);

      const s = st.current;
      acc.current += dt;
      const STEP = 0.28;
      if (acc.current > STEP) {
        acc.current = 0;
        if (s.it < ITERS) {
          const wI = 0.9 - (0.5 * s.it) / ITERS;
          for (const p of s.P) {
            p.vx = wI * p.vx + 1.6 * s.rand() * (p.bx - p.x) + 1.8 * s.rand() * (s.gx - p.x);
            p.vy = wI * p.vy + 1.6 * s.rand() * (p.by - p.y) + 1.8 * s.rand() * (s.gy - p.y);
            p.vx = Math.max(-0.12, Math.min(0.12, p.vx));
            p.vy = Math.max(-0.12, Math.min(0.12, p.vy));
            p.trail.push([p.x, p.y]);
            if (p.trail.length > 5) p.trail.shift();
            p.x = Math.min(1, Math.max(0, p.x + p.vx));
            p.y = Math.min(1, Math.max(0, p.y + p.vy));
            const v = f(p.x, p.y);
            if (v < p.bf) {
              p.bf = v;
              p.bx = p.x;
              p.by = p.y;
            }
            if (v < s.gf) {
              s.gf = v;
              s.gx = p.x;
              s.gy = p.y;
            }
          }
          s.it++;
          s.hist.push(s.gf);
          setIter(s.it);
          setBest(s.gf);
        } else if (s.it < ITERS + 12) {
          s.it++;
        } else {
          setSeed((v) => v + 1);
        }
      }
      const lerp = Math.min(acc.current / STEP, 1);

      // particules
      for (const p of s.P) {
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        p.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
        ctx.lineTo(p.x * w, p.y * h);
        ctx.stroke();
        const px = p.x * w,
          py = p.y * h;
        ctx.fillStyle = "rgba(251,191,36,0.25)";
        ctx.beginPath();
        ctx.arc(px, py, 7 + 2 * Math.sin(lerp * Math.PI), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        // vecteur vitesse
        ctx.strokeStyle = "rgba(253,230,138,0.6)";
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + p.vx * w * 0.6, py + p.vy * h * 0.6);
        ctx.stroke();
      }
      // meilleur global
      const gx = s.gx * w,
        gy = s.gy * h;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(gx, gy, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx - 18, gy);
      ctx.lineTo(gx - 6, gy);
      ctx.moveTo(gx + 6, gy);
      ctx.lineTo(gx + 18, gy);
      ctx.moveTo(gx, gy - 18);
      ctx.lineTo(gx, gy - 6);
      ctx.moveTo(gx, gy + 6);
      ctx.lineTo(gx, gy + 18);
      ctx.stroke();
      ctx.font = "600 10px JetBrains Mono Variable, monospace";
      ctx.fillStyle = "#fff";
      ctx.fillText("meilleur global", gx + 16, gy - 14);

      // courbe de convergence
      const cw = Math.min(180, w * 0.38),
        ch = 70,
        cx0 = w - cw - 12,
        cy0 = h - ch - 12;
      ctx.fillStyle = "rgba(5,6,10,0.78)";
      ctx.beginPath();
      ctx.roundRect(cx0, cy0, cw, ch, 8);
      ctx.fill();
      const h0 = s.hist[0];
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      s.hist.forEach((v, i) => {
        const x = cx0 + 8 + (i / ITERS) * (cw - 16);
        const y = cy0 + 20 + ((h0 - v) / Math.max(h0, 1e-6)) * (ch - 30);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
      ctx.fillStyle = "#94a3b8";
      ctx.font = "9px JetBrains Mono Variable, monospace";
      ctx.fillText("coût du meilleur global", cx0 + 8, cy0 + 13);
    },
    [seed],
  );

  return (
    <div className="relative">
      <canvas ref={ref} className="block aspect-[4/3] w-full sm:aspect-[16/10]" aria-label="Animation de l'optimisation par essaim particulaire" />
      <div className="absolute top-3 left-3 flex items-center gap-2">
        <div className="rounded-lg border border-white/10 bg-ink-950/80 px-3 py-1.5 font-mono text-[11px] text-white backdrop-blur">
          itération <span className="text-amber tabular-nums">{String(Math.min(iter, ITERS)).padStart(2, "0")}</span>/{ITERS} · coût{" "}
          <span className="text-cyan tabular-nums">{best.toFixed(3)}</span>
        </div>
        <button
          onClick={() => setSeed((v) => v + 1)}
          className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-ink-950/80 text-white backdrop-blur hover:border-cyan"
          aria-label="Relancer l'essaim"
        >
          <RotateCcw size={14} />
        </button>
      </div>
      <div className="absolute bottom-3 left-3 max-w-[55%] rounded-md bg-ink-950/70 px-2 py-1 font-mono text-[10px] leading-relaxed text-slate-400 backdrop-blur">
        24 particules · w 0,9 → 0,4 · c₁ 1,6 · c₂ 1,8 (paysage 2D illustratif ; le stage optimise 15 dimensions)
      </div>
    </div>
  );
}
