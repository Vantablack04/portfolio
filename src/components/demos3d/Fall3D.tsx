// PV-CLIP en 3D : une personne (les 17 points clés COCO de YOLO11-Pose) marche, chute, se relève.
// Le robot la suit avec sa caméra ; l'incrustation montre ce que voit la Jetson (boîte YOLO,
// identité DeepSORT). Scores CLIP zero-shot et décision sur 4 trames : même logique que la 2D.
// Aucune image n'est stockée par le vrai système : ici non plus, tout est calculé à la volée.
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { CYCLE, PROMPTS, clipScores, fourFrames, poseAt, type Pose } from "../demos/FallDemo";
import type { Demo3DProps } from "../three/Lazy3D";
import { GroundGrid, clampDt, glowTexture, shadowTexture, useStudioEnv } from "../three/kit";

const BG = "#05070c";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const RED = "#f87171";
const PIP = { x: 0.56, y: 0.04, w: 0.41 }; // incrustation caméra, en fraction du canvas (haut droite)

// squelette COCO : 17 points, 16 os
const BONES: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
];

// sur un cycle, la personne avance d'exactement 2 m (deux mailles de la grille) : la boucle est invisible
const worldX = (px: number) => (px - 0.18) * (2 / 0.459) - 1;
const dollyX = (ct: number) => -0.75 + (2 * ct) / CYCLE;

/** 17 points clés en 3D pour une posture donnée (marche, chute vers l'avant, au sol). */
function keypoints(p: Pose, out: THREE.Vector3[]) {
  const relax = p.lying;
  const ph = p.phase;
  const walk = 1 - relax;
  const bob = 0.025 * Math.abs(Math.cos(ph)) * walk;
  const hipY = 0.95 + bob;
  const set = (i: number, x: number, y: number, z: number) => out[i].set(x, y, z);
  // tête
  set(0, 0.1, 1.62 + bob, 0);
  set(1, 0.08, 1.66 + bob, -0.035);
  set(2, 0.08, 1.66 + bob, 0.035);
  set(3, 0, 1.64 + bob, -0.08);
  set(4, 0, 1.64 + bob, 0.08);
  // bras (balancement opposé aux jambes ; au sol, ils s'écartent un peu)
  const arm = (i: number, z: number, swing: number) => {
    const sy = 1.45 + bob;
    const a = swing * walk + relax * 0.5;
    const f = a + 0.28 * walk + relax * 0.2;
    const ex = Math.sin(a) * 0.3;
    const ey = sy - Math.cos(a) * 0.3;
    set(i, 0, sy, z);
    set(i + 2, ex, ey, z * 1.12);
    set(i + 4, ex + Math.sin(f) * 0.27, ey - Math.cos(f) * 0.27, z * 1.18);
  };
  arm(5, -0.19, -0.38 * Math.sin(ph));
  arm(6, 0.19, 0.38 * Math.sin(ph));
  // jambes
  const leg = (i: number, z: number, sw: number, bend: number) => {
    const t = sw * walk;
    const s = t - bend * walk;
    const kx = Math.sin(t) * 0.45;
    const ky = hipY - Math.cos(t) * 0.45;
    set(i, 0, hipY, z);
    set(i + 2, kx, ky, z);
    set(i + 4, kx + Math.sin(s) * 0.45, ky - Math.cos(s) * 0.45, z);
  };
  leg(11, -0.1, 0.42 * Math.sin(ph), 0.55 * Math.max(0, Math.sin(ph + 1.6)));
  leg(12, 0.1, -0.42 * Math.sin(ph), 0.55 * Math.max(0, Math.sin(ph + 1.6 + Math.PI)));
  // chute : rotation autour des pieds, vers l'avant (+x)
  const a = p.angle;
  const c = Math.cos(a);
  const sn = Math.sin(a);
  const wx = worldX(p.x);
  for (const v of out) {
    const x = v.x * c + v.y * sn;
    const y = -v.x * sn + v.y * c;
    v.set(wx + x, Math.max(0.03, y + 0.09 * sn), v.z);
  }
}

/* ───────────── robot générique (base, mât, caméra) : pas le Bumperbot ───────────── */

