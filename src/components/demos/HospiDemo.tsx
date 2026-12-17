// HospiBot : hôpital 24 × 24 m (8 services aux coordonnées du projet), planification A*
// sur grille d'occupation, suivi de chemin et LiDAR 360° qui révèle la carte (effet SLAM).
import { useRef, useState } from "react";
import { useCanvasLoop } from "../ui/primitives";

const RES = 0.25; // m / cellule
const N = Math.round(24 / RES); // 96
const toCell = (v: number) => Math.floor((v + 12) / RES);

const DEST = [
  { id: "reception", name: "Réception", x: 0, y: -8 },
  { id: "pharmacy", name: "Pharmacie", x: 8, y: -8 },
  { id: "consult2", name: "Consultation 2", x: 8, y: 0 },
  { id: "entrance", name: "Entrée", x: 8, y: 8 },
  { id: "consult3", name: "Consultation 3", x: 0, y: 8 },
  { id: "lab", name: "Laboratoire", x: -8, y: 8 },
  { id: "consult1", name: "Consultation 1", x: -8, y: 0 },
  { id: "emergency", name: "Urgences", x: -8, y: -8 },
];

// murs : enceinte + quadrillage de salles 8 × 8 m avec portes de 2 m
function buildGrid() {
  const occ = new Uint8Array(N * N);
  const set = (x: number, y: number) => {
    const i = toCell(x),
      j = toCell(y);
    if (i >= 0 && j >= 0 && i < N && j < N) occ[j * N + i] = 1;
  };
  const seg = (x0: number, y0: number, x1: number, y1: number) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (RES / 2));
    for (let k = 0; k <= n; k++) set(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n);
  };
  seg(-12, -12, 12, -12);
  seg(12, -12, 12, 12 - 0.01);
  seg(12 - 0.01, 12 - 0.01, -12, 12 - 0.01);
  seg(-12, 12, -12, -12);
  for (const c of [-4, 4]) {
    for (const [a, b] of [
      [-12, -9],
      [-7, -1],
      [1, 7],
      [9, 12],
    ]) {
      seg(c, a, c, b);
      seg(a, c, b, c);
    }
  }
  // mobilier
  const box = (x0: number, y0: number, x1: number, y1: number) => {
    for (let x = x0; x <= x1; x += RES / 2) for (let y = y0; y <= y1; y += RES / 2) set(x, y);
  };
  box(-10.5, -10.5, -9.5, -6); // lits urgences
  box(-6.5, -10.5, -5.5, -6);
  box(-2, -11, 2, -10.4); // comptoir réception
  box(9.6, -10.5, 11, -5.5); // étagères pharmacie
  box(-11, 9.5, -5, 11); // paillasse labo
  box(-1, -1, 1, 1); // îlot central
  box(5.2, 1.5, 6.8, 2.6);
  box(-6.8, -2.6, -5.2, -1.5);
  return occ;
}

// gonflement (rayon robot) pour la planification
function inflate(occ: Uint8Array, r: number) {
  const out = new Uint8Array(occ);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++)
      if (occ[j * N + i])
        for (let dj = -r; dj <= r; dj++)
          for (let di = -r; di <= r; di++) {
            const a = i + di,
              b = j + dj;
            if (a >= 0 && b >= 0 && a < N && b < N && di * di + dj * dj <= r * r) out[b * N + a] = 1;
          }
  return out;
}

function astar(cost: Uint8Array, s: [number, number], g: [number, number]): [number, number][] {
  const idx = (i: number, j: number) => j * N + i;
  const open: number[] = [idx(...s)];
  const gS = new Float32Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  gS[idx(...s)] = 0;
  const h = (k: number) => Math.hypot((k % N) - g[0], Math.floor(k / N) - g[1]);
  const goal = idx(...g);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (gS[open[k]] + h(open[k]) < gS[open[bi]] + h(open[bi])) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (cur === goal) break;
    closed[cur] = 1;
    const ci = cur % N,
      cj = Math.floor(cur / N);
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di,
          nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const nk = idx(ni, nj);
        if (cost[nk] || closed[nk]) continue;
        const ng = gS[cur] + (di && dj ? Math.SQRT2 : 1);
        if (ng < gS[nk]) {
          gS[nk] = ng;
          from[nk] = cur;
          if (!open.includes(nk)) open.push(nk);
        }
      }
  }
  const path: [number, number][] = [];
  let k = goal;
  while (k !== -1) {
    path.unshift([(k % N) * RES - 12 + RES / 2, Math.floor(k / N) * RES - 12 + RES / 2]);
    k = from[k];
  }
  // simplification : un point sur 3
  return path.filter((_, i) => i % 3 === 0 || i === path.length - 1);
}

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
