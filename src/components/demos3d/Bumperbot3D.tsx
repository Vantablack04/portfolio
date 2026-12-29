// Bumperbot en 3D : le vrai modèle (maillages STL du dépôt, assemblés selon l'URDF), piloté par
// la cinématique différentielle de simple_controller.py (r = 0,033 m, d = 0,17 m).
// On voit ce que le contrôleur calcule : la vitesse de chaque roue, les deux traces au sol et
// le centre instantané de rotation (CIR).
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { Demo3DProps } from "../three/Lazy3D";
import { GroundGrid, Projector, Track, clampDt, glowTexture, makeAxes, rigBot, shadowTexture, useBumperbot, useStudioEnv, type BotRig, type Tag3D } from "../three/kit";

const R = 0.033; // rayon des roues (m)
const D = 0.17; // entraxe (m)
const V_MAX = 0.24;
const W_MAX = 2.4;
const ACC_V = 0.55;
const ACC_W = 6;
const PINK = "#f472b6";
const CYAN = "#22d3ee";
const AMBER = "#fbbf24";
const BG = "#06080e";

interface Sim {
  x: number;
  y: number;
  th: number;
  v: number;
  w: number;
  wl: number;
  wr: number;
  phL: number;
  phR: number;
  goal: [number, number] | null;
  manual: boolean;
  wait: number;
  az: number;
  clickAt: number;
}

const newSim = (): Sim => ({ x: 0, y: 0, th: 0.5, v: 0, w: 0, wl: 0, wr: 0, phL: 0, phR: 0, goal: null, manual: false, wait: 0.5, az: 0.85, clickAt: -10 });

function nextGoal(s: Sim): [number, number] {
  for (let k = 0; k < 24; k++) {
    const a = s.th + (Math.random() - 0.5) * 3.6;
    const d = 0.28 + Math.random() * 0.42;
    const gx = s.x + d * Math.cos(a);
    const gy = s.y + d * Math.sin(a);
    if (Math.hypot(gx, gy) < 1.1) return [gx, gy];
  }
  const a = Math.atan2(-s.y, -s.x);
  return [s.x + 0.45 * Math.cos(a), s.y + 0.45 * Math.sin(a)];
}

/** Contrôleur « aller au but » → (v, ω) → roues (modèle inverse) → pose (modèle direct). */
function step(s: Sim, dt: number) {
  let vd = 0;
  let wd = 0;
  if (s.goal) {
    const dx = s.goal[0] - s.x;
    const dy = s.goal[1] - s.y;
    const rho = Math.hypot(dx, dy);
    const err = Math.atan2(dy, dx) - s.th;
    const alpha = Math.atan2(Math.sin(err), Math.cos(err));
    if (rho < 0.012) {
      s.goal = null;
      s.wait = s.manual ? 3.2 : 0.8;
    } else {
      vd = Math.min(V_MAX, 0.9 * rho) * Math.max(0, Math.cos(alpha)) ** 2;
      wd = THREE.MathUtils.clamp(3.4 * alpha, -W_MAX, W_MAX);
    }
  } else if ((s.wait -= dt) <= 0) {
    s.manual = false;
    s.goal = nextGoal(s);
  }
  s.v += THREE.MathUtils.clamp(vd - s.v, -ACC_V * dt, ACC_V * dt);
  s.w += THREE.MathUtils.clamp(wd - s.w, -ACC_W * dt, ACC_W * dt);
  // simple_controller.py : [ω_R, ω_L] = M⁻¹ · [v, ω]
  s.wr = (s.v + (s.w * D) / 2) / R;
  s.wl = (s.v - (s.w * D) / 2) / R;
  // et retour : la pose n'est intégrée qu'à partir des vitesses des roues
  const v = (R * (s.wr + s.wl)) / 2;
  const w = (R * (s.wr - s.wl)) / D;
  s.th += w * dt;
  s.x += v * Math.cos(s.th) * dt;
  s.y += v * Math.sin(s.th) * dt;
  s.phL += s.wl * dt;
  s.phR += s.wr * dt;
}

