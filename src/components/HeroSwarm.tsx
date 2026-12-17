// Essaim de particules 3D : une vraie dynamique PSO (inertie + attraction vers le meilleur
// personnel et le meilleur global) en clin d'œil au stage. Le curseur déplace l'optimum.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const N = 2200;

const vertex = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vColor = aColor;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (300.0 / -mv.z);
    vFade = smoothstep(18.0, 4.0, -mv.z);
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    a = pow(a, 1.6);
    gl_FragColor = vec4(vColor * (0.9 + 0.6 * a), a * (0.35 + 0.65 * vFade));
  }
`;

const C1 = new THREE.Color("#22d3ee");
const C2 = new THREE.Color("#a855f7");
const C3 = new THREE.Color("#fbbf24");

function Swarm({ reduced }: { reduced: boolean }) {
  const pts = useRef<THREE.Points>(null);
  const core = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const { pointer, viewport } = useThree();

  const sim = useMemo(() => {
    const pos = new Float32Array(N * 3);
    const vel = new Float32Array(N * 3);
    const pbest = new Float32Array(N * 3);
    const col = new Float32Array(N * 3);
    const size = new Float32Array(N);
    const seed = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = 3 + Math.random() * 6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
      pos[i * 3 + 2] = r * Math.cos(ph) * 0.6;
      seed[i] = Math.random();
      size[i] = 0.09 + Math.random() * 0.2;
      col.set([C1.r, C1.g, C1.b], i * 3);
    }
    return { pos, vel, pbest, col, size, seed };
  }, []);

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(sim.pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(sim.col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sim.size, 1));
    return g;
  }, [sim]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  const g = useRef(new THREE.Vector3());
  const tmp = new THREE.Color();
  const cycle = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const t = state.clock.elapsedTime;
    // optimum global : trajectoire de Lissajous + influence du curseur
    const tx = Math.sin(t * 0.35) * 2.2 + pointer.x * viewport.width * 0.22;
    const ty = Math.sin(t * 0.5) * 0.9 + pointer.y * viewport.height * 0.2;
    const tz = Math.cos(t * 0.27) * 1.2;
    g.current.lerp(new THREE.Vector3(tx, ty, tz), 0.05);

    // phase : exploration (essaim dispersé) puis convergence, toutes les ~9 s
    cycle.current += dt;
    const phase = (cycle.current % 9) / 9;
    const explore = phase < 0.12;
    const breathe = 1.1 + 0.6 * Math.sin(t * 0.8);

    const { pos, vel, pbest, col, seed } = sim;
    const w = reduced ? 0 : 0.92;
    const c1 = 1.4,
      c2 = explore ? 0.15 : 1.6;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      const s = seed[i];
      // meilleur personnel : point sur une coquille autour de l'optimum
      const a = s * 40 + t * (0.25 + s * 0.4);
      const b = s * 17.0;
      const rr = (0.25 + s * s * 2.6) * breathe;
      pbest[k] = g.current.x + rr * Math.cos(a) * Math.sin(b);
      pbest[k + 1] = g.current.y + rr * Math.sin(a) * Math.sin(b) * 0.8;
      pbest[k + 2] = g.current.z + rr * Math.cos(b) * 0.7;

      for (let d = 0; d < 3; d++) {
        const r1 = Math.random(),
          r2 = Math.random();
        const gd = d === 0 ? g.current.x : d === 1 ? g.current.y : g.current.z;
        vel[k + d] = w * vel[k + d] + dt * (c1 * r1 * (pbest[k + d] - pos[k + d]) + c2 * r2 * (gd - pos[k + d]) * 0.5);
        if (explore) vel[k + d] += (Math.random() - 0.5) * dt * 9;
        pos[k + d] += vel[k + d] * dt * 1.6;
      }
      const sp = Math.min(Math.hypot(vel[k], vel[k + 1], vel[k + 2]) * 0.9, 1);
      if (sp < 0.5) tmp.copy(C1).lerp(C2, sp * 2);
      else tmp.copy(C2).lerp(C3, (sp - 0.5) * 2);
      col[k] = tmp.r;
      col[k + 1] = tmp.g;
      col[k + 2] = tmp.b;
    }
    geom.attributes.position.needsUpdate = true;
    geom.attributes.aColor.needsUpdate = true;

    if (core.current) {
      core.current.position.copy(g.current);
      const sc = 0.12 + 0.04 * Math.sin(t * 3);
      core.current.scale.setScalar(sc);
    }
    if (ring.current) {
      ring.current.position.copy(g.current);
      ring.current.rotation.x = t * 0.6;
      ring.current.rotation.y = t * 0.4;
    }
    if (pts.current) pts.current.rotation.y = Math.sin(t * 0.1) * 0.25;
    state.camera.position.x += (pointer.x * 0.8 - state.camera.position.x) * 0.03;
    state.camera.position.y += (pointer.y * 0.5 - state.camera.position.y) * 0.03;
    state.camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <points ref={pts} geometry={geom} material={mat} />
      <mesh ref={core}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial color="#fde68a" />
      </mesh>
      <mesh ref={ring}>
        <torusGeometry args={[0.45, 0.008, 8, 80]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.7} />
      </mesh>
    </>
  );
}

export default function HeroSwarm({ reduced = false }: { reduced?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 9], fov: 55 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      frameloop={reduced ? "demand" : "always"}
    >
      <Swarm reduced={reduced} />
    </Canvas>
  );
}
