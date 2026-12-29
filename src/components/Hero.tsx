import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDown, ArrowUpRight, MapPin } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { site } from "../data/site";
import { scrollToId } from "./Chrome";
import { Counter, Magnetic } from "./ui/primitives";
import { GithubIcon, LinkedinIcon } from "./ui/icons";
import { Guard, hasWebGL2 } from "./three/Lazy3D";

const HeroSwarm = lazy(() => import("./HeroSwarm"));

const verbs = ["perçoivent", "décident", "naviguent", "s'optimisent"];
const EASE = [0.22, 1, 0.36, 1] as const;

function RotatingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % verbs.length), 2300);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="relative -mb-[0.2em] inline-grid overflow-hidden pb-[0.2em] align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={verbs[i]}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
          className="text-gradient col-start-1 row-start-1 whitespace-nowrap"
        >
          {verbs[i]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Hero({ ready }: { ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);
  const [reduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const d = (n: number) => (ready ? n : 99);

  return (
    <section id="top" ref={ref} className="relative flex min-h-[100svh] flex-col overflow-hidden">
      {/* fond */}
      <motion.div style={{ scale }} className="absolute inset-0">
        <div className="absolute inset-0 grid-bg [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
        <div className="absolute -top-40 left-1/2 h-[700px] w-[900px] -translate-x-1/2 rounded-full bg-cyan/10 blur-[140px]" />
        <div className="absolute top-1/3 -right-40 h-[500px] w-[500px] rounded-full bg-violet/15 blur-[140px]" />
        <div className="absolute bottom-0 -left-40 h-[400px] w-[500px] rounded-full bg-amber/[0.06] blur-[120px]" />
        <div className="absolute inset-0 opacity-90 md:left-[30%]">
          {/* sans WebGL 2, le fond dégradé suffit : surtout ne pas faire tomber la page */}
          <Guard>
            <Suspense fallback={null}>{ready && hasWebGL2() && <HeroSwarm reduced={reduced} />}</Suspense>
          </Guard>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/70 to-transparent md:via-ink-950/40" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" />
      </motion.div>

      <motion.div style={{ y, opacity }} className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pt-28 pb-10 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: d(0.1), ease: EASE }}
          className="mb-8 inline-flex w-fit items-center gap-2.5 rounded-full border border-emerald/25 bg-emerald/[0.07] py-1.5 pr-4 pl-2 text-xs text-emerald"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald" />
            <span className="relative h-2 w-2 rounded-full bg-emerald" />
          </span>
          {site.availability}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, rotate: -4, x: -10 }}
          animate={ready ? { opacity: 1, rotate: -2, x: 0 } : {}}
          transition={{ duration: 0.9, delay: d(0.05), ease: EASE }}
          className="mb-1 ml-1 w-fit origin-left font-hand text-3xl text-amber md:text-4xl"
        >
          Bonjour, moi c'est
          <motion.span
            className="ml-2 inline-block"
            animate={ready ? { rotate: [0, 18, -8, 18, 0] } : {}}
            transition={{ duration: 1.4, delay: d(0.9), ease: "easeInOut" }}
            style={{ originX: 0.7, originY: 0.8 }}
            aria-hidden
          >
            👋
          </motion.span>
        </motion.div>

        <h1 className="font-display leading-[0.92] font-bold tracking-tighter text-white">
          <span className="block overflow-hidden">
            <motion.span
              className="block text-[clamp(3.4rem,11vw,9.5rem)]"
              initial={{ y: "105%" }}
              animate={ready ? { y: "0%" } : {}}
              transition={{ duration: 1.1, delay: d(0.15), ease: EASE }}
            >
              Fortune
            </motion.span>
          </span>
          <span className="block overflow-hidden">
            <motion.span
              className="block text-[clamp(3.4rem,11vw,9.5rem)] text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.55)]"
              initial={{ y: "105%" }}
              animate={ready ? { y: "0%" } : {}}
              transition={{ duration: 1.1, delay: d(0.27), ease: EASE }}
            >
              NGOMA<span className="text-cyan [-webkit-text-stroke:0]">.</span>
            </motion.span>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, delay: d(0.55), ease: EASE }}
          className="mt-8 max-w-2xl font-display text-2xl leading-snug font-medium text-slate-200 md:text-3xl"
        >
          Je conçois des robots mobiles qui <RotatingWord />
          <span className="mt-2 block text-lg font-normal text-mist md:text-xl">De la simulation à l'optimisation, avec des résultats mesurés et reproductibles.</span>
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, delay: d(0.7), ease: EASE }}
          className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-mist"
        >
          <span>{site.role}</span>
          <span className="h-1 w-1 rounded-full bg-slate-600" />
          <span>{site.school}</span>
          <span className="h-1 w-1 rounded-full bg-slate-600" />
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} /> {site.location}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={ready ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9, delay: d(0.85), ease: EASE }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <Magnetic>
            <button
              onClick={() => scrollToId("flagship")}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-cyan to-violet px-6 py-3.5 font-medium text-ink-950 shadow-[0_0_40px_-8px_rgba(34,211,238,0.7)]"
            >
              <span className="relative z-10">Découvrir le projet phare</span>
              <ArrowUpRight size={18} className="relative z-10 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              <span className="absolute inset-0 -translate-x-full bg-white/40 transition-transform duration-700 group-hover:translate-x-full" />
            </button>
          </Magnetic>
          <Magnetic>
            <button
              onClick={() => scrollToId("journey")}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.03] px-6 py-3.5 font-medium text-white backdrop-blur transition hover:border-white/40"
            >
              Voir mon parcours
            </button>
          </Magnetic>
          <div className="ml-1 flex items-center gap-1">
            <a href={site.links.github} target="_blank" rel="noreferrer" className="rounded-xl p-3 text-slate-400 transition hover:bg-white/5 hover:text-white" aria-label="GitHub">
              <GithubIcon />
            </a>
            <a href={site.links.linkedin} target="_blank" rel="noreferrer" className="rounded-xl p-3 text-slate-400 transition hover:bg-white/5 hover:text-white" aria-label="LinkedIn">
              <LinkedinIcon />
            </a>
          </div>
        </motion.div>
      </motion.div>

      {/* indicateurs */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ duration: 1, delay: d(1.1) }}
        className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-10 md:px-8"
      >
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-4">
          {[
            { v: <Counter to={92} prefix="−" suffix=" %" />, l: "de coût de suivi grâce au PSO" },
            { v: <Counter to={0} />, l: "collision sur 6 scénarios" },
            { v: <Counter to={5} />, l: "projets robotiques menés" },
            { v: <Counter to={17.77} decimals={2} suffix="/20" />, l: "moyenne · prix d'excellence 2026" },
          ].map((s, i) => (
            <div key={i} className="bg-ink-950/80 px-5 py-5 backdrop-blur-md">
              <div className="font-display text-3xl font-semibold text-white tabular-nums md:text-4xl">{s.v}</div>
              <div className="mt-1 text-xs text-mist md:text-sm">{s.l}</div>
            </div>
          ))}
        </div>
        <button onClick={() => scrollToId("about")} className="mx-auto mt-8 flex flex-col items-center gap-2 text-xs text-slate-500 transition hover:text-white" aria-label="Défiler">
          <span className="font-mono tracking-[0.3em] uppercase">Défiler</span>
          <ArrowDown size={16} className="animate-bounce" />
        </button>
      </motion.div>
    </section>
  );
}