/* ───────────── anneau « vitesse de roue » : des tirets qui tournent à la vitesse réelle ───────────── */

function wheelRing(color: string) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uPhase: { value: 0 }, uAmp: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uPhase; uniform float uAmp; varying vec2 vP;
      void main() {
        float a = atan(vP.y, vP.x) / 6.2831853 + 0.5;
        float s = fract(a * 10.0 + uPhase);
        float dash = smoothstep(0.0, 0.1, s) * (1.0 - smoothstep(0.42, 0.58, s));
        float alpha = (0.1 + 0.9 * dash) * (0.3 + 0.7 * uAmp);
        gl_FragColor = vec4(uColor * (0.7 + 1.3 * dash), alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.RingGeometry(0.019, 0.03, 72), mat);
  m.rotation.x = Math.PI / 2; // plan de la roue (x, z) du repère ROS
  m.renderOrder = 5;
  return m;
}

/* ───────────── construction de la scène ───────────── */

function build(src: THREE.Object3D) {
  const made: (THREE.BufferGeometry | THREE.Material)[] = [];
  const keep = <T extends THREE.BufferGeometry | THREE.Material>(x: T) => (made.push(x), x);
  const world = new THREE.Group();

  // lumières
  const hemi = new THREE.HemisphereLight("#cbd5e1", "#0b1020", 0.35);
  const key = new THREE.DirectionalLight("#ffffff", 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -0.35, right: 0.35, top: 0.35, bottom: -0.35, near: 0.05, far: 2.5 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.002;
  key.shadow.camera.updateProjectionMatrix();
  const rim = new THREE.DirectionalLight(PINK, 2.0);
  const fill = new THREE.DirectionalLight(CYAN, 1.0);
  world.add(hemi, key, key.target, rim, rim.target, fill, fill.target);

  // robot
  const rig: BotRig = rigBot(src, { shadows: true });
  const robot = new THREE.Group();
  robot.add(rig.root);
  const blob = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.3, 0.3)), keep(new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.85 })));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.0008;
  const halo = new THREE.Mesh(keep(new THREE.RingGeometry(0.118, 0.121, 96)), keep(new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.28, toneMapped: false })));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.001;
  robot.add(blob, halo);
  // repères TF (comme dans RViz) : base_link et les deux roues, qui tournent avec elles
  const tfBase = makeAxes(0.07);
  tfBase.position.z = 0.012;
  rig.base.add(tfBase);
  rig.wheelL.add(makeAxes(0.032));
  rig.wheelR.add(makeAxes(0.032));
  const ringL = wheelRing(CYAN);
  const ringR = wheelRing(PINK);
  ringL.position.set(0, 0.0701 + 0.0135, 0);
  ringR.position.set(0, -0.0701 - 0.0135, 0);
  rig.base.add(ringL, ringR);
  world.add(robot);
  // reflet sur un sol légèrement brillant : un second robot en miroir, sous le sol translucide
  const mirrorRig = rigBot(src, { shell: "#94a3b8" });
  const mirror = new THREE.Group();
  mirror.add(mirrorRig.root);
  mirror.scale.y = -1;
  world.add(mirror);

  // traces des deux roues
  const trackL = new Track(CYAN);
  const trackR = new Track(PINK);
  world.add(trackL.mesh, trackR.mesh);

  // centre instantané de rotation
  const icr = new THREE.Group();
  const amberLine = keep(new THREE.LineDashedMaterial({ color: AMBER, dashSize: 0.016, gapSize: 0.012, transparent: true, opacity: 0.55, toneMapped: false }));
  const circleGeom = keep(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 161 }, (_, i) => new THREE.Vector3(Math.cos((i / 160) * Math.PI * 2), 0, Math.sin((i / 160) * Math.PI * 2)))));
  const circleMat = keep(new THREE.LineDashedMaterial({ color: AMBER, dashSize: 0.02, gapSize: 0.016, transparent: true, opacity: 0.32, toneMapped: false }));
  const circle = new THREE.Line(circleGeom, circleMat);
  circle.computeLineDistances();
  circle.position.y = 0.0015;
  const axleGeom = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]));
  const axle = new THREE.Line(axleGeom, amberLine);
  axle.frustumCulled = false;
  const icrDot = new THREE.Mesh(keep(new THREE.RingGeometry(0.007, 0.011, 32)), keep(new THREE.MeshBasicMaterial({ color: AMBER, toneMapped: false, transparent: true })));
  icrDot.rotation.x = -Math.PI / 2;
  icrDot.position.y = 0.002;
  icr.add(circle, axle, icrDot);
  world.add(icr);

  // objectif
  const goal = new THREE.Group();
  const goalRing = new THREE.Mesh(keep(new THREE.RingGeometry(0.026, 0.031, 64)), keep(new THREE.MeshBasicMaterial({ color: PINK, transparent: true, toneMapped: false })));
  goalRing.rotation.x = -Math.PI / 2;
  const goalDot = new THREE.Mesh(keep(new THREE.CircleGeometry(0.008, 24)), keep(new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false })));
  goalDot.rotation.x = -Math.PI / 2;
  const beam = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTexture(), color: PINK, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
  beam.scale.set(0.03, 0.2, 1);
  beam.position.y = 0.08;
  const ripple = new THREE.Mesh(keep(new THREE.RingGeometry(0.03, 0.034, 64)), keep(new THREE.MeshBasicMaterial({ color: PINK, transparent: true, toneMapped: false })));
  ripple.rotation.x = -Math.PI / 2;
  goal.add(goalRing, goalDot, beam, ripple);
  goal.position.y = 0.0016;
  world.add(goal);
  const toGoalGeom = keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]));
  const toGoal = new THREE.Line(toGoalGeom, keep(new THREE.LineDashedMaterial({ color: PINK, dashSize: 0.012, gapSize: 0.01, transparent: true, opacity: 0.4, toneMapped: false })));
  toGoal.frustumCulled = false;
  world.add(toGoal);

  const icrPos = new THREE.Vector3();
  const goalPos = new THREE.Vector3();
  const state = { icrVisible: false };

  function update(s: Sim, dt: number, t: number, target: THREE.Vector3) {
    robot.position.set(s.x, 0, -s.y);
    robot.rotation.y = s.th;
    mirror.position.copy(robot.position);
    mirror.rotation.y = s.th;
    rig.wheelL.rotation.y = mirrorRig.wheelL.rotation.y = s.phL;
    rig.wheelR.rotation.y = mirrorRig.wheelR.rotation.y = s.phR;
    for (const [ring, w] of [
      [ringL, s.wl],
      [ringR, s.wr],
    ] as const) {
      const u = (ring.material as THREE.ShaderMaterial).uniforms;
      u.uPhase.value += (w * dt * 10) / (Math.PI * 2);
      u.uAmp.value = Math.min(1, Math.abs(w) / 7.5);
    }
    // contacts des roues au sol : gauche = +y (ROS) → monde (−sin θ, 0, −cos θ)
    const nx = -Math.sin(s.th);
    const nz = -Math.cos(s.th);
    trackL.push(s.x + nx * (D / 2), -s.y + nz * (D / 2), nx, nz);
    trackR.push(s.x - nx * (D / 2), -s.y - nz * (D / 2), nx, nz);

    // CIR : sur l'axe des roues, à R = v / ω du centre
    const showIcr = Math.abs(s.w) > 0.15 && Math.abs(s.v / s.w) < 1.4;
    state.icrVisible = showIcr;
    icr.visible = showIcr;
    if (showIcr) {
      const rc = s.v / s.w;
      icrPos.set(s.x + nx * rc, 0.002, -s.y + nz * rc);
      icrDot.position.set(icrPos.x, 0.002, icrPos.z);
      const r = Math.max(0.001, Math.abs(rc));
      circle.position.set(icrPos.x, 0.0015, icrPos.z);
      circle.scale.set(r, 1, r);
      circleMat.scale = r;
      circle.visible = r > 0.02;
      const p = axleGeom.attributes.position as THREE.BufferAttribute;
      p.setXYZ(0, s.x, 0.002, -s.y);
      p.setXYZ(1, icrPos.x, 0.002, icrPos.z);
      p.needsUpdate = true;
      axle.computeLineDistances();
    }

    // objectif
    goal.visible = !!s.goal;
    toGoal.visible = !!s.goal;
    if (s.goal) {
      goal.position.set(s.goal[0], 0.0016, -s.goal[1]);
      goalPos.set(s.goal[0], 0.03, -s.goal[1]);
      const pulse = 1 + 0.12 * Math.sin(t * 5);
      goalRing.scale.setScalar(pulse);
      (beam.material as THREE.SpriteMaterial).opacity = 0.55 + 0.25 * Math.sin(t * 3);
      const p = toGoalGeom.attributes.position as THREE.BufferAttribute;
      p.setXYZ(0, s.x, 0.0016, -s.y);
      p.setXYZ(1, s.goal[0], 0.0016, -s.goal[1]);
      p.needsUpdate = true;
      toGoal.computeLineDistances();
    }
    const k = (t - s.clickAt) / 0.7;
    ripple.visible = k >= 0 && k < 1;
    if (ripple.visible) {
      ripple.scale.setScalar(1 + 4 * k);
      (ripple.material as THREE.MeshBasicMaterial).opacity = 1 - k;
    }

    // les lumières suivent le robot (ombre nette, petite caméra d'ombre)
    key.position.set(target.x + 0.35, 0.75, target.z + 0.28);
    key.target.position.copy(target);
    rim.position.set(target.x - 0.6, 0.3, target.z - 0.5);
    rim.target.position.copy(target);
    fill.position.set(target.x - 0.4, 0.2, target.z + 0.6);
    fill.target.position.copy(target);
  }

  function dispose() {
    for (const x of made) x.dispose();
    for (const t of [trackL, trackR]) {
      t.geom.dispose();
      (t.mesh.material as THREE.Material).dispose();
    }
    for (const r of [ringL, ringR]) {
      r.geometry.dispose();
      (r.material as THREE.Material).dispose();
    }
  }

  return { world, rig, update, dispose, icrPos, goalPos, state };
}

