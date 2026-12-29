// Briques communes aux scènes 3D : modèle Bumperbot, grille façon RViz, éclairage studio,
// textures de halo et d'ombre, étiquettes HTML projetées.
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/* ───────────── modèle : les vrais maillages STL du dépôt, assemblés selon l'URDF ───────────── */

export const BOT_URL = `${import.meta.env.BASE_URL}models/bumperbot.glb`;

export function useBumperbot() {
  return useLoader(GLTFLoader, BOT_URL, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
}

export interface BotRig {
  root: THREE.Object3D;
  base: THREE.Object3D;
  wheelL: THREE.Object3D;
  wheelR: THREE.Object3D;
  shell: THREE.MeshStandardMaterial[];
}

/** Clone le robot avec ses propres matériaux (teinte de la coque au choix). */
export function rigBot(src: THREE.Object3D, { shell = "#e2e8f0", shadows = false }: { shell?: string; shadows?: boolean } = {}): BotRig {
  const root = src.clone(true);
  const shells: THREE.MeshStandardMaterial[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = shadows;
    const mat = (m.material as THREE.MeshStandardMaterial).clone();
    if (mat.name === "base_link_mat") {
      mat.color.set(shell);
      mat.roughness = 0.58;
      mat.metalness = 0.12;
      shells.push(mat);
    } else if (mat.name.startsWith("wheel")) {
      mat.color.set("#16181d");
      mat.roughness = 0.9;
    }
    m.material = mat;
  });
  return {
    root,
    base: root.getObjectByName("base_link")!,
    wheelL: root.getObjectByName("wheel_left_joint")!,
    wheelR: root.getObjectByName("wheel_right_joint")!,
    shell: shells,
  };
}

/* ───────────── éclairage : environnement « studio » pour les reflets ───────────── */

export function useStudioEnv(intensity = 0.45) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      env.dispose();
      pm.dispose();
    };
  }, [gl, scene, intensity]);
}

/* ───────────── textures générées ───────────── */

const texCache = new Map<string, THREE.Texture>();
function radial(key: string, stops: [number, string][]) {
  let t = texCache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [o, col] of stops) r.addColorStop(o, col);
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
}
/** halo blanc (points, sprites, faisceaux) */
export const glowTexture = () =>
  radial("glow", [
    [0, "rgba(255,255,255,1)"],
    [0.22, "rgba(255,255,255,0.55)"],
    [0.6, "rgba(255,255,255,0.08)"],
    [1, "rgba(255,255,255,0)"],
  ]);
/** ombre de contact douce */
export const shadowTexture = () =>
  radial("shadow", [
    [0, "rgba(0,0,0,0.9)"],
    [0.5, "rgba(0,0,0,0.4)"],
    [1, "rgba(0,0,0,0)"],
  ]);

/* ───────────── grille au sol façon RViz, qui s'estompe avec la distance ───────────── */

const gridVert = /* glsl */ `
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const gridFrag = /* glsl */ `
  uniform vec3 uMinor;
  uniform vec3 uMajor;
  uniform float uMinorStep;
  uniform float uMajorStep;
  uniform vec2 uCenter;
  uniform float uFade;
  uniform float uOpacity;
  varying vec3 vW;
  float gridLine(vec2 p, float s) {
    vec2 q = p / s;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    return 1.0 - min(min(g.x, g.y), 1.0);
  }
  void main() {
    float mi = gridLine(vW.xz, uMinorStep);
    float ma = gridLine(vW.xz, uMajorStep);
    float d = length(vW.xz - uCenter);
    float f = 1.0 - smoothstep(uFade * 0.3, uFade, d);
    float a = max(mi * 0.4, ma) * f * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(uMinor, uMajor, ma), a);
    #include <colorspace_fragment>
  }
