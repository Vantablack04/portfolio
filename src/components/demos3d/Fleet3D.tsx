// Fleet Lab en 3D : un entrepôt, trois robots (le modèle Bumperbot, teinté par type) réglés avec
// les valeurs YAML du projet (vitesse, décharge, seuils), le tableau de bord /get_fleet_status
// et l'arrêt d'urgence diffusé sur /fleet_command, avec les vraies lignes de log des nœuds.
import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { OctagonX, Play } from "lucide-react";
import { LABEL, type PanelRobot, type Status } from "../demos/FleetDemo";
import type { Demo3DProps } from "../three/Lazy3D";
import { GroundGrid, Projector, Track, clampDt, glowTexture, rigBot, shadowTexture, useBumperbot, useStudioEnv, type BotRig, type Tag3D } from "../three/kit";

const BG = "#06080e";
const SCALE = 2.6; // le Bumperbot fait 16 cm : on le grossit pour l'entrepôt
const R_WHEEL = 0.033 * SCALE;
const TRACK = 0.17 * SCALE;
const CORRIDOR = 0.85;
const AISLES = [-2.8, -1.4, 0, 1.4, 2.8];
const LETTERS = ["A", "B", "C", "D", "E"];
const RACKS = [-2.1, -0.7, 0.7, 2.1];
const PADS: [number, number][] = [
  [-1.6, 2.35],
  [-0.4, 2.35],
  [0.8, 2.35],
];
const ESTOP_AT = new THREE.Vector3(2.75, 0, 2.35);
const STATUS_COLOR: Record<Status, string> = { executing: "#34d399", returning: "#fbbf24", charging: "#22d3ee", stopped: "#f43f5e" };

interface Bot extends PanelRobot {
  speed: number;
  drain: number;
  pad: number;
  x: number;
  z: number;
  th: number;
  v: number;
  w: number;
  phL: number;
  phR: number;
  path: [number, number][];
  wait: number;
  aisle: number;
}

const DESC: Record<string, (a: string) => string> = {
  scout: (a) => `inspection allée ${a}`,
  transporter: (a) => `transfert palette, allée ${a}`,
  cleaner: (a) => `nettoyage allée ${a}`,
};

// vitesses et décharges : scout_robot.yaml, transporter_robot.yaml, cleaner_robot.yaml
const mkBot = (id: string, type: string, color: string, speed: number, drain: number, low: number, battery: number, pad: number): Bot => ({
  id,
  type,
  color,
  speed: speed * 0.3,
  drain,
  low,
  battery,
  status: "executing",
  tasks: 0,
  pad,
  x: PADS[pad][0],
  z: PADS[pad][1],
  th: Math.PI / 2,
  v: 0,
  w: 0,
  phL: 0,
  phR: 0,
  path: [],
  wait: 0.4 + pad * 0.5,
  aisle: 0,
});

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Toujours par le couloir principal : les allées ne se croisent jamais ailleurs. */
function route(b: Bot, tx: number, tz: number): [number, number][] {
  if (Math.abs(b.x - tx) < 0.05) return [[tx, tz]];
  return [
    [b.x, CORRIDOR],
    [tx, CORRIDOR],
    [tx, tz],
  ];
}

function newTask(b: Bot, log: (l: string) => void) {
  let a = Math.floor(Math.random() * AISLES.length);
  if (a === b.aisle) a = (a + 2) % AISLES.length;
  b.aisle = a;
  b.path = route(b, AISLES[a], -0.35 - Math.random() * 1.75);
  b.status = "executing";
  log(`[robot_${b.id}]: 📋 Starting task: ${DESC[b.type](LETTERS[a])}`);
}