function robotMesh() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.5, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.7, metalness: 0.3 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 40), body);
  base.position.y = 0.13;
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.018, 10, 48), dark);
  bumper.rotation.x = Math.PI / 2;
  bumper.position.y = 0.08;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.55, 12), dark);
  mast.position.set(-0.05, 0.48, 0);
  const jetson = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: "#065f46", roughness: 0.6 }));
  jetson.position.set(0.02, 0.24, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.16), dark);
  head.position.set(-0.03, 0.78, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), new THREE.MeshStandardMaterial({ color: "#0ea5e9", emissive: "#0ea5e9", emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.2 }));
  lens.rotation.z = Math.PI / 2;
  lens.position.set(0.03, 0.78, 0);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false }));
  led.position.set(-0.05, 0.77, 0.09);
  const ledGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: CYAN, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  ledGlow.scale.setScalar(0.18);
  ledGlow.position.copy(led.position);
  for (const z of [0.2, -0.2]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24), dark);
    w.rotation.x = Math.PI / 2;
    w.position.set(0, 0.075, z);
    g.add(w);
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.004;
  for (const m of [base, mast, head, jetson]) m.castShadow = true;
  g.add(base, bumper, mast, jetson, head, lens, led, ledGlow, blob);
  return { g, led, ledGlow, eye: new THREE.Vector3(0.05, 0.78, 0) };
}

/* ───────────── scène ───────────── */

interface Hud {
  bars: RefObject<HTMLDivElement | null>[];
  vals: RefObject<HTMLSpanElement | null>[];
  frames: RefObject<HTMLDivElement | null>[];
  status: RefObject<HTMLDivElement | null>;
  box: RefObject<HTMLDivElement | null>;
  boxLabel: RefObject<HTMLSpanElement | null>;
  clock: RefObject<HTMLSpanElement | null>;
  speed: RefObject<HTMLSpanElement | null>;
}

