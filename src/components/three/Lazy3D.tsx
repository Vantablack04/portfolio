// Monte une scène 3D seulement quand elle approche de l'écran, la met en pause hors champ,
// et retombe sur la démo 2D si WebGL 2 manque ou si la scène plante.
import { useReducedMotion } from "motion/react";
import { Component, Suspense, useEffect, useRef, useState, type ElementType, type ReactNode } from "react";

export interface Demo3DProps {
  /** la scène est visible : on anime */
  active: boolean;
  /** préférence « réduire les animations » */
  reduced: boolean;
}

let webgl2: boolean | null = null;
export function hasWebGL2() {
  if (webgl2 === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      webgl2 = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl2 = false;
    }
  }
  return webgl2;
}

/** Coupe-circuit : une scène qui plante (contexte WebGL refusé, perdu…) ne fait pas tomber la page. */
export class Guard extends Component<{ onError?: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function SceneLoader({ className = "aspect-square" }: { className?: string }) {
  return (
    <div className={`relative grid w-full place-items-center overflow-hidden ${className}`}>
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage: "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "radial-gradient(circle at center, black, transparent 75%)",
        }}
      />
      <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
        <span className="h-3 w-3 animate-spin rounded-full border border-slate-600 border-t-cyan" />
        chargement de la scène 3D…
      </div>
    </div>
  );
}

export function Lazy3D({
  comp: Scene,
  fallback,
  placeholder,
}: {
  comp: ElementType<Demo3DProps>;
  /** démo 2D affichée si la 3D est impossible */
  fallback: ReactNode;
  /** affiché avant le montage (par défaut : chargeur carré) */
  placeholder?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(() => !hasWebGL2());
  const reduced = !!useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || failed) return;
    // montage bien avant l'arrivée à l'écran, animation seulement quand c'est visible
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setMounted(true), { rootMargin: "900px 0px" });
    const vis = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: "80px 0px" });
    pre.observe(el);
    vis.observe(el);
    return () => {
      pre.disconnect();
      vis.disconnect();
    };
  }, [failed]);

  if (failed) return <>{fallback}</>;
  const wait = placeholder ?? <SceneLoader />;
  return (
    <div ref={ref} className="relative">
      {mounted ? (
        <Guard onError={() => setFailed(true)}>
          <Suspense fallback={wait}>
            <Scene active={active} reduced={reduced} />
          </Suspense>
        </Guard>
      ) : (
        wait
      )}
    </div>
  );
}
