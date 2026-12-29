// HospiBot en 3D : l'hôpital de 24 × 24 m du projet, un TurtleBot3 stylisé et son LiDAR 360°.
// La carte se construit sous vos yeux comme avec SLAM Toolbox : les murs s'allument quand un
// rayon les touche, la grille d'occupation se remplit, et Nav2 enchaîne les 8 services (A*).
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { DEST, N, RES, astar, buildGrid, inflate, toCell } from "../../lib/hospital";
import type { Demo3DProps } from "../three/Lazy3D";
import { GroundGrid, Projector, clampDt, glowTexture, shadowTexture, useStudioEnv, type Tag3D } from "../three/kit";

const BG = "#05070c";
const EMERALD = "#34d399";
const RAYS = 120;
const RANGE = 7;
const S = 5; // TurtleBot3 Burger ×5, sinon invisible dans 24 m
const LIDAR_Y = 0.15 * S;
const WALL_H = 1.25;
const FURN_H = 0.85;
const SPEED = 1.8;
// couleurs de la grille : obstacle, zone gonflée (costmap Nav2), espace libre
const OCC_RGBA = [226, 232, 240, 200] as const;
const COST_RGBA = [168, 85, 247, 70] as const;
const FREE_RGBA = [52, 211, 153, 34] as const;

// coordonnées carte (x, y) → monde three (x, 0, −y)
const cellX = (i: number) => i * RES - 12 + RES / 2;
const cellY = (j: number) => j * RES - 12 + RES / 2;

interface Sim {
  occ: Uint8Array;
  cost: Uint8Array;
  seen: Float32Array;
  flash: Float32Array;
  x: number;
  y: number;
  th: number;
  di: number;
  path: [number, number][];
  cum: number[];
  wp: number;
  wait: number;
  hits: Float32Array;
  az: number;
}

function makeSim(): Sim {
  const occ = buildGrid();
  return {
    occ,
    cost: inflate(occ, 2),
    seen: new Float32Array(N * N),
    flash: new Float32Array(N * N),
    x: 0,
    y: -2.5,
    th: -Math.PI / 2,
    di: 0,
    path: [],
    cum: [],
    wp: 0,
    wait: 0.4,
    hits: new Float32Array(RAYS * 2),
    az: 0.5,
  };
}

function plan(s: Sim) {
  const d = DEST[s.di];
  s.path = astar(s.cost, [toCell(s.x), toCell(s.y)], [toCell(d.x), toCell(d.y)]);
  s.path.unshift([s.x, s.y]);
  s.cum = [0];
  for (let k = 1; k < s.path.length; k++) s.cum.push(s.cum[k - 1] + Math.hypot(s.path[k][0] - s.path[k - 1][0], s.path[k][1] - s.path[k - 1][1]));
  s.wp = 1;
}

/** suivi de chemin (même logique que la démo 2D) puis balayage LiDAR */
function step(s: Sim, dt: number, onPlan: () => void) {
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait <= 0 && s.wp >= s.path.length) {
      if (s.path.length) s.di = (s.di + 1) % DEST.length;
      plan(s);
      onPlan();
    }
  } else if (s.wp < s.path.length) {
    const [tx, ty] = s.path[s.wp];
    const dx = tx - s.x;
    const dy = ty - s.y;
    const e = Math.atan2(Math.sin(Math.atan2(dy, dx) - s.th), Math.cos(Math.atan2(dy, dx) - s.th));
    s.th += Math.max(-1, Math.min(1, e)) * 5 * dt;
    const v = SPEED * Math.max(0, Math.cos(e));
    s.x += v * dt * Math.cos(s.th);
    s.y += v * dt * Math.sin(s.th);
    if (Math.hypot(dx, dy) < 0.45) s.wp++;
    if (s.wp >= s.path.length) s.wait = 1.4;
  }
  for (let k = 0; k < RAYS; k++) {
    const a = s.th + (k / RAYS) * Math.PI * 2;
    let hx = s.x;
    let hy = s.y;
    for (let r = 0; r < RANGE; r += RES / 2) {
      hx = s.x + r * Math.cos(a);
      hy = s.y + r * Math.sin(a);
      const i = toCell(hx);
      const j = toCell(hy);
      if (i < 0 || j < 0 || i >= N || j >= N) break;
      const c = j * N + i;
      s.seen[c] = Math.min(1, s.seen[c] + 0.08);
      if (s.occ[c]) {
        s.flash[c] = 1;
        break;
      }
    }
    s.hits[k * 2] = hx;
    s.hits[k * 2 + 1] = hy;
  }
}

