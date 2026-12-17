// Moteur de Mamdani (ET = min, agrégation = max, défuzzification centroïde),
// réimplémentation TypeScript du contrôleur de suivi de personne (fuzzy.py / PSO.py).

export type MF = { kind: "tri"; p: [number, number, number] } | { kind: "trap"; p: [number, number, number, number] };

export function trimf(x: number, [a, b, c]: [number, number, number]): number {
  // sémantique scikit-fuzzy (gère a == b ou b == c)
  let y = 0;
  if (a !== b && a < x && x < b) y = (x - a) / (b - a);
  if (b !== c && b < x && x < c) y = (c - x) / (c - b);
  if (x === b) y = 1;
  return y;
}

export function trapmf(x: number, [a, b, c, d]: [number, number, number, number]): number {
  if (x >= b && x <= c) return 1;
  if (x > a && x < b) return (x - a) / (b - a);
  if (x > c && x < d) return (d - x) / (d - c);
  if (a === b && x === a) return 1;
  if (c === d && x === d) return 1;
  return 0;
}

export const mu = (m: MF, x: number) => (m.kind === "tri" ? trimf(x, m.p) : trapmf(x, m.p));

const tri = (a: number, b: number, c: number): MF => ({ kind: "tri", p: [a, b, c] });
const trap = (a: number, b: number, c: number, d: number): MF => ({ kind: "trap", p: [a, b, c, d] });

export const UNIVERSE = {
  distance: [0, 10] as const,
  angle: [-90, 90] as const,
  vitesse: [0, 2] as const,
  rotation: [-45, 45] as const,
};

export const LABELS = {
  distance: ["T. proche", "Proche", "Moyen", "Loin", "T. loin"],
  angle: ["G. extrême", "Gauche", "Centre", "Droite", "D. extrême"],
  vitesse: ["Arrêt", "T. lent", "Lent", "Moyen", "Rapide", "T. rapide"],
  rotation: ["G. rapide", "Gauche", "Centre", "Droite", "D. rapide"],
};

export interface MFSet {
  distance: MF[];
  angle: MF[];
  vitesse: MF[];
  rotation: MF[];
}

/** Contrôleur d'origine, réglé à la main (fuzzy.py). */
export const MF_BEFORE: MFSet = {
  distance: [trap(0, 0, 0.5, 1.5), tri(0.5, 1.5, 3.0), tri(1.5, 3.5, 5.5), tri(3.5, 5.5, 7.5), trap(5.5, 7.5, 10, 10)],
  angle: [trap(-90, -90, -40, -20), tri(-40, -20, 0), tri(-20, 0, 20), tri(0, 20, 40), trap(20, 40, 90, 90)],
  vitesse: [trap(0, 0, 0.1, 0.3), tri(0.1, 0.2, 0.4), tri(0.3, 0.5, 0.7), tri(0.6, 0.8, 1.0), tri(0.9, 1.1, 1.3), trap(1.2, 1.4, 2, 2)],
  rotation: [trap(-45, -45, -30, -15), tri(-30, -15, 0), tri(-15, 0, 15), tri(0, 15, 30), trap(15, 30, 45, 45)],
};

/** Partition forte : trapèze gauche + triangles + trapèze droit sur les nœuds (PSO.py). */
function partition(u: readonly [number, number], k: number[]): MF[] {
  const out: MF[] = [trap(u[0], u[0], k[0], k[1])];
  for (let i = 0; i < k.length - 2; i++) out.push(tri(k[i], k[i + 1], k[i + 2]));
  out.push(trap(k[k.length - 2], k[k.length - 1], u[1], u[1]));
  return out;
}

// nœuds optimisés (pso_best_params.json, approche mixte, coût 1,4898)
const KN = {
  distance: [1.2, 2.244280923525304, 2.544280923525304, 3.5, 5.0],
  angle: [12.152197127000974, 20.152197127000974],
  vitesse: [0.05, 0.15, 0.3, 0.5, 1.4444710148310884, 1.95],
  rotation: [30.0, 44.0],
};

