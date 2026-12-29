// HospiBot : hôpital 24 × 24 m (8 services aux coordonnées du projet), planification A*
// sur grille d'occupation, suivi de chemin et LiDAR 360° qui révèle la carte (effet SLAM).
import { useRef, useState } from "react";
import { DEST, N, RES, astar, buildGrid, inflate, toCell } from "../../lib/hospital";
import { useCanvasLoop } from "../ui/primitives";

export function HospiDemo() {
  const st = useRef<{
    occ: Uint8Array;
    cost: Uint8Array;
    seen: Float32Array;
    x: number;
    y: number;
    th: number;
    di: number;
    path: [number, number][];
    wp: number;
    wait: number;
  } | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [target, setTarget] = useState(DEST[0].name);

  const plan = (s: NonNullable<typeof st.current>) => {
    const d = DEST[s.di];
    s.path = astar(s.cost, [toCell(s.x), toCell(s.y)], [toCell(d.x), toCell(d.y)]);
    s.wp = 0;
    setTarget(d.name);
    setLog((l) => [`POST /goto_location {"location":"${d.id}","mode":"nav2"}`, ...l].slice(0, 4));
  };

  const ref = useCanvasLoop((ctx, w, h, _t, dt) => {
    if (!st.current) {
      const occ = buildGrid();
      const s = { occ, cost: inflate(occ, 2), seen: new Float32Array(N * N), x: 0, y: -2.5, th: -Math.PI / 2, di: 0, path: [] as [number, number][], wp: 0, wait: 0.6 };
      st.current = s;
      plan(s);
    }
    const s = st.current;
    const S = Math.min(w, h) / 24.6;
    const ox = (w - 24 * S) / 2,
      oy = (h - 24 * S) / 2;
    const X = (x: number) => ox + (x + 12) * S;
    const Y = (y: number) => oy + (12 - y) * S;

    // dynamique
    if (s.wait > 0) {
      s.wait -= dt;
      if (s.wait <= 0 && s.wp >= s.path.length) {
        s.di = (s.di + 1) % DEST.length;
        plan(s);
      }
    } else if (s.wp < s.path.length) {
      const [tx, ty] = s.path[s.wp];
      const dx = tx - s.x,
        dy = ty - s.y;
      const dist = Math.hypot(dx, dy);
      const des = Math.atan2(dy, dx);
      let e = des - s.th;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      s.th += Math.max(-1, Math.min(1, e)) * 6 * dt;
      const v = 3.2 * Math.max(0, Math.cos(e));
      s.x += v * dt * Math.cos(s.th);
      s.y += v * dt * Math.sin(s.th);
      if (dist < 0.45) s.wp++;
      if (s.wp >= s.path.length) s.wait = 1.1;
    }

    // LiDAR
    const rays: [number, number][] = [];
    for (let k = 0; k < 120; k++) {
      const a = s.th + (k / 120) * Math.PI * 2;
      let r = 0,
        hx = s.x,
        hy = s.y;
      for (; r < 7; r += RES / 2) {
        hx = s.x + r * Math.cos(a);
        hy = s.y + r * Math.sin(a);
        const i = toCell(hx),
          j = toCell(hy);
        if (i < 0 || j < 0 || i >= N || j >= N) break;
        s.seen[j * N + i] = Math.min(1, s.seen[j * N + i] + 0.08);
        if (s.occ[j * N + i]) break;
      }
      rays.push([hx, hy]);
    }

    ctx.clearRect(0, 0, w, h);
    // sol découvert
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const v = s.seen[j * N + i];
        const x = X(i * RES - 12),
          y = Y((j + 1) * RES - 12);
        if (s.occ[j * N + i]) {
          ctx.fillStyle = v > 0 ? `rgba(226,232,240,${0.35 + 0.65 * v})` : "rgba(148,163,184,0.12)";
          ctx.fillRect(x, y, S * RES + 0.5, S * RES + 0.5);
        } else if (v > 0) {
          ctx.fillStyle = `rgba(52,211,153,${0.05 * v})`;
          ctx.fillRect(x, y, S * RES + 0.5, S * RES + 0.5);
        }
      }
    // rayons
    ctx.strokeStyle = "rgba(244,63,94,0.18)";
    ctx.lineWidth = 1;
    for (const [hx, hy] of rays) {
      ctx.beginPath();
      ctx.moveTo(X(s.x), Y(s.y));
      ctx.lineTo(X(hx), Y(hy));
      ctx.stroke();
    }
    ctx.fillStyle = "#fb7185";
    for (const [hx, hy] of rays) ctx.fillRect(X(hx) - 1, Y(hy) - 1, 2, 2);

    // chemin
    if (s.path.length) {
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(s.x), Y(s.y));
      for (let k = s.wp; k < s.path.length; k++) ctx.lineTo(X(s.path[k][0]), Y(s.path[k][1]));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // destinations
    ctx.font = "600 9px JetBrains Mono Variable, monospace";
    DEST.forEach((d, k) => {
      const active = k === s.di;
      ctx.fillStyle = active ? "#34d399" : "rgba(148,163,184,0.6)";
      ctx.beginPath();
      ctx.arc(X(d.x), Y(d.y), active ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (active) {
        ctx.strokeStyle = "rgba(52,211,153,0.5)";
        ctx.beginPath();
        ctx.arc(X(d.x), Y(d.y), 12 + 4 * Math.sin(performance.now() / 200), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = active ? "#fff" : "rgba(148,163,184,0.75)";
      ctx.textAlign = "center";
      ctx.fillText(d.name, X(d.x), Y(d.y) + 18);
    });
    ctx.textAlign = "left";
    // robot
    ctx.save();
    ctx.translate(X(s.x), Y(s.y));
    ctx.rotate(-s.th);
    ctx.fillStyle = "#0a0d16";
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 0.45 * S, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0.45 * S, 0);
    ctx.stroke();
    ctx.restore();
  });

  return (
    <div className="relative">
      <canvas ref={ref} className="block aspect-square w-full" aria-label="Simulation de navigation HospiBot" />
      <div className="absolute top-3 left-3 rounded-lg border border-white/10 bg-ink-950/80 px-3 py-1.5 font-mono text-[11px] text-white backdrop-blur">
        Nav2 → <span className="text-emerald">{target}</span>
      </div>
      <div className="absolute inset-x-3 bottom-3 space-y-0.5 rounded-lg bg-ink-950/80 px-3 py-2 font-mono text-[9.5px] text-slate-400 backdrop-blur">
        {log.map((l, i) => (
          <div key={i} className={`truncate ${i === 0 ? "text-emerald" : "opacity-60"}`}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