/* ───────────── TurtleBot3 Burger stylisé ───────────── */

function burger() {
  const g = new THREE.Group();
  const plate = new THREE.MeshStandardMaterial({ color: "#1f2937", metalness: 0.35, roughness: 0.45 });
  const dark = new THREE.MeshStandardMaterial({ color: "#0b0f17", metalness: 0.2, roughness: 0.8 });
  const steel = new THREE.MeshStandardMaterial({ color: "#94a3b8", metalness: 0.9, roughness: 0.25 });
  for (const y of [0.035, 0.08, 0.125]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * S, 0.07 * S, 0.004 * S, 40), plate);
    p.position.y = y * S;
    p.castShadow = true;
    g.add(p);
  }
  for (const [x, z] of [
    [0.045, 0.045],
    [-0.045, 0.045],
    [0.045, -0.045],
    [-0.045, -0.045],
  ]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.003 * S, 0.003 * S, 0.09 * S, 8), steel);
    st.position.set(x * S, 0.08 * S, z * S);
    g.add(st);
  }
  // une carte et une batterie entre les étages, pour la silhouette
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.07 * S, 0.006 * S, 0.05 * S), new THREE.MeshStandardMaterial({ color: "#065f46", roughness: 0.6 }));
  board.position.y = 0.09 * S;
  const batt = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 0.025 * S, 0.035 * S), dark);
  batt.position.y = 0.05 * S;
  g.add(board, batt);
  const wheels: THREE.Mesh[] = [];
  for (const z of [0.08, -0.08]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.033 * S, 0.033 * S, 0.018 * S, 28), dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(-0.01 * S, 0.033 * S, z * S);
    w.castShadow = true;
    g.add(w);
    wheels.push(w);
  }
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * S, 0.038 * S, 0.03 * S, 32), dark);
  lidar.position.y = 0.143 * S;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.036 * S, 0.0035 * S, 8, 48), new THREE.MeshBasicMaterial({ color: EMERALD, toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = LIDAR_Y;
  const glow = new THREE.Mesh(
    new THREE.RingGeometry(0.085 * S, 0.1 * S, 64),
    new THREE.MeshBasicMaterial({ color: EMERALD, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.02;
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.32 * S, 0.32 * S), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.015;
  g.add(lidar, ring, glow, blob);
  return { g, wheels, ring };
}

/* ───────────── chemin Nav2 : un ruban dont les tirets avancent ───────────── */

const pathMat = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uDone: { value: 0 }, uColor: { value: new THREE.Color(EMERALD) } },
    vertexShader: /* glsl */ `
      attribute float aDist;
      varying float vD;
      varying float vSide;
      void main() { vD = aDist; vSide = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uDone; uniform vec3 uColor;
      varying float vD; varying float vSide;
      void main() {
        if (vD < uDone) discard;
        float dash = smoothstep(0.0, 0.12, fract(vD * 1.6 - uTime * 1.8)) * (1.0 - smoothstep(0.5, 0.62, fract(vD * 1.6 - uTime * 1.8)));
        float edge = 1.0 - abs(vSide - 0.5) * 2.0;
        float a = (0.25 + 0.75 * dash) * smoothstep(0.0, 0.5, edge) * smoothstep(uDone, uDone + 1.5, vD);
        gl_FragColor = vec4(uColor * (0.8 + dash), a * 0.9);
        #include <colorspace_fragment>
      }
    `,
  });