function build() {
  const world = new THREE.Group();
  // couloir : mur du fond avec un bandeau lumineux
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 3), new THREE.MeshStandardMaterial({ color: "#0d1320", roughness: 0.9 }));
  wall.position.set(0, 1.5, -1.6);
  wall.receiveShadow = true;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.035), new THREE.MeshBasicMaterial({ color: "#1e3a5f", toneMapped: false }));
  strip.position.set(0, 2.3, -1.59);
  const plinth = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.12), new THREE.MeshStandardMaterial({ color: "#131b2b", roughness: 0.7 }));
  plinth.position.set(0, 0.06, -1.585);
  world.add(wall, strip, plinth);

  // squelette : os (cylindres instanciés), articulations, halos, tête
  const kp = Array.from({ length: 17 }, () => new THREE.Vector3());
  const boneMat = new THREE.MeshBasicMaterial({ color: CYAN, toneMapped: false, transparent: true });
  const bones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 8), boneMat, BONES.length);
  const jointMat = new THREE.MeshBasicMaterial({ color: "#e0f2fe", toneMapped: false, transparent: true });
  const joints = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 12, 8), jointMat, 17);
  const haloGeom = new THREE.BufferGeometry();
  const haloPos = new Float32Array(17 * 3);
  haloGeom.setAttribute("position", new THREE.BufferAttribute(haloPos, 3).setUsage(THREE.DynamicDrawUsage));
  const haloMat = new THREE.PointsMaterial({ map: glowTexture(), color: CYAN, size: 0.2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const halos = new THREE.Points(haloGeom, haloMat);
  halos.frustumCulled = false;
  const headMat = new THREE.MeshBasicMaterial({ color: CYAN, wireframe: true, transparent: true, opacity: 0.35, toneMapped: false });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), headMat);
  world.add(bones, joints, halos, head);

  // boîte YOLO (3D) et cercle d'alerte au sol
  const boxMat = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.8, toneMapped: false });
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), boxMat);
  const alarm = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.8, 72),
    new THREE.MeshBasicMaterial({ color: RED, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  alarm.rotation.x = -Math.PI / 2;
  alarm.position.y = 0.01;
  world.add(box, alarm);

  // robot et caméra embarquée
  const bot = robotMesh();
  world.add(bot.g);
  const cam = new THREE.PerspectiveCamera(52, 4 / 3, 0.1, 30);
  cam.layers.set(0);
  world.add(cam);
  // cône de vision (visible seulement depuis la caméra principale : calque 1)
  const fr = new THREE.BufferGeometry();
  const frPos = new Float32Array(5 * 3);
  fr.setAttribute("position", new THREE.BufferAttribute(frPos, 3).setUsage(THREE.DynamicDrawUsage));
  fr.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
  const frMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const frustum = new THREE.Mesh(fr, frMat);
  const frLines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(8 * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage)),
    new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.35, toneMapped: false }),
  );
  for (const o of [frustum, frLines]) {
    o.frustumCulled = false;
    o.layers.set(1);
  }
  world.add(frustum, frLines);

  // lumières
  const key = new THREE.DirectionalLight("#ffffff", 1.8);
  key.position.set(2, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 15 });
  key.shadow.camera.updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(CYAN, 0.8);
  rim.position.set(-3, 2, -3);
  world.add(key, key.target, rim, new THREE.HemisphereLight("#cbd5e1", "#0b1020", 0.45));

  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const bb = new THREE.Box3();
  const tmp = new THREE.Vector3();
  const look = new THREE.Vector3();
  const col = new THREE.Color();
  let robotX = dollyX(0) - 1.55;
  let prevCt = 0;

  function update(ct: number, dt: number, t: number, hud: Hud, size: { width: number; height: number }) {
    const p = poseAt(ct);
    const falling = ct >= 4 && ct < 4.9;
    const scores = clipScores(p, falling);
    const isFall = scores[1] + scores[2] > 0.6;
    const frames = fourFrames(ct);
    const confirmed = frames.every(Boolean);
    const state = confirmed ? RED : isFall ? AMBER : CYAN;
    // apparition / disparition aux bords du cycle
    const fade = Math.min(1, ct / 0.5, (CYCLE - ct) / 0.5);

    keypoints(p, kp);
    col.set(state);
    boneMat.color.copy(col);
    boneMat.opacity = fade;
    jointMat.opacity = fade;
    haloMat.color.copy(col);
    haloMat.opacity = 0.9 * fade;
    headMat.color.copy(col);
    headMat.opacity = 0.35 * fade;
    BONES.forEach(([a, b], i) => {
      dir.subVectors(kp[b], kp[a]);
      const len = dir.length();
      mid.addVectors(kp[a], kp[b]).multiplyScalar(0.5);
      q.setFromUnitVectors(up, dir.normalize());
      m4.compose(mid, q, sc.set(1, len, 1));
      bones.setMatrixAt(i, m4);
    });
    bones.instanceMatrix.needsUpdate = true;
    kp.forEach((v, i) => {
      m4.compose(v, q.identity(), sc.set(1, 1, 1));
      joints.setMatrixAt(i, m4);
      haloPos.set([v.x, v.y, v.z], i * 3);
    });
    joints.instanceMatrix.needsUpdate = true;
    haloGeom.attributes.position.needsUpdate = true;
    // tête : au-dessus des oreilles, dans l'axe du corps
    head.position.addVectors(kp[3], kp[4]).multiplyScalar(0.5).lerp(kp[0], 0.35);
    // boîte englobante
    bb.setFromPoints(kp).expandByScalar(0.09);
    bb.getCenter(box.position);
    bb.getSize(box.scale);
    boxMat.color.copy(col);
    boxMat.opacity = 0.75 * fade;

    // alerte au sol
    const am = alarm.material as THREE.MeshBasicMaterial;
    am.opacity += ((confirmed ? 0.8 + 0.2 * Math.sin(t * 8) : 0) - am.opacity) * Math.min(1, dt * 6);
    alarm.position.set(worldX(p.x) + 0.8, 0.01, 0);
    alarm.scale.setScalar(1 + 0.12 * Math.sin(t * 4));

    // robot : suit la personne à distance, s'arrête net sur chute confirmée puis rattrape
    const stopped = confirmed;
    const want = dollyX(ct) - 1.55;
    if (ct < prevCt) robotX -= 2; // nouveau cycle : tout recule de 2 m, rien ne change à l'image
    prevCt = ct;
    if (!stopped) robotX += THREE.MathUtils.clamp(want - robotX, -0.9 * dt, 0.9 * dt);
    bot.g.position.set(robotX, 0, 1.55);
    bot.g.rotation.y = Math.atan2(1.55, worldX(p.x) - robotX);
    (bot.led.material as THREE.MeshBasicMaterial).color.set(stopped ? RED : CYAN);
    const lg = bot.ledGlow.material as THREE.SpriteMaterial;
    lg.color.set(stopped ? RED : CYAN);
    lg.opacity = stopped ? 0.6 + 0.4 * Math.sin(t * 10) : 0.7;

    // caméra embarquée : vise le torse
    bot.g.updateMatrixWorld();
    cam.position.copy(bot.eye).applyMatrix4(bot.g.matrixWorld);
    look.copy(kp[11]).add(kp[12]).multiplyScalar(0.5);
    look.y = Math.max(0.55, look.y * 0.8 + 0.25);
    cam.lookAt(look);
    cam.updateMatrixWorld();
    // cône de vision
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => tmp.set(x, y, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(2.8).add(cam.position).toArray());
    frPos.set(cam.position.toArray(), 0);
    corners.forEach((c, i) => frPos.set(c, (i + 1) * 3));
    fr.attributes.position.needsUpdate = true;
    const lp = frLines.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 4; i++) {
      lp.setXYZ(i * 2, cam.position.x, cam.position.y, cam.position.z);
      lp.setXYZ(i * 2 + 1, corners[i][0], corners[i][1], corners[i][2]);
      lp.setXYZ(8 + i * 2, corners[i][0], corners[i][1], corners[i][2]);
      const n = corners[(i + 1) % 4];
      lp.setXYZ(8 + i * 2 + 1, n[0], n[1], n[2]);
    }
    lp.needsUpdate = true;
    frMat.color.set(stopped ? RED : CYAN);

    // ---- HUD ----
    scores.forEach((s, i) => {
      const b = hud.bars[i].current;
      if (b) b.style.width = `${(s * 100).toFixed(1)}%`;
      const v = hud.vals[i].current;
      if (v) v.textContent = s.toFixed(2);
    });
    frames.forEach((f, i) => {
      const el = hud.frames[i].current;
      if (el) {
        el.style.background = f ? "rgba(248,113,113,0.25)" : "rgba(148,163,184,0.06)";
        el.style.borderColor = f ? "rgba(248,113,113,0.6)" : "rgba(148,163,184,0.15)";
        el.style.color = f ? "#fca5a5" : "#64748b";
      }
    });
    const st = hud.status.current;
    if (st) {
      const txt = confirmed ? "CHUTE CONFIRMÉE → arrêt du robot" : isFall ? "chute suspectée…" : "RAS · suivi en cours";
      if (st.textContent !== txt) st.textContent = txt;
      st.style.color = confirmed ? "#fca5a5" : isFall ? "#fcd34d" : "#6ee7b7";
      st.style.background = confirmed ? "rgba(248,113,113,0.16)" : isFall ? "rgba(251,191,36,0.1)" : "rgba(52,211,153,0.08)";
    }
    if (hud.clock.current) hud.clock.current.textContent = ct.toFixed(1);
    if (hud.speed.current) hud.speed.current.textContent = stopped ? "v = 0.00 m/s · ARRÊT" : "v = 0.42 m/s";
    // boîte YOLO dans l'incrustation : projection des 17 points par la caméra du robot
    const bx = hud.box.current;
    if (bx) {
      let x0 = 1;
      let y0 = 1;
      let x1 = -1;
      let y1 = -1;
      for (const v of kp) {
        tmp.copy(v).project(cam);
        x0 = Math.min(x0, tmp.x);
        x1 = Math.max(x1, tmp.x);
        y0 = Math.min(y0, tmp.y);
        y1 = Math.max(y1, tmp.y);
      }
      const pw = size.width * PIP.w;
      const ph = pw * 0.75;
      const pad = 0.06;
      const L = ((Math.max(-1, x0 - pad) + 1) / 2) * pw;
      const R = ((Math.min(1, x1 + pad) + 1) / 2) * pw;
      const T = ((1 - Math.min(1, y1 + pad)) / 2) * ph;
      const B = ((1 - Math.max(-1, y0 - pad)) / 2) * ph;
      bx.style.transform = `translate(${L.toFixed(1)}px, ${T.toFixed(1)}px)`;
      bx.style.width = `${Math.max(0, R - L).toFixed(1)}px`;
      bx.style.height = `${Math.max(0, B - T).toFixed(1)}px`;
      bx.style.borderColor = state;
      bx.style.opacity = String(fade);
      const lab = hud.boxLabel.current;
      if (lab) {
        lab.style.background = state;
        lab.textContent = `#1 personne ${(0.91 + 0.03 * Math.sin(t * 3)).toFixed(2)}`;
      }
    }
  }

  return { world, cam, update };
}