function stepBot(b: Bot, dt: number, estop: boolean, log: (l: string) => void) {
  if (estop) {
    if (b.status !== "stopped") b.status = "stopped";
    b.v = Math.max(0, b.v - 5 * dt);
    b.w = 0;
  } else {
    if (b.status === "stopped") {
      // reprise : retour à la charge si besoin, sinon nouvelle mission
      if (b.battery < b.low) {
        b.status = "returning";
        b.path = route(b, ...PADS[b.pad]);
      } else newTask(b, log);
    }
    if (b.status === "charging") {
      b.battery = Math.min(100, b.battery + 14 * dt);
      if (b.battery >= 99.5) newTask(b, log);
    } else if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0 && !b.path.length) newTask(b, log);
    } else if (b.path.length) {
      const [tx, tz] = b.path[0];
      const dx = tx - b.x;
      const dz = tz - b.z;
      if (Math.hypot(dx, dz) < 0.06) {
        b.path.shift();
        if (!b.path.length) {
          if (b.status === "returning") {
            b.status = "charging";
            log(`[robot_${b.id}]: 🔌 Starting to charge`);
          } else {
            b.tasks++;
            log(`[robot_${b.id}]: ✅ Task completed! Total: ${b.tasks}`);
            if (b.battery < b.low) {
              b.status = "returning";
              b.path = route(b, ...PADS[b.pad]);
            } else b.wait = 0.9;
          }
        }
      } else {
        const err = wrap(Math.atan2(-dz, dx) - b.th);
        b.w = THREE.MathUtils.clamp(err * 6, -4, 4);
        const vd = b.speed * Math.max(0, Math.cos(err)) ** 3;
        b.v += THREE.MathUtils.clamp(vd - b.v, -2.5 * dt, 1.4 * dt);
      }
    } else b.v = Math.max(0, b.v - 2.5 * dt);
    if (b.status === "executing" && b.battery < b.low) {
      b.status = "returning";
      b.path = route(b, ...PADS[b.pad]);
      log(`[fleet_monitor]: ⚠️  ${b.id}: Low battery (${b.battery.toFixed(1)}%)`);
    }
  }
  if (!b.path.length || estop) b.w *= Math.exp(-dt * 8);
  b.th += b.w * dt;
  b.x += b.v * Math.cos(b.th) * dt;
  b.z -= b.v * Math.sin(b.th) * dt;
  if (b.v > 0.02) b.battery = Math.max(0, b.battery - b.drain * 2.2 * dt);
  // roues : modèle différentiel, comme simple_controller.py
  b.phR += ((b.v + (b.w * TRACK) / 2) / R_WHEEL) * dt;
  b.phL += ((b.v - (b.w * TRACK) / 2) / R_WHEEL) * dt;
}

/* ───────────── décor ───────────── */

function padTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.strokeStyle = "white";
  g.lineWidth = 5;
  g.beginPath();
  g.roundRect(10, 10, 108, 108, 18);
  g.stroke();
  g.globalAlpha = 0.9;
  g.fillStyle = "white";
  g.beginPath();
  for (const [x, y] of [
    [70, 26],
    [46, 70],
    [62, 70],
    [56, 102],
    [84, 56],
    [67, 56],
  ])
    g.lineTo(x, y);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildWarehouse() {
  const g = new THREE.Group();
  const frameMat = new THREE.LineBasicMaterial({ color: "#475569", transparent: true, opacity: 0.75 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: "#111827", metalness: 0.4, roughness: 0.55 });
  const frameGeom = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.55, 1.1, 2.3));
  const shelfGeom = new THREE.BoxGeometry(0.55, 0.025, 2.3);
  const boxGeom = new THREE.BoxGeometry(1, 1, 1);
  const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.05 });
  const slots: THREE.Matrix4[] = [];
  const cols: THREE.Color[] = [];
  const palette = ["#1e293b", "#273449", "#334155", "#3f4b5e", "#7c5a33", "#8a6a3f"];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (const x of RACKS) {
    const frame = new THREE.LineSegments(frameGeom, frameMat);
    frame.position.set(x, 0.55, -1.15);
    g.add(frame);
    for (const y of [0.04, 0.42, 0.8]) {
      const sh = new THREE.Mesh(shelfGeom, shelfMat);
      sh.position.set(x, y, -1.15);
      sh.castShadow = sh.receiveShadow = true;
      g.add(sh);
      for (let zz = -2.2; zz < -0.15; zz += 0.46) {
        if (rnd() < 0.25) continue;
        const h = 0.18 + rnd() * 0.14;
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(x + (rnd() - 0.5) * 0.06, y + 0.0125 + h / 2, zz + 0.2),
          new THREE.Quaternion(),
          new THREE.Vector3(0.42, h, 0.32 + rnd() * 0.08),
        );
        slots.push(m);
        cols.push(new THREE.Color(palette[Math.floor(rnd() * palette.length)]));
      }
    }
  }
  const boxes = new THREE.InstancedMesh(boxGeom, boxMat, slots.length);
  slots.forEach((m, i) => {
    boxes.setMatrixAt(i, m);
    boxes.setColorAt(i, cols[i]);
  });
  boxes.castShadow = boxes.receiveShadow = true;
  g.add(boxes);

  // marquage au sol du couloir principal
  const tape = new THREE.LineDashedMaterial({ color: "#fbbf24", dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0.45 });
  for (const z of [0.4, 1.3]) {
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.3, 0.003, z), new THREE.Vector3(3.3, 0.003, z)]), tape);
    l.computeLineDistances();
    g.add(l);
  }
  // bornes de charge
  const pt = padTexture();
  const pads = PADS.map(([x, z]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.66), new THREE.MeshBasicMaterial({ map: pt, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, z);
    g.add(m);
    return m;
  });
  // nœud emergency_stop : une borne avec un gyrophare
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.7, 16), new THREE.MeshStandardMaterial({ color: "#1f2937", metalness: 0.6, roughness: 0.4 }));
  pole.position.set(ESTOP_AT.x, 0.35, ESTOP_AT.z);
  pole.castShadow = true;
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshBasicMaterial({ color: "#7f1d1d", toneMapped: false }));
  lamp.position.set(ESTOP_AT.x, 0.76, ESTOP_AT.z);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: "#f43f5e", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  lampGlow.scale.setScalar(0.9);
  lampGlow.position.copy(lamp.position);
  g.add(pole, lamp, lampGlow);
  return { group: g, pads, lamp, lampGlow };
}