/* ───────────── composant ───────────── */

interface Labels {
  base: RefObject<HTMLDivElement | null>;
  wl: RefObject<HTMLSpanElement | null>;
  wr: RefObject<HTMLSpanElement | null>;
  barL: RefObject<HTMLDivElement | null>;
  barR: RefObject<HTMLDivElement | null>;
  icr: RefObject<HTMLDivElement | null>;
  goal: RefObject<HTMLDivElement | null>;
  mode: RefObject<HTMLDivElement | null>;
  v: RefObject<HTMLSpanElement | null>;
  w: RefObject<HTMLSpanElement | null>;
}

const fmt = (x: number, d = 2) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(d);
const setText = (el: HTMLElement | null, txt: string) => {
  if (el && el.textContent !== txt) el.textContent = txt;
};

function Scene({ sim, labels, reduced }: { sim: RefObject<Sim>; labels: Labels; reduced: boolean }) {
  const gltf = useBumperbot();
  useStudioEnv(0.55);
  const parts = useMemo(() => build(gltf.scene), [gltf]);
  useEffect(() => () => parts.dispose(), [parts]);
  const tags = useRef<Tag3D[]>([]);
  const center = useRef(new THREE.Vector2());
  const target = useRef(new THREE.Vector3());
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const first = useRef(true);
  const clock = useThree((st) => st.clock);

  useEffect(() => {
    tags.current = [
      { el: labels.base, obj: parts.rig.base, at: new THREE.Vector3(0, 0, 0.115) },
      { el: labels.icr, at: parts.icrPos, show: false },
      { el: labels.goal, at: parts.goalPos, show: false },
    ];
  }, [parts, labels]);

  useFrame((state, delta) => {
    const dt = clampDt(delta);
    const t = state.clock.elapsedTime;
    const s = sim.current;
    step(s, dt);

    const tg = target.current;
    tmp.set(s.x, 0.03, -s.y);
    if (first.current) {
      tg.copy(tmp);
      first.current = false;
    } else tg.lerp(tmp, 1 - Math.exp(-dt * 2.4));
    const az = s.az + (reduced ? 0 : t * 0.035);
    const el = 0.62;
    const dist = 1.12;
    state.camera.position.set(tg.x + Math.sin(az) * Math.cos(el) * dist, tg.y + Math.sin(el) * dist, tg.z + Math.cos(az) * Math.cos(el) * dist);
    state.camera.lookAt(tg);
    center.current.set(tg.x, tg.z);

    parts.update(s, dt, t, tg);
    const tl = tags.current;
    if (tl.length) {
      tl[1].show = parts.state.icrVisible;
      tl[2].show = !!s.goal && Math.hypot(s.goal[0] - s.x, s.goal[1] - s.y) > 0.14;
    }

    setText(labels.v.current, fmt(s.v, 3));
    setText(labels.w.current, fmt(s.w));
    setText(labels.wl.current, fmt(s.wl, 1));
    setText(labels.wr.current, fmt(s.wr, 1));
    for (const [bar, w] of [
      [labels.barL.current, s.wl],
      [labels.barR.current, s.wr],
    ] as const) {
      if (!bar) continue;
      const k = THREE.MathUtils.clamp(w / 8, -1, 1);
      bar.style.transform = `scaleX(${Math.abs(k).toFixed(3)})`;
      bar.style.transformOrigin = k >= 0 ? "left" : "right";
      bar.style.left = k >= 0 ? "50%" : "0";
      bar.style.right = k >= 0 ? "0" : "50%";
    }
    if (parts.state.icrVisible) setText(labels.icr.current, `CIR · R = ${fmt(Math.abs(s.v / s.w))} m`);
    if (s.goal) setText(labels.goal.current, `objectif (${fmt(s.goal[0])}, ${fmt(s.goal[1])})`);
    setText(labels.mode.current, s.manual ? "objectif manuel" : "autopilote");
  });

  const onFloor = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    const s = sim.current;
    s.goal = [e.point.x, -e.point.z];
    s.manual = true;
    s.clickAt = clock.elapsedTime;
  };

  return (
    <>
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 1.35, 3.4]} />
      <primitive object={parts.world} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow onClick={onFloor}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#0a0d15" roughness={0.9} metalness={0} transparent opacity={0.9} />
      </mesh>
      <GroundGrid minor={0.1} major={0.5} fade={2.1} center={center} />
      <Projector tags={tags} />
    </>
  );
}