function Scene({ hud, reduced }: { hud: Hud; reduced: boolean }) {
  useStudioEnv(0.35);
  const parts = useMemo(() => build(), []);
  const center = useRef(new THREE.Vector2(0, 0));
  const ct = useRef(0);
  useFrame((state, delta) => {
    const dt = clampDt(delta);
    const t = state.clock.elapsedTime;
    ct.current = (ct.current + dt) % CYCLE;
    parts.update(ct.current, dt, t, hud, state.size);
    // caméra principale : plan large, légère dérive
    const sway = reduced ? 0 : Math.sin(t * 0.15) * 0.3;
    const cx = dollyX(ct.current);
    state.camera.position.set(cx - 0.5 + sway, 2.05, 5.3);
    state.camera.lookAt(cx, 0.75, 0.2);
    center.current.set(cx, 0.5);
    state.camera.layers.enable(1);
    // rendu en deux passes : vue principale, puis la caméra du robot dans l'incrustation
    const { gl, scene, camera, size } = state;
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.render(scene, camera);
    const pw = Math.round(size.width * PIP.w);
    const ph = Math.round(pw * 0.75);
    const px = Math.round(size.width * PIP.x);
    const py = Math.round(size.height - size.height * PIP.y - ph);
    gl.setScissorTest(true);
    gl.setScissor(px, py, pw, ph);
    gl.setViewport(px, py, pw, ph);
    parts.cam.aspect = pw / ph;
    parts.cam.updateProjectionMatrix();
    gl.render(scene, parts.cam);
    gl.setScissorTest(false);
  }, 1);

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 7, 14]} />
      <primitive object={parts.world} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0a0e17" roughness={0.9} />
      </mesh>
      <GroundGrid minor={0.25} major={1} fade={7} center={center} minorColor="#121a2a" majorColor="#1f2b42" />
    </>
  );
}