`;

export function GroundGrid({
  size = 40,
  minor = 0.1,
  major = 0.5,
  fade = 2,
  opacity = 1,
  minorColor = "#1e293b",
  majorColor = "#334155",
  center,
}: {
  size?: number;
  minor?: number;
  major?: number;
  fade?: number;
  opacity?: number;
  minorColor?: string;
  majorColor?: string;
  /** centre du fondu (suivi de la caméra), en coordonnées monde x, z */
  center?: RefObject<THREE.Vector2>;
}) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: gridVert,
        fragmentShader: gridFrag,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uMinor: { value: new THREE.Color(minorColor) },
          uMajor: { value: new THREE.Color(majorColor) },
          uMinorStep: { value: minor },
          uMajorStep: { value: major },
          uCenter: { value: new THREE.Vector2() },
          uFade: { value: fade },
          uOpacity: { value: opacity },
        },
      }),
    [minor, major, fade, opacity, minorColor, majorColor],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(() => {
    if (center?.current) mat.uniforms.uCenter.value.copy(center.current);
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={0.0005} material={mat} renderOrder={1}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

/* ───────────── étiquettes HTML accrochées à des points 3D ───────────── */

export interface Tag3D {
  /** lu à chaque image : la scène peut démarrer avant que le DOM voisin soit attaché */
  el: RefObject<HTMLElement | null>;
  /** position monde, ou décalage local si `obj` est donné */
  at: THREE.Vector3;
  obj?: THREE.Object3D | null;
  show?: boolean;
}

export function Projector({ tags }: { tags: RefObject<Tag3D[]> }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    for (const t of tags.current) {
      const el = t.el.current;
      if (!el) continue;
      if (t.obj) v.copy(t.at).applyMatrix4(t.obj.matrixWorld);
      else v.copy(t.at);
      v.project(camera);
      const vis = (t.show ?? true) && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      el.style.opacity = vis ? "1" : "0";
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
    }
  });
  return null;
}

/* ───────────── repère TF (X rouge, Y vert, Z bleu), en coordonnées ROS ───────────── */

export function makeAxes(len: number, radius = len * 0.035) {
  const g = new THREE.Group();
  const axis = (color: string, rot: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, transparent: true });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len * 0.78, 8), mat);
    shaft.position.y = len * 0.39;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(radius * 2.6, len * 0.22, 12), mat);
    tip.position.y = len * 0.89;
    const a = new THREE.Group();
    a.add(shaft, tip);
    a.rotation.set(...rot);
    a.renderOrder = 20;
    shaft.renderOrder = tip.renderOrder = 20;
    g.add(a);
  };
  axis("#ef4444", [0, 0, -Math.PI / 2]); // X
  axis("#22c55e", [0, 0, 0]); // Y
  axis("#3b82f6", [Math.PI / 2, 0, 0]); // Z
  return g;
}

/* ───────────── trace au sol (ruban qui s'estompe) ───────────── */

export class Track {
  n = 0;
  readonly pts: Float32Array;
  readonly pos: Float32Array;
  readonly col: Float32Array;
  readonly geom = new THREE.BufferGeometry();
  readonly mesh: THREE.Mesh;
  private readonly c: THREE.Color;
  private readonly max: number;
  private readonly half: number;
  constructor(color: string, max = 460, width = 0.007, private readonly minStep = 0.006, private readonly y = 0.0012) {
    this.max = max;
    this.half = width / 2;
    this.c = new THREE.Color(color);
    this.pts = new Float32Array(max * 4);
    this.pos = new Float32Array(max * 6);
    this.col = new Float32Array(max * 8);
    const idx = new Uint16Array((max - 1) * 6);
    for (let i = 0; i < max - 1; i++) idx.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
    this.geom.setIndex(new THREE.BufferAttribute(idx, 1));
    this.geom.setAttribute("position", new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geom.setAttribute("color", new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage));
    this.geom.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(this.geom, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }
  push(x: number, z: number, nx: number, nz: number) {
    if (this.n > 0) {
      const k = (this.n - 1) * 4;
      if (Math.hypot(this.pts[k] - x, this.pts[k + 1] - z) < this.minStep) return;
    }
    if (this.n === this.max) {
      this.pts.copyWithin(0, 4);
      this.n--;
    }
    this.pts.set([x, z, nx, nz], this.n * 4);
    this.n++;
    for (let i = 0; i < this.n; i++) {
      const [px, pz, qx, qz] = [this.pts[i * 4], this.pts[i * 4 + 1], this.pts[i * 4 + 2], this.pts[i * 4 + 3]];
      const a = Math.pow(i / Math.max(1, this.n - 1), 1.7) * 0.9;
      this.pos.set([px + qx * this.half, this.y, pz + qz * this.half, px - qx * this.half, this.y, pz - qz * this.half], i * 6);
      this.col.set([this.c.r, this.c.g, this.c.b, a, this.c.r, this.c.g, this.c.b, a], i * 8);
    }
    this.geom.attributes.position.needsUpdate = true;
    this.geom.attributes.color.needsUpdate = true;
    this.geom.setDrawRange(0, Math.max(0, (this.n - 1) * 6));
  }
}

/** dt borné : la scène peut être mise en pause hors écran */
export const clampDt = (dt: number) => Math.min(dt, 1 / 20);