function pathGeometry(path: [number, number][], cum: number[], width = 0.16) {
  const n = path.length;
  const pos = new Float32Array(n * 6);
  const uv = new Float32Array(n * 4);
  const dist = new Float32Array(n * 2);
  const idx: number[] = [];
  for (let k = 0; k < n; k++) {
    const a = path[Math.max(0, k - 1)];
    const b = path[Math.min(n - 1, k + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l;
    const ny = dx / l;
    const [x, y] = path[k];
    pos.set([x + (nx * width) / 2, 0.03, -(y + (ny * width) / 2), x - (nx * width) / 2, 0.03, -(y - (ny * width) / 2)], k * 6);
    uv.set([0, 0, 0, 1], k * 4);
    dist.set([cum[k], cum[k]], k * 2);
    if (k < n - 1) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setAttribute("aDist", new THREE.BufferAttribute(dist, 1));
  g.setIndex(idx);
  return g;
}

/* ───────────── scène ───────────── */

function build(s: Sim) {
  const world = new THREE.Group();
  // murs et mobilier : une instance par cellule occupée, éteinte tant que le LiDAR ne l'a pas vue
  const cells: number[] = [];
  for (let c = 0; c < N * N; c++) if (s.occ[c]) cells.push(c);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(RES, 1, RES), new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.05 }), cells.length);
  const m = new THREE.Matrix4();
  cells.forEach((c, k) => {
    const h = s.occ[c] === 1 ? WALL_H : FURN_H;
    m.compose(new THREE.Vector3(cellX(c % N), h / 2, -cellY(Math.floor(c / N))), new THREE.Quaternion(), new THREE.Vector3(1, h, 1));
    walls.setMatrixAt(k, m);
    walls.setColorAt(k, new THREE.Color("#111827"));
  });
  walls.castShadow = walls.receiveShadow = true;
  world.add(walls);

  // grille d'occupation au sol
  const data = new Uint8Array(N * N * 4);
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const map = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  map.rotation.x = -Math.PI / 2;
  map.position.y = 0.012;
  world.add(map);

  // rayons et impacts du LiDAR
  const rayPos = new Float32Array(RAYS * 6);
  const rayCol = new Float32Array(RAYS * 8);
  const em = new THREE.Color(EMERALD);
  for (let k = 0; k < RAYS; k++) rayCol.set([em.r, em.g, em.b, 0.28, em.r, em.g, em.b, 0.03], k * 8);
  const rayGeom = new THREE.BufferGeometry();
  rayGeom.setAttribute("position", new THREE.BufferAttribute(rayPos, 3).setUsage(THREE.DynamicDrawUsage));
  rayGeom.setAttribute("color", new THREE.BufferAttribute(rayCol, 4));
  const rays = new THREE.LineSegments(rayGeom, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  rays.frustumCulled = false;
  const hitPos = new Float32Array(RAYS * 3);
  const hitGeom = new THREE.BufferGeometry();
  hitGeom.setAttribute("position", new THREE.BufferAttribute(hitPos, 3).setUsage(THREE.DynamicDrawUsage));
  const hits = new THREE.Points(
    hitGeom,
    new THREE.PointsMaterial({ map: glowTexture(), color: "#6ee7b7", size: 0.42, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  hits.frustumCulled = false;
  world.add(rays, hits);

  // robot
  const bot = burger();
  world.add(bot.g);

  // destinations
  const dests = DEST.map((d) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 48),
      new THREE.MeshBasicMaterial({ color: "#94a3b8", transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: EMERALD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
    beam.scale.set(0.9, 5, 1);
    beam.position.y = 2.2;
    g.add(ring, beam);
    g.position.set(d.x, 0.02, -d.y);
    world.add(g);
    return { g, ring, beam };
  });

  // chemin
  const pmat = pathMat();
  const pathMesh = new THREE.Mesh(new THREE.BufferGeometry(), pmat);
  pathMesh.frustumCulled = false;
  world.add(pathMesh);

  // lumières
  const key = new THREE.DirectionalLight("#ffffff", 1.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.0006;
  key.position.set(8, 20, 10);
  const lidarLight = new THREE.PointLight(EMERALD, 14, 9, 1.6);
  world.add(key, key.target, lidarLight, new THREE.HemisphereLight("#cbd5e1", "#0b1020", 0.5));

  const ghost = new THREE.Color("#0e1422");
  const wallLit = new THREE.Color("#cbd5e1");
  const furnLit = new THREE.Color("#64748b");
  const hitCol = new THREE.Color("#6ee7b7");
  const c = new THREE.Color();

  function setPath() {
    pathMesh.geometry.dispose();
    pathMesh.geometry = pathGeometry(s.path, s.cum);
  }

  function update(dt: number, t: number) {
    bot.g.position.set(s.x, 0, -s.y);
    bot.g.rotation.y = s.th;
    bot.ring.rotation.z += dt * 9;
    for (const w of bot.wheels) w.rotation.y += dt * 6;
    lidarLight.position.set(s.x, LIDAR_Y + 0.3, -s.y);

    for (let k = 0; k < RAYS; k++) {
      const hx = s.hits[k * 2];
      const hy = s.hits[k * 2 + 1];
      rayPos.set([s.x, LIDAR_Y, -s.y, hx, LIDAR_Y, -hy], k * 6);
      hitPos.set([hx, LIDAR_Y, -hy], k * 3);
    }
    rayGeom.attributes.position.needsUpdate = true;
    hitGeom.attributes.position.needsUpdate = true;

    // murs : fantômes → révélés, avec un éclat vert au moment de l'impact
    cells.forEach((cell, k) => {
      const seen = s.seen[cell];
      const f = s.flash[cell];
      c.copy(ghost).lerp(s.occ[cell] === 1 ? wallLit : furnLit, Math.min(1, seen * 1.4));
      if (f > 0) c.lerp(hitCol, f * 0.85);
      walls.setColorAt(k, c);
      s.flash[cell] = Math.max(0, f - dt * 1.6);
    });
    if (walls.instanceColor) walls.instanceColor.needsUpdate = true;

    // texture de la carte : inconnu (transparent), libre (vert), zone gonflée Nav2 (violet), obstacle
    for (let k = 0; k < N * N; k++) {
      const v = s.seen[k];
      const o = k * 4;
      if (v <= 0) {
        data[o + 3] = 0;
        continue;
      }
      const [r, g, bl, a] = s.occ[k] ? OCC_RGBA : s.cost[k] ? COST_RGBA : FREE_RGBA;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = bl;
      data[o + 3] = a * v;
    }
    tex.needsUpdate = true;

    // chemin et destination active
    pmat.uniforms.uTime.value = t;
    const wp = Math.min(s.wp, s.path.length - 1);
    if (wp > 0) {
      const [ax, ay] = s.path[wp - 1];
      pmat.uniforms.uDone.value = s.cum[wp - 1] + Math.hypot(s.x - ax, s.y - ay);
    }
    dests.forEach((d, k) => {
      const on = k === s.di;
      const rm = d.ring.material as THREE.MeshBasicMaterial;
      rm.color.set(on ? EMERALD : "#94a3b8");
      rm.opacity = on ? 0.7 + 0.3 * Math.sin(t * 4) : 0.3;
      d.ring.scale.setScalar(on ? 1 + 0.08 * Math.sin(t * 4) : 1);
      const bm = d.beam.material as THREE.SpriteMaterial;
      bm.opacity += ((on ? 0.55 : 0) - bm.opacity) * Math.min(1, dt * 3);
    });
  }

  return { world, update, setPath };
}

/* ───────────── mini-carte façon RViz (la carte SLAM vue de dessus) ───────────── */

function drawMinimap(cv: HTMLCanvasElement | null, s: Sim) {
  if (!cv) return;
  const g = cv.getContext("2d");
  if (!g) return;
  const img = g.createImageData(N, N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i;
      const o = ((N - 1 - j) * N + i) * 4;
      const v = s.seen[k];
      if (v <= 0) img.data.set([30, 41, 59, 255], o);
      else if (s.occ[k]) img.data.set([15, 23, 42, 255], o);
      else img.data.set([203 + 30 * v, 213 + 30 * v, 225 + 20 * v, 255], o);
    }
  g.putImageData(img, 0, 0);
  const px = toCell(s.x);
  const py = N - 1 - toCell(s.y);
  g.fillStyle = "#10b981";
  g.beginPath();
  g.arc(px + 0.5, py + 0.5, 2.6, 0, Math.PI * 2);
  g.fill();
}

function Scene({ sim, tags: tagRefs, minimap, onPlan, reduced }: { sim: RefObject<Sim>; tags: RefObject<HTMLDivElement | null>[]; minimap: RefObject<HTMLCanvasElement | null>; onPlan: () => void; reduced: boolean }) {
  useStudioEnv(0.35);
  const parts = useMemo(() => build(sim.current), [sim]);
  const tags = useRef<Tag3D[]>([]);
  const look = useRef(new THREE.Vector3(0, 0, 2.5));
  const center = useRef(new THREE.Vector2());
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const frame = useRef(0);

  useEffect(() => {
    tags.current = DEST.map((d, i) => ({ el: tagRefs[i], at: new THREE.Vector3(d.x, 0.1, -d.y + 0.95) }));
  }, [tagRefs]);

  useFrame((state, delta) => {
    const dt = clampDt(delta);
    const t = state.clock.elapsedTime;
    const s = sim.current;
    step(s, dt, () => {
      parts.setPath();
      onPlan();
    });
    parts.update(dt, t);
    // caméra : suit le robot de loin et tourne doucement autour
    tmp.set(s.x * 0.75, 0, -s.y * 0.75);
    look.current.lerp(tmp, 1 - Math.exp(-dt * 1.2));
    const az = s.az + (reduced ? 0 : t * 0.045);
    const el = 0.98;
    const dist = 21;
    const L = look.current;
    state.camera.position.set(L.x + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, L.z + Math.cos(az) * Math.cos(el) * dist);
    state.camera.lookAt(L);
    center.current.set(L.x, L.z);
    if (frame.current++ % 6 === 0) drawMinimap(minimap.current, s);
  });

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 24, 42]} />
      <primitive object={parts.world} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#0a0e17" roughness={0.95} />
      </mesh>
      <GroundGrid minor={1} major={4} fade={26} center={center} minorColor="#121a2a" majorColor="#1d2940" />
      <Projector tags={tags} />
    </>
  );
}

export default function Hospi3D({ active, reduced }: Demo3DProps) {
  const sim = useRef<Sim>(makeSim());
  const tagRefs = useRef(DEST.map(() => ({ current: null }) as RefObject<HTMLDivElement | null>)).current;
  const minimap = useRef<HTMLCanvasElement>(null);
  const [target, setTarget] = useState(DEST[0].name);
  const [log, setLog] = useState<string[]>([]);
  const drag = useRef<number | null>(null);

  const onPlan = () => {
    const d = DEST[sim.current.di];
    setTarget(d.name);
    setLog((l) => [`POST /goto_location {"location":"${d.id}","mode":"nav2"}`, ...l].slice(0, 3));
  };

  return (
    <div
      className="relative aspect-square w-full touch-pan-y overflow-hidden select-none"
      onPointerDown={(e) => (drag.current = e.clientX)}
      onPointerMove={(e) => {
        if (drag.current === null || !(e.buttons & 1)) return;
        sim.current.az -= (e.clientX - drag.current) * 0.006;
        drag.current = e.clientX;
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => (drag.current = null)}
    >
      <Canvas
        frameloop={active ? "always" : "never"}
        dpr={[1, 1.75]}
        shadows="percentage"
        camera={{ fov: 38, near: 0.5, far: 80, position: [10, 18, 14] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        className="cursor-grab active:cursor-grabbing"
        aria-label="HospiBot en 3D : cartographie LiDAR et navigation Nav2 dans l'hôpital"
      >
        <Scene sim={sim} tags={tagRefs} minimap={minimap} onPlan={onPlan} reduced={reduced} />
      </Canvas>
      {DEST.map((d, i) => (
        <div
          key={d.id}
          ref={tagRefs[i]}
          className={`pointer-events-none absolute top-0 left-0 font-mono text-[9.5px] whitespace-nowrap opacity-0 ${d.name === target ? "text-emerald" : "text-slate-500"}`}
        >
          {d.name}
        </div>
      ))}
      <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/10 bg-ink-950/80 px-3 py-1.5 font-mono text-[11px] text-white backdrop-blur">
        Nav2 → <span className="text-emerald">{target}</span>
      </div>
      <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-white/10 bg-ink-950/80 p-1.5 backdrop-blur">
        <canvas ref={minimap} width={N} height={N} className="block h-[72px] w-[72px] [image-rendering:pixelated] sm:h-[88px] sm:w-[88px]" />
        <div className="mt-1 text-center font-mono text-[8.5px] tracking-wider text-slate-500 uppercase">/map · slam</div>
      </div>
      <div className="pointer-events-none absolute inset-x-3 bottom-3 space-y-0.5 rounded-lg bg-ink-950/80 px-3 py-2 font-mono text-[9.5px] text-slate-400 backdrop-blur">
        {log.map((l, i) => (
          <div key={`${i}-${l}`} className={`truncate ${i === 0 ? "text-emerald" : "opacity-60"}`}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
}