export default function Fall3D({ active, reduced }: Demo3DProps) {
  const hud = useRef<Hud>({
    bars: PROMPTS.map(() => ({ current: null })),
    vals: PROMPTS.map(() => ({ current: null })),
    frames: [0, 1, 2, 3].map(() => ({ current: null })),
    status: { current: null },
    box: { current: null },
    boxLabel: { current: null },
    clock: { current: null },
    speed: { current: null },
  }).current;

  return (
    <div className="relative w-full select-none">
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Canvas
          frameloop={active ? "always" : "never"}
          dpr={[1, 1.75]}
          shadows="percentage"
          camera={{ fov: 40, near: 0.1, far: 40, position: [0, 2, 5] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          aria-label="PV-CLIP en 3D : squelette YOLO11-Pose, caméra du robot et décision de chute"
        >
          <Scene hud={hud} reduced={reduced} />
        </Canvas>
        {/* incrustation : ce que voit la caméra du robot */}
        <div
          className="pointer-events-none absolute overflow-hidden rounded-md border border-white/15 shadow-lg shadow-black/50"
          style={{ left: `${PIP.x * 100}%`, top: `${PIP.y * 100}%`, width: `${PIP.w * 100}%`, aspectRatio: "4 / 3" }}
        >
          <div ref={hud.box} className="absolute top-0 left-0 border border-dashed">
            <span ref={hud.boxLabel} className="absolute -top-[15px] -left-px px-1 font-mono text-[8.5px] leading-[14px] font-semibold whitespace-nowrap text-ink-950" />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink-950/70 px-1.5 py-0.5 font-mono text-[8px] text-slate-400">
            <span>
              cam0 · t=<span ref={hud.clock}>0.0</span> s
            </span>
            <span className="text-emerald">
              ● <span className="hidden sm:inline">aucune image stockée</span>
              <span className="sm:hidden">0 image</span>
            </span>
          </div>
        </div>
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/10 bg-ink-950/80 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 backdrop-blur">
          Jetson Orin Nano · <span ref={hud.speed}>v = 0.42 m/s</span>
        </div>
      </div>

      {/* CLIP zero-shot et décision temporelle */}
      <div className="grid gap-3 border-t border-white/5 p-3 font-mono text-[10px] sm:grid-cols-[1.25fr_1fr] sm:gap-4">
        <div>
          <div className="text-[9px] tracking-widest text-slate-500 uppercase">CLIP zero-shot</div>
          {PROMPTS.map((pr, i) => (
            <div key={pr} className="mt-1.5">
              <div className="flex justify-between gap-2 text-slate-400">
                <span className="truncate">« {pr} »</span>
                <span ref={hud.vals[i]} className="text-white">
                  0.00
                </span>
              </div>
              <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-white/5">
                <div ref={hud.bars[i]} className="h-full rounded-full" style={{ width: "0%", background: [CYAN, AMBER, RED][i] }} />
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="text-[9px] tracking-widest text-slate-500 uppercase">Décision sur 4 trames</div>
          <div className="mt-1.5 grid grid-cols-4 gap-1">
            {[3, 2, 1, 0].map((k, i) => (
              <div key={k} ref={hud.frames[i]} className="rounded border py-1 text-center text-[9px]">
                t-{k}
              </div>
            ))}
          </div>
          <div ref={hud.status} className="mt-1.5 truncate rounded px-2 py-1 text-[9.5px] font-semibold">
            RAS · suivi en cours
          </div>
          <div className="mt-1 text-[9px] text-slate-500">
            FP32 &lt; 300 ms → TensorRT INT8 <span className="text-cyan">&lt; 120 ms</span>
          </div>
        </div>
      </div>
    </div>
  );
}