/** Contrôleur optimisé par PSO (approche mixte trapèzes/triangles). */
export const MF_AFTER: MFSet = {
  distance: partition(UNIVERSE.distance, KN.distance),
  angle: partition(UNIVERSE.angle, [-KN.angle[1], -KN.angle[0], 0, KN.angle[0], KN.angle[1]]),
  vitesse: partition(UNIVERSE.vitesse, KN.vitesse),
  rotation: partition(UNIVERSE.rotation, [-KN.rotation[1], -KN.rotation[0], 0, KN.rotation[0], KN.rotation[1]]),
};

// Base de 25 règles (inchangée par l'optimisation) — lignes : distance, colonnes : angle
export const RULE_V = [
  [0, 0, 0, 0, 0],
  [1, 2, 1, 2, 1],
  [2, 3, 3, 3, 2],
  [3, 4, 4, 4, 3],
  [3, 4, 5, 4, 3],
];
export const RULE_R = [0, 1, 2, 3, 4]; // la rotation ne dépend que de l'angle

const U_V = Array.from({ length: 41 }, (_, i) => i * 0.05);
const U_R = Array.from({ length: 91 }, (_, i) => -45 + i);

export interface FuzzyOutput {
  v: number;
  w: number;
  fireD: number[];
  fireA: number[];
  strength: number[][]; // 5x5
}

function centroid(u: number[], agg: number[]): number | null {
  let num = 0,
    den = 0;
  for (let i = 0; i < u.length; i++) {
    num += u[i] * agg[i];
    den += agg[i];
  }
  return den > 0 ? num / den : null;
}

export function infer(mfs: MFSet, distance: number, angle: number): FuzzyOutput {
  const d = Math.min(Math.max(distance, 0), 10);
  const a = Math.min(Math.max(angle, -90), 90);
  const fireD = mfs.distance.map((m) => mu(m, d));
  const fireA = mfs.angle.map((m) => mu(m, a));
  const strength = fireD.map((fd) => fireA.map((fa) => Math.min(fd, fa)));

  const wV = new Array(6).fill(0);
  const wR = new Array(5).fill(0);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      const s = strength[i][j];
      if (s <= 0) continue;
      wV[RULE_V[i][j]] = Math.max(wV[RULE_V[i][j]], s);
      wR[RULE_R[j]] = Math.max(wR[RULE_R[j]], s);
    }
  const aggV = U_V.map((x) => Math.max(...mfs.vitesse.map((m, k) => Math.min(wV[k], mu(m, x)))));
  const aggR = U_R.map((x) => Math.max(...mfs.rotation.map((m, k) => Math.min(wR[k], mu(m, x)))));
  const v = centroid(U_V, aggV);
  const w = centroid(U_R, aggR);
  return { v: v ?? 0, w: w ?? 0, fireD, fireA, strength };
}

/** Table de correspondance bilinéaire pour la simulation temps réel (comme FastController). */
export function buildLUT(mfs: MFSet, nd = 51, na = 61) {
  const V = new Float32Array(nd * na);
  const W = new Float32Array(nd * na);
  for (let i = 0; i < nd; i++)
    for (let j = 0; j < na; j++) {
      const o = infer(mfs, (i / (nd - 1)) * 10, -90 + (j / (na - 1)) * 180);
      V[i * na + j] = o.v;
      W[i * na + j] = o.w;
    }
  return (distance: number, angle: number): [number, number] => {
    const x = (Math.min(Math.max(distance, 0), 10) / 10) * (nd - 1);
    const y = ((Math.min(Math.max(angle, -90), 90) + 90) / 180) * (na - 1);
    const i0 = Math.min(Math.floor(x), nd - 2),
      j0 = Math.min(Math.floor(y), na - 2);
    const fx = x - i0,
      fy = y - j0;
    const at = (A: Float32Array, i: number, j: number) => A[i * na + j];
    const bil = (A: Float32Array) =>
      at(A, i0, j0) * (1 - fx) * (1 - fy) + at(A, i0 + 1, j0) * fx * (1 - fy) + at(A, i0, j0 + 1) * (1 - fx) * fy + at(A, i0 + 1, j0 + 1) * fx * fy;
    return [bil(V), bil(W)];
  };
}
