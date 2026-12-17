import { motion, useInView, useMotionValue, useSpring, animate, type HTMLMotionProps } from "motion/react";
import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Apparition douce au défilement. */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  ...rest
}: { children: ReactNode; delay?: number; y?: number; className?: string } & HTMLMotionProps<"div">) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Titre révélé mot par mot. */
export function SplitText({ text, className, delay = 0, stagger = 0.06 }: { text: string; className?: string; delay?: number; stagger?: number }) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            initial={{ y: "110%", rotate: 4 }}
            whileInView={{ y: "0%", rotate: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.9, delay: delay + i * stagger, ease: EASE }}
          >
            {w}
            {i < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/** Compteur animé (format français). */
export function Counter({ to, decimals = 0, prefix = "", suffix = "", duration = 2 }: { to: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const fmt = (v: number) => prefix + v.toLocaleString("fr-FR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  useEffect(() => {
    if (!inView || !ref.current) return;
    const c = animate(0, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => ref.current && (ref.current.textContent = fmt(v)),
    });
    return () => c.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, to]);
  return <span ref={ref}>{fmt(0)}</span>;
}

/** Bouton / lien attiré par le curseur. */
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 15, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 15, mass: 0.4 });
  const move = (e: MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * strength);
    y.set((e.clientY - r.top - r.height / 2) * strength);
  };
  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={move}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={className ?? "inline-block"}
    >
      {children}
    </motion.div>
  );
}

/** Carte avec halo qui suit la souris et légère inclinaison 3D. */
export function Spotlight({ children, className = "", tilt = false }: { children: ReactNode; className?: string; tilt?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const rx = useSpring(0, { stiffness: 160, damping: 18 });
  const ry = useSpring(0, { stiffness: 160, damping: 18 });
  const onMove = (e: MouseEvent) => {
    const el = ref.current!;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--sx", `${px * 100}%`);
    el.style.setProperty("--sy", `${py * 100}%`);
    if (tilt) {
      rx.set((0.5 - py) * 6);
      ry.set((px - 0.5) * 8);
    }
  };
  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      style={tilt ? { rotateX: rx, rotateY: ry, transformPerspective: 1200 } : undefined}
      className={`spotlight ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** En-tête de section homogène. */
export function SectionHeading({ kicker, title, intro, index }: { kicker: string; title: string; intro?: string; index: string }) {
  return (
    <div className="mb-14 max-w-3xl md:mb-20">
      <Reveal>
        <div className="mb-5 flex items-center gap-3 font-mono text-xs tracking-[0.25em] text-cyan uppercase">
          <span className="text-slate-500">{index}</span>
          <span className="h-px w-10 bg-gradient-to-r from-cyan to-transparent" />
          {kicker}
        </div>
      </Reveal>
      <h2 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight text-white md:text-6xl">
        <SplitText text={title} />
      </h2>
      {intro && (
        <Reveal delay={0.15}>
          <p className="mt-6 text-lg leading-relaxed text-mist">{intro}</p>
        </Reveal>
      )}
    </div>
  );
}

/** Pastille de technologie. */
export function Tag({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[11px] tracking-wide text-slate-300"
      style={color ? { borderColor: color + "40", color } : undefined}
    >
      {children}
    </span>
  );
}

/**
 * Cadre de démonstration : affiche la vidéo si elle est fournie, sinon l'animation.
 * → Pour passer aux vraies démos, il suffit de renseigner `video`.
 */
export function DemoFrame({
  video,
  poster,
  children,
  label = "Simulation interactive",
  className = "",
}: {
  video?: string;
  poster?: string;
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-2xl shadow-black/50 ${className}`}>
      <div className="flex items-center gap-2 border-b border-white/5 bg-white/[0.02] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald/70" />
        <span className="ml-3 truncate font-mono text-[11px] text-slate-500">{video ? "Démo vidéo" : label}</span>
        <span className="ml-auto flex items-center gap-1.5 font-mono text-[10px] text-emerald">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-emerald" />
          </span>
          LIVE
        </span>
      </div>
      {video ? (
        <video className="block aspect-video w-full object-cover" src={video} poster={poster} autoPlay muted loop playsInline controls={false} />
      ) : (
        children
      )}
    </div>
  );
}

/** Boucle d'animation canvas, active uniquement quand le canvas est visible. */
export function useCanvasLoop(
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void,
  deps: unknown[] = [],
) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;
    const ctx = el.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const loop = (now: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth,
        h = el.clientHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      drawRef.current(ctx, w, h, (now - start) / 1000, dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, ...deps]);

  return ref;
}