function shockRing() {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.82, 1, 160),
    new THREE.MeshBasicMaterial({ color: "#f43f5e", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(ESTOP_AT.x, 0.01, ESTOP_AT.z);
  m.visible = false;
  return m;
}

interface BotView {
  group: THREE.Group;
  rig: BotRig;
  beacon: THREE.Mesh;
  beaconGlow: THREE.Sprite;
  glow: THREE.Mesh;
  extra: THREE.Object3D;
  track: Track;
}

function buildBot(src: THREE.Object3D, b: Bot): BotView {
  const shell = { scout: "#cffafe", transporter: "#ede9fe", cleaner: "#fce7f3" }[b.type] ?? "#e2e8f0";
  const rig = rigBot(src, { shell, shadows: true });
  const group = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(SCALE);
  body.add(rig.root);
  group.add(body);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.8 }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.005;
  const glow = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.34, 64),
    new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.006;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: "#34d399", toneMapped: false }));
  beacon.position.set(-0.08, 0.33, 0);
  const beaconGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: "#34d399", blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 }));
  beaconGlow.scale.setScalar(0.32);
  beaconGlow.position.copy(beacon.position);
  group.add(blob, glow, beacon, beaconGlow);

  // signe distinctif par type
  let extra: THREE.Object3D;
  if (b.type === "transporter") {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.3), new THREE.MeshStandardMaterial({ color: "#a47c4b", roughness: 0.9 }));
    crate.position.set(0.02, 0.4, 0);
    crate.castShadow = true;
    extra = crate;
  } else if (b.type === "scout") {
    const lidar = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.008, 8, 64),
      new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.9, toneMapped: false }),
    );
    lidar.rotation.x = Math.PI / 2;
    lidar.position.set(0.02, 0.36, 0);
    extra = lidar;
  } else {
    const brush = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.14, 48, 1, 0, Math.PI * 1.6),
      new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
    );
    brush.rotation.x = -Math.PI / 2;
    brush.position.set(0.24, 0.008, 0);
    extra = brush;
  }
  group.add(extra);
  const track = new Track(b.color, 160, 0.05, 0.05, 0.003);
  return { group, rig, beacon, beaconGlow, glow, extra, track };
}

/* ───────────── scène ───────────── */

interface Refs {
  tags: RefObject<HTMLDivElement | null>[];
  bars: RefObject<HTMLDivElement | null>[];
}

