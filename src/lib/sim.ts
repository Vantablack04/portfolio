// Simulation en boucle fermée du suivi de personne : portage de simulate() (PSO.py).
// FOV ±33°, latence 0,3 s, actionneurs du 1er ordre, lissage, arrêt d'urgence < 0,8 m.

export const DT = 0.1;
const V_MAX = 1.5,
  W_MAX = 45,
  D_SECURITE = 0.8,
  SMOOTH_N = 3,
  HFOV_DEMI = 33,
  LATENCE_STEPS = 3,
  TAU_ACT = 0.25,
  D_REF = 1.5;

type Seg = [vx: number, vy: number, dur: number];

function chemin(start: [number, number], segs: Seg[]): [number, number][] {
  const pts: [number, number][] = [start];
  for (const [vx, vy, dur] of segs) {
    const n = Math.round(dur / DT);
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[pts.length - 1];
      pts.push([x + vx * DT, y + vy * DT]);
    }
  }
  return pts;
}

export interface Scenario {
  id: string;
  name: string;
  validation: boolean;
  pos: [number, number][];
}

export const SCENARIOS: Scenario[] = [
  { id: "lat", name: "Traversée latérale", validation: false, pos: chemin([3.5, -1.6], [[0, 0.8, 9], [1.0, 0, 9], [0, 0, 4]]) },
  { id: "inv", name: "Traversée inverse", validation: true, pos: chemin([3.0, 1.4], [[0, -0.9, 8], [0.9, 0, 8], [0, 0, 3]]) },
  { id: "L", name: "Virage en L", validation: false, pos: chemin([2.2, 0], [[1.0, 0, 8], [0, 1.0, 9], [0, 0, 4]]) },
  {
    id: "zig",
    name: "Zigzag",
    validation: false,
    pos: Array.from({ length: Math.round(28 / DT) + 1 }, (_, k) => {
      const t = k * DT;
      return [2.2 + 0.85 * t, 0.9 * Math.sin((2 * Math.PI * t) / 7)] as [number, number];
    }),
  },
  { id: "diag", name: "Diagonale", validation: true, pos: chemin([2.3, 0], [[0.75, 0.5, 12], [0, 0, 4]]) },
];

// bruit gaussien reproductible (même graine pour les deux contrôleurs, principe des CRN)
function rng(seed: number) {
  let s = seed >>> 0;
  const u = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u());
}

const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;

export interface SimTrace {
  robot: [number, number, number][]; // x, y, cap (deg)
  person: [number, number][];
  lost: boolean[];
  d: number[];
  angle: number[];
  v: number[];
  w: number[];
  cost: number;
  lostPct: number;
  collisions: number;
}

export function simulate(ctrl: (d: number, a: number) => [number, number], sc: Scenario, seed = 1000): SimTrace {
  const n = sc.pos.length;
  const g = rng(seed);
  const nd = Array.from({ length: n }, () => 0.04 * g());
  const na = Array.from({ length: n }, () => 0.8 * g());
  let px = 0,
    py = 0;
  let psi = (Math.atan2(sc.pos[0][1], sc.pos[0][0]) * 180) / Math.PI;
  const hv: number[] = [],
    hw: number[] = [];
  const meas: [boolean, number, number][] = [];
  let vAct = 0,
    wAct = 0;
  const gain = DT / (TAU_ACT + DT);
  const tr: SimTrace = { robot: [], person: sc.pos, lost: [], d: [], angle: [], v: [], w: [], cost: 0, lostPct: 0, collisions: 0 };

  for (let k = 0; k < n; k++) {
    const vx = sc.pos[k][0] - px,
      vy = sc.pos[k][1] - py;
    const dTrue = Math.hypot(vx, vy);
    const alpha = wrap((Math.atan2(vy, vx) * 180) / Math.PI - psi);
    const aCapt = -alpha;
    meas.push([Math.abs(alpha) <= HFOV_DEMI && dTrue > 0.25, Math.max(0, dTrue + nd[k]), aCapt + na[k]]);
    const [visible, dM, aM] = meas[Math.max(k - LATENCE_STEPS, 0)];
    let vc = 0,
      wc = 0,
      lost = false;
    if (visible) {
      [vc, wc] = ctrl(dM, aM);
      vc = Math.min(Math.max(vc, 0), V_MAX);
      wc = Math.min(Math.max(wc, -W_MAX), W_MAX);
      hw.push(wc);
      if (hw.length > SMOOTH_N) hw.shift();
      wc = hw.reduce((s, x) => s + x, 0) / hw.length;
      if (dM < D_SECURITE) {
        hv.length = 0;
        vc = 0;
      } else {
        hv.push(vc);
        if (hv.length > SMOOTH_N) hv.shift();
        vc = hv.reduce((s, x) => s + x, 0) / hv.length;
      }
    } else {
      hv.length = 0;
      hw.length = 0;
      lost = true;
    }
    vAct += gain * (vc - vAct);
    wAct += gain * (wc - wAct);
    tr.robot.push([px, py, psi]);
    tr.lost.push(lost);
    tr.d.push(dTrue);
    tr.angle.push(aCapt);
    tr.v.push(vAct);
    tr.w.push(wAct);
    psi -= wAct * DT;
    const r = (psi * Math.PI) / 180;
    px += vAct * DT * Math.cos(r);
    py += vAct * DT * Math.sin(r);
  }
  const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
  const jerk = mean(tr.v.slice(1).map((v, i) => ((v - tr.v[i]) / DT / V_MAX) ** 2 + ((tr.w[i + 1] - tr.w[i]) / DT / W_MAX) ** 2));
  tr.lostPct = mean(tr.lost.map((l) => (l ? 1 : 0)));
  tr.collisions = tr.d.filter((d) => d < 0.45).length;
  tr.cost =
    mean(tr.d.map((d) => (d - D_REF) ** 2)) +
    2 * mean(tr.angle.map((a) => (a / 30) ** 2)) +
    0.05 * jerk +
    6 * tr.lostPct +
    60 * (tr.collisions / n);
  return tr;
}