export default function Bumperbot3D({ active, reduced }: Demo3DProps) {
  const sim = useRef<Sim>(newSim());
  const labels: Labels = {
    base: useRef<HTMLDivElement>(null),
    wl: useRef<HTMLSpanElement>(null),
    wr: useRef<HTMLSpanElement>(null),
    barL: useRef<HTMLDivElement>(null),
    barR: useRef<HTMLDivElement>(null),
    icr: useRef<HTMLDivElement>(null),
    goal: useRef<HTMLDivElement>(null),
    mode: useRef<HTMLDivElement>(null),
    v: useRef<HTMLSpanElement>(null),
    w: useRef<HTMLSpanElement>(null),
  };
  const labelsRef = useRef(labels).current;
  const drag = useRef<number | null>(null);

  const tag = "pointer-events-none absolute top-0 left-0 whitespace-nowrap rounded px-1.5 py-px font-mono text-[9.5px] opacity-0 transition-opacity duration-300";
  return (
    <div
      className="relative aspect-square w-full touch-pan-y overflow-hidden select-none"
      onPointerDown={(e) => (drag.current = e.clientX)}
      onPointerMove={(e) => {
        if (drag.current === null || !(e.buttons & 1)) return;
        sim.current.az -= (e.clientX - drag.current) * 0.008;
        drag.current = e.clientX;
      }}
      onPointerUp={() => (drag.current = null)}
      onPointerLeave={() => (drag.current = null)}
    >
      <Canvas
        frameloop={active ? "always" : "never"}
        dpr={[1, 1.75]}
        shadows="percentage"
        camera={{ fov: 36, near: 0.01, far: 12, position: [0.45, 0.3, 0.45] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        className="cursor-crosshair"
        aria-label="Bumperbot en 3D : cliquez au sol pour lui donner un objectif"
      >
        <Scene sim={sim} labels={labelsRef} reduced={reduced} />
      </Canvas>

      {/* étiquettes accrochées à la scène */}
      <div ref={labelsRef.base} className={`${tag} bg-ink-950/60 text-slate-300`}>base_link</div>
      <div ref={labelsRef.icr} className={`${tag} bg-amber/10 text-amber`} />
      <div ref={labelsRef.goal} className={`${tag} bg-pink/10 text-pink`} />

      {/* tête : mode + aide */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3 font-mono text-[10px]">
        <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-ink-950/75 px-2.5 py-1.5 text-slate-300 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-pink shadow-[0_0_8px_#f472b6]" />
          <span ref={labelsRef.mode}>autopilote</span>
        </div>
        <div className="max-w-[48%] rounded-lg border border-white/10 bg-ink-950/75 px-2.5 py-1.5 text-right text-slate-400 backdrop-blur">
          <span className="hidden sm:inline">clic : objectif · glisser : vue</span>
          <span className="sm:hidden">touchez le sol</span>
        </div>
      </div>

      {/* pied : ce que publie le contrôleur */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg border border-white/10 bg-ink-950/80 px-3 py-2 font-mono text-[10px] text-slate-400 backdrop-blur">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <span className="text-slate-500">/bumperbot_controller/cmd_vel</span>
          <span>
            v <span ref={labelsRef.v} className="text-white">0.000</span> m/s · ω <span ref={labelsRef.w} className="text-white">0.00</span> rad/s
          </span>
        </div>
        <div className="mt-1.5 grid grid-cols-2 gap-3">
          {(
            [
              ["ω_L", "roue gauche", labelsRef.wl, labelsRef.barL, "bg-cyan", "text-cyan"],
              ["ω_R", "roue droite", labelsRef.wr, labelsRef.barR, "bg-pink", "text-pink"],
            ] as const
          ).map(([k, name, val, bar, bg, fg]) => (
            <div key={k}>
              <div className="flex justify-between">
                <span className={fg}>
                  {k} <span className="hidden text-slate-500 sm:inline">{name}</span>
                </span>
                <span>
                  <span ref={val} className="text-white">0.0</span> rad/s
                </span>
              </div>
              <div className="relative mt-1 h-1 overflow-hidden rounded-full bg-white/5">
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/20" />
                <div ref={bar} className={`absolute inset-y-0 rounded-full ${bg}`} style={{ left: "50%", right: 0, transform: "scaleX(0)", transformOrigin: "left" }} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[9.5px] text-slate-500">
          <span>
            <span className="text-pink">ω_R</span>, <span className="text-cyan">ω_L</span> = (v ± ω·d/2) / r
          </span>
          <span>r = 0,033 m · d = 0,17 m</span>
        </div>
      </div>
    </div>
  );
}