function Scene({ bots, estop, shockAt, refs, reduced }: { bots: RefObject<Bot[]>; estop: RefObject<boolean>; shockAt: RefObject<number>; refs: Refs; reduced: boolean }) {
  const gltf = useBumperbot();
  useStudioEnv(0.4);
  const log = useLogSink();
  const world = useMemo(() => {
    const wh = buildWarehouse();
    const views = bots.current.map((b) => buildBot(gltf.scene, b));
    const shocks = [shockRing(), shockRing()];
    const key = new THREE.DirectionalLight("#ffffff", 1.9);
    key.position.set(3.5, 7, 4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0005;
    const alarm = new THREE.PointLight("#f43f5e", 0, 9, 1.4);
    alarm.position.set(0, 2.2, 0.6);
    const g = new THREE.Group();
    g.add(wh.group, ...views.map((v) => v.group), ...views.map((v) => v.track.mesh), ...shocks, key, key.target, alarm, new THREE.HemisphereLight("#cbd5e1", "#0b1020", 0.45));
    const rim = new THREE.DirectionalLight("#22d3ee", 0.7);
    rim.position.set(-5, 3, -4);
    g.add(rim);
    return { g, wh, views, shocks, alarm };
  }, [gltf, bots]);

  const tags = useRef<Tag3D[]>([]);
  useEffect(() => {
    tags.current = [
      ...world.views.map((v, i) => ({ el: refs.tags[i], obj: v.group, at: new THREE.Vector3(0, 0.62, 0) })),
      ...AISLES.map((x, i) => ({ el: refs.tags[3 + i], at: new THREE.Vector3(x, 0.02, 0.18) })),
      { el: refs.tags[8], at: new THREE.Vector3(-0.4, 0.02, 2.85) },
      { el: refs.tags[9], at: new THREE.Vector3(ESTOP_AT.x, 1.05, ESTOP_AT.z) },
    ];
  }, [world, refs]);

  const look = useMemo(() => new THREE.Vector3(0.3, 0, 0.95), []);
  const pointer = useRef({ x: 0, y: 0 });
  const centerRef = useRef(new THREE.Vector2(0, 0.2));

  useFrame((state, delta) => {
    const dt = clampDt(delta);
    const t = state.clock.elapsedTime;
    const stop = estop.current;
    pointer.current.x += (state.pointer.x - pointer.current.x) * Math.min(1, dt * 2);
    pointer.current.y += (state.pointer.y - pointer.current.y) * Math.min(1, dt * 2);
    const az = 0.6 + (reduced ? 0 : 0.1 * Math.sin(t * 0.11)) + pointer.current.x * 0.08;
    const el = 0.9 + pointer.current.y * 0.04;
    const dist = 14.4;
    state.camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist);
    state.camera.lookAt(look);

    bots.current.forEach((b, i) => {
      stepBot(b, dt, stop, log);
      const v = world.views[i];
      v.group.position.set(b.x, 0, b.z);
      v.group.rotation.y = b.th;
      v.rig.wheelL.rotation.y = b.phL;
      v.rig.wheelR.rotation.y = b.phR;
      const col = STATUS_COLOR[b.status];
      const blink = b.status === "stopped" ? (Math.sin(t * 12) > 0 ? 1 : 0.15) : b.status === "charging" ? 0.55 + 0.45 * Math.sin(t * 4) : 1;
      (v.beacon.material as THREE.MeshBasicMaterial).color.set(col).multiplyScalar(0.4 + 0.6 * blink);
      const gm = v.beaconGlow.material as THREE.SpriteMaterial;
      gm.color.set(col);
      gm.opacity = 0.85 * blink;
      (v.glow.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.min(0.5, b.v);
      if (b.type === "scout") v.extra.rotation.z += dt * (stop ? 0.5 : 5);
      if (b.type === "cleaner") v.extra.rotation.z += dt * (b.v > 0.02 ? 9 : 0.6);
      if (b.type === "transporter") v.extra.visible = b.status === "executing" || (b.status === "stopped" && b.path.length > 0);
      v.track.push(b.x, b.z, Math.sin(b.th), Math.cos(b.th));
      // barre de batterie dans l'étiquette
      const bar = refs.bars[i].current;
      if (bar) {
        bar.style.width = `${b.battery.toFixed(1)}%`;
        bar.style.background = b.battery < b.low ? "#fb7185" : b.battery < 60 ? "#fbbf24" : "#34d399";
      }
    });
    // bornes : celle d'un robot en charge pulse
    world.wh.pads.forEach((p, i) => {
      const b = bots.current.find((r) => r.pad === i);
      const m = p.material as THREE.MeshBasicMaterial;
      m.color.set(b?.color ?? "#94a3b8");
      m.opacity = b?.status === "charging" ? 0.5 + 0.35 * Math.sin(t * 4) : 0.28;
    });
    // arrêt d'urgence : onde de choc, gyrophare, lumière rouge
    world.shocks.forEach((s, k) => {
      const age = (performance.now() / 1000 - shockAt.current - k * 0.35) / 1.9;
      s.visible = age >= 0 && age < 1;
      if (s.visible) {
        s.scale.setScalar(0.15 + Math.sqrt(age) * 7);
        (s.material as THREE.MeshBasicMaterial).opacity = (1 - age) * (k ? 0.6 : 1);
      }
    });
    const flash = stop ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    world.alarm.intensity = THREE.MathUtils.lerp(world.alarm.intensity, stop ? 6 + 10 * flash : 0, Math.min(1, dt * 6));
    (world.wh.lamp.material as THREE.MeshBasicMaterial).color.set(stop ? "#f43f5e" : "#7f1d1d").multiplyScalar(stop ? 0.5 + flash : 1);
    (world.wh.lampGlow.material as THREE.SpriteMaterial).opacity = stop ? 0.4 + 0.6 * flash : 0;
  });

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 13, 22]} />
      <primitive object={world.g} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0a0d15" roughness={0.92} />
      </mesh>
      <GroundGrid minor={0.25} major={1} fade={8} center={centerRef} minorColor="#172033" majorColor="#26334a" />
      <Projector tags={tags} />
    </>
  );
}

