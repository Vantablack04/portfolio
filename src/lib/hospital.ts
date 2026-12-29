// HospiBot : hôpital de 24 × 24 m avec les 8 services aux coordonnées du projet,
// grille d'occupation (murs = 1, mobilier = 2), gonflement et planificateur A*.
// Partagé par la démo 2D et la scène 3D.

export const RES = 0.25; // m / cellule
export const N = Math.round(24 / RES); // 96
export const toCell = (v: number) => Math.floor((v + 12) / RES);

export const DEST = [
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
export function buildGrid() {
  const occ = new Uint8Array(N * N);
  const set = (x: number, y: number, v = 1) => {
    const i = toCell(x),
      j = toCell(y);
    if (i >= 0 && j >= 0 && i < N && j < N) occ[j * N + i] = v;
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
    for (let x = x0; x <= x1; x += RES / 2) for (let y = y0; y <= y1; y += RES / 2) set(x, y, 2);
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
export function inflate(occ: Uint8Array, r: number) {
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

export function astar(cost: Uint8Array, s: [number, number], g: [number, number]): [number, number][] {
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
