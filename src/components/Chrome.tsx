import Lenis from "lenis";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { navItems, site } from "../data/site";

let lenis: Lenis | null = null;

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis)
    lenis.scrollTo(el, {
      offset: -70,
      duration: 1.4,
      // si la mise en page a bougé pendant l'animation, on corrige la position finale
      onComplete: () => {
        const top = el.getBoundingClientRect().top;
        if (Math.abs(top - 70) > 4) lenis?.scrollTo(el, { offset: -70, duration: 0.5 });
      },
    });
  else el.scrollIntoView({ behavior: "smooth" });
}

/** Défilement fluide (Lenis), désactivé si l'utilisateur préfère moins d'animations. */
export function useSmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    let raf = 0;
    const loop = (t: number) => {
      lenis?.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}

/** Écran de démarrage façon séquence de boot ROS 2. */
export function Preloader({ onDone }: { onDone: () => void }) {
  const lines = [
    "[ INFO] Initialisation du nœud /portfolio…",
    "[ INFO] Chargement de la perception…",
    "[ INFO] Contrôleur flou : 25 règles chargées",
    "[ INFO] Essaim PSO : 24 particules prêtes",
    "[  OK ] Système opérationnel",
  ];
  const [n, setN] = useState(0);
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const t0 = performance.now();
    const total = 1700;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - t0) / total, 1);
      setPct(Math.round(p * 100));
      setN(Math.min(lines.length, Math.floor(p * lines.length) + 1));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(onDone, 350);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-950"
      exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.9, ease: [0.76, 0, 0.24, 1] } }}
    >
      <div className="w-[min(520px,88vw)] font-mono text-xs">
        <div className="mb-6 flex items-end justify-between">
          <span className="font-display text-2xl font-semibold text-white">
            {site.firstName}
            <span className="text-cyan">.</span>
          </span>
          <span className="text-4xl font-light text-white tabular-nums">{pct}%</span>
        </div>
        <div className="mb-6 h-px w-full overflow-hidden bg-white/10">
          <div className="h-full bg-gradient-to-r from-cyan via-violet to-amber" style={{ width: `${pct}%` }} />
        </div>
        <div className="space-y-1.5 text-slate-500">
          {lines.slice(0, n).map((l, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className={l.includes("OK") ? "text-emerald" : ""}>
              {l}
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 25 });
  return <motion.div style={{ scaleX }} className="fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-gradient-to-r from-cyan via-violet to-amber" />;
}

export function Nav() {
  const [active, setActive] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    navItems.forEach((n) => {
      const el = document.getElementById(n.id);
      if (el) io.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      io.disconnect();
    };
  }, []);

  const go = (id: string) => {
    setOpen(false);
    scrollToId(id);
  };

  return (
    <>
      <motion.header
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4"
      >
        <nav
          className={`flex w-full max-w-6xl items-center justify-between rounded-2xl px-4 py-2.5 transition-all duration-500 md:px-5 ${
            scrolled ? "glass shadow-lg shadow-black/30" : "border border-transparent"
          }`}
        >
          <button onClick={() => go("top")} className="group flex items-center gap-2.5" aria-label="Retour en haut">
            <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan to-violet font-display text-sm font-bold text-ink-950">
              FN
            </span>
            <span className="hidden font-display text-sm font-medium text-white sm:block">
              Fortune <span className="text-slate-400">NGOMA</span>
            </span>
          </button>

          <ul className="hidden items-center gap-1 lg:flex">
            {navItems.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => go(n.id)}
                  className={`relative rounded-lg px-3.5 py-2 text-sm transition-colors ${active === n.id ? "text-white" : "text-slate-400 hover:text-white"}`}
                >
                  {active === n.id && (
                    <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-lg bg-white/[0.07]" transition={{ type: "spring", stiffness: 380, damping: 32 }} />
                  )}
                  {n.label}
                </button>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <button
              onClick={() => go("contact")}
              className="hidden rounded-xl bg-white px-4 py-2 text-sm font-medium text-ink-950 transition hover:bg-cyan sm:block"
            >
              Me contacter
            </button>
            <button className="rounded-lg p-2 text-white lg:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex flex-col justify-center bg-ink-950/95 px-8 backdrop-blur-xl lg:hidden"
          >
            {navItems.map((n, i) => (
              <motion.button
                key={n.id}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 * i }}
                onClick={() => go(n.id)}
                className="flex items-baseline gap-4 py-3 text-left font-display text-4xl font-semibold text-white"
              >
                <span className="font-mono text-sm text-cyan">0{i + 1}</span>
                {n.label}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Curseur personnalisé (pointeur fin uniquement). */
export function Cursor() {
  const [enabled, setEnabled] = useState(false);
  const x = useSpring(-100, { stiffness: 500, damping: 40, mass: 0.3 });
  const y = useSpring(-100, { stiffness: 500, damping: 40, mass: 0.3 });
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setEnabled(true);
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      const t = e.target as HTMLElement;
      setHover(!!t.closest("a, button, input, [data-cursor]"));
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [x, y]);
  if (!enabled) return null;
  return (
    <motion.div
      aria-hidden
      style={{ x, y }}
      className="pointer-events-none fixed top-0 left-0 z-[90] hidden mix-blend-difference md:block"
    >
      <motion.div
        animate={{ width: hover ? 48 : 14, height: hover ? 48 : 14 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className="-translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
      />
    </motion.div>
  );
}