/* ───────────── journal (lignes de log réelles des nœuds) ───────────── */

let sink: ((l: string) => void) | null = null;
const useLogSink = () => useCallback((l: string) => sink?.(l), []);

export default function Fleet3D({ active, reduced }: Demo3DProps) {
  const bots = useRef<Bot[]>([
    mkBot("alpha", "scout", "#22d3ee", 3.5, 0.8, 35, 95, 0),
    mkBot("beta", "transporter", "#a78bfa", 1.5, 1.2, 40, 100, 1),
    mkBot("gamma", "cleaner", "#f472b6", 1.0, 0.6, 30, 70, 2),
  ]);
  const estopRef = useRef(false);
  const shockAt = useRef(-100);
  const [estop, setEstop] = useState(false);
  const [snap, setSnap] = useState<PanelRobot[]>(() => bots.current.map((b) => ({ ...b })));
  const [log, setLog] = useState<string[]>(["[robot_alpha]: 🤖 Robot alpha (scout) initialized!", "[robot_beta]: 🤖 Robot beta (transporter) initialized!", "[robot_gamma]: 🤖 Robot gamma (cleaner) initialized!", "[fleet_monitor]: ⏳ Waiting for robots to report..."]);
  const refs = useRef<Refs>({
    tags: Array.from({ length: 10 }, () => ({ current: null })),
    bars: Array.from({ length: 3 }, () => ({ current: null })),
  }).current;

  useEffect(() => {
    sink = (l) => setLog((prev) => [...prev, l].slice(-4));
    return () => {
      sink = null;
    };
  }, []);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setSnap(bots.current.map((b) => ({ ...b }))), 250);
    const mon = setInterval(() => {
      const B = bots.current;
      const avg = B.reduce((s, b) => s + b.battery, 0) / B.length;
      const op = B.filter((b) => b.status !== "stopped").length;
      const onTask = B.filter((b) => b.status === "executing").length;
      const ch = B.filter((b) => b.status === "charging").length;
      sink?.(`[fleet_monitor]: 📊 Fleet: ${B.length} robots | ✅ ${op} operational | 🔧 ${onTask} on task | 🔌 ${ch} charging | 🔋 ${avg.toFixed(1)}% avg battery`);
    }, 6000);
    return () => {
      clearInterval(id);
      clearInterval(mon);
    };
  }, [active]);

  const toggle = () => {
    const next = !estopRef.current;
    estopRef.current = next;
    setEstop(next);
    if (next) {
      shockAt.current = performance.now() / 1000;
      sink?.("[emergency_stop]: 🚨 EMERGENCY STOP SENT TO ALL ROBOTS (3 abonné(s))");
      // chaque robot reçoit /fleet_command quelques millisecondes plus tard
      bots.current.forEach((b, i) => setTimeout(() => sink?.(`[robot_${b.id}]: 🛑 Stopping all motion`), 140 * (i + 1)));
    }
  };

  const tag = "pointer-events-none absolute top-0 left-0 whitespace-nowrap font-mono opacity-0";
  const avg = snap.reduce((s, r) => s + r.battery, 0) / snap.length;
  return (
    <div>
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <Canvas
          frameloop={active ? "always" : "never"}
          dpr={[1, 1.75]}
          shadows="percentage"
          camera={{ fov: 30, near: 0.5, far: 40, position: [6, 8, 8] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          aria-label="Entrepôt 3D : trois robots en mission et arrêt d'urgence"
        >
          <Scene bots={bots} estop={estopRef} shockAt={shockAt} refs={refs} reduced={reduced} />
        </Canvas>
        {bots.current.map((b, i) => (
          <div key={b.id} ref={refs.tags[i]} className={`${tag} rounded-md border border-white/10 bg-ink-950/70 px-1.5 py-1 text-[9.5px] text-white`}>
            <div className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: b.color }} />
              {b.id}
            </div>
            <div className="mt-0.5 h-[3px] w-12 overflow-hidden rounded-full bg-white/10">
              <div ref={refs.bars[i]} className="h-full rounded-full" style={{ width: `${b.battery}%` }} />
            </div>
          </div>
        ))}
        {LETTERS.map((l, i) => (
          <div key={l} ref={refs.tags[3 + i]} className={`${tag} text-[10px] text-slate-500`}>
            allée {l}
          </div>
        ))}
        <div ref={refs.tags[8]} className={`${tag} text-[10px] text-slate-500`}>
          zone de charge
        </div>
        <div ref={refs.tags[9]} className={`${tag} text-[9.5px] ${estop ? "text-rose-400" : "text-slate-500"}`}>
          /emergency_stop
        </div>
        {estop && <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(244,63,94,0.4)]" />}

        {/* le gros bouton rouge */}
        <button
          onClick={toggle}
          aria-pressed={estop}
          className={`group absolute top-3 right-3 flex items-center gap-2 rounded-full border py-1.5 pr-3 pl-1.5 font-mono text-[10px] font-semibold tracking-wider uppercase backdrop-blur transition ${
            estop ? "border-emerald/40 bg-emerald/15 text-emerald hover:bg-emerald/25" : "border-rose-400/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
          }`}
        >
          <span
            className={`grid h-7 w-7 place-items-center rounded-full shadow-lg transition group-active:scale-90 ${
              estop ? "bg-emerald text-ink-950 shadow-emerald/40" : "bg-rose-500 text-white shadow-rose-500/50"
            }`}
          >
            {estop ? <Play size={13} /> : <OctagonX size={14} />}
          </span>
          {estop ? "Reprendre" : "Arrêt d'urgence"}
        </button>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 space-y-0.5 rounded-lg bg-ink-950/80 px-3 py-2 font-mono text-[9.5px] text-slate-400 backdrop-blur">
          {log.map((l, i) => (
            <div
              key={`${i}-${l}`}
              className={`truncate ${i < log.length - 2 ? "hidden sm:block" : ""} ${i === log.length - 1 ? (l.includes("🛑") || l.includes("🚨") ? "text-rose-400" : "text-cyan") : "opacity-60"}`}
            >
              {l}
            </div>
          ))}
        </div>
      </div>

      {/* /get_fleet_status, en bandeau */}
      <div className="border-t border-white/5 p-3 font-mono text-[10px]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-slate-500">
          <span className="tracking-widest uppercase">/get_fleet_status</span>
          <span>
            <span className="text-white">{snap.length}</span> robots · <span className="text-white">{snap.filter((r) => r.status === "executing").length}</span> en mission · batterie moy.{" "}
            <span className="text-white">{avg.toFixed(0)} %</span>
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {snap.map((r) => (
            <div key={r.id} className="min-w-0 rounded-lg border border-white/5 bg-white/[0.02] p-2">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-1">
                <span className="flex min-w-0 items-center gap-1.5 truncate text-white" title={r.type}>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: r.color }} />
                  {r.id}
                </span>
                <span className="shrink-0 truncate text-[9px]" style={{ color: STATUS_COLOR[r.status] }}>
                  {LABEL[r.status]}
                </span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/5">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${r.battery}%`, background: r.battery < r.low ? "#fb7185" : r.battery < 60 ? "#fbbf24" : "#34d399" }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[9px] text-slate-500">
                <span>{r.battery.toFixed(0)} %</span>
                <span>
                  {r.tasks} tâche{r.tasks > 1 ? "s" : ""}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
