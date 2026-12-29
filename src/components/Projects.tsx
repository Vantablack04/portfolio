import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, Check } from "lucide-react";
import { lazy, useRef, type ReactNode } from "react";
import { projects, type ProjectId } from "../data/content";
import { BumperbotDemo } from "./demos/BumperbotDemo";
import { FallDemo } from "./demos/FallDemo";
import { FleetDemo } from "./demos/FleetDemo";
import { HospiDemo } from "./demos/HospiDemo";
import { GithubIcon } from "./ui/icons";
import { DemoFrame, Reveal, SectionHeading, Tag } from "./ui/primitives";
import { Lazy3D, SceneLoader } from "./three/Lazy3D";

// scènes 3D chargées à la demande (three.js est partagé avec l'essaim de l'accueil)
const Bumperbot3D = lazy(() => import("./demos3d/Bumperbot3D"));
const Fleet3D = lazy(() => import("./demos3d/Fleet3D"));
const Hospi3D = lazy(() => import("./demos3d/Hospi3D"));
const Fall3D = lazy(() => import("./demos3d/Fall3D"));

const DEMOS: Partial<Record<ProjectId, { el: ReactNode; label: string }>> = {
  pvclip: { el: <Lazy3D comp={Fall3D} fallback={<FallDemo />} placeholder={<SceneLoader className="aspect-[4/3]" />} />, label: "pv_clip · jetson · vue 3D" },
  hospibot: { el: <Lazy3D comp={Hospi3D} fallback={<HospiDemo />} />, label: "hospibot · nav2 + slam en 3D" },
  fleet: { el: <Lazy3D comp={Fleet3D} fallback={<FleetDemo />} placeholder={<SceneLoader className="aspect-[4/3]" />} />, label: "fleet_manager · entrepôt 3D" },
  bumperbot: { el: <Lazy3D comp={Bumperbot3D} fallback={<BumperbotDemo />} />, label: "bumperbot_controller · vue 3D" },
};

function ProjectRow({ p, i }: { p: (typeof projects)[number]; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [50, -50]);
  const flip = i % 2 === 1;
  const demo = DEMOS[p.id]!;

  return (
    <article id={`project-${p.id}`} ref={ref} className="relative scroll-mt-28">
      <div className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-14 ${flip ? "lg:[&>*:first-child]:order-2" : ""}`}>
        <motion.div style={{ y }}>
          <Reveal>
            <div className="relative">
              <div className="absolute -inset-6 -z-10 rounded-[2rem] opacity-40 blur-3xl" style={{ background: `radial-gradient(circle, ${p.accent}55, transparent 70%)` }} />
              <DemoFrame video={p.video} poster={p.poster} label={demo.label}>
                {demo.el}
              </DemoFrame>
            </div>
          </Reveal>
        </motion.div>

        <div>
          <Reveal>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tracking-wider uppercase">
              <span style={{ color: p.accent }}>{String(i + 1).padStart(2, "0")} / {p.period}</span>
              <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-slate-400 normal-case">{p.role}</span>
            </div>
            <h3 className="mt-4 font-display text-4xl font-semibold tracking-tight text-white md:text-5xl">{p.title}</h3>
            <div className="mt-2 font-display text-lg" style={{ color: p.accent }}>
              {p.subtitle}
            </div>
            <p className="mt-5 leading-relaxed text-mist">{p.summary}</p>
          </Reveal>
          <ul className="mt-6 space-y-2.5">
            {p.highlights.map((h, k) => (
              <Reveal key={h} delay={0.05 * k} y={12}>
                <li className="flex gap-3 text-[15px] leading-relaxed text-slate-300">
                  <span className="mt-1 grid h-4 w-4 shrink-0 place-items-center rounded-full" style={{ background: p.accent + "22", color: p.accent }}>
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {h}
                </li>
              </Reveal>
            ))}
          </ul>
          <Reveal delay={0.1}>
            <div className="mt-7 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10">
              {p.metrics.map((m) => (
                <div key={m.label} className="bg-ink-950 px-3 py-3">
                  <div className="font-display text-xl font-semibold text-white">{m.value}</div>
                  <div className="text-[11px] text-mist">{m.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {p.stack.map((s) => (
                <Tag key={s}>{s}</Tag>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              {p.repo ? (
              <a
                href={p.repo}
                target="_blank"
                rel="noreferrer"
                className="group inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/5"
              >
                <GithubIcon className="h-4 w-4" /> Voir le dépôt
                <ArrowUpRight size={15} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-xl border border-dashed border-white/15 px-4 py-2.5 text-sm text-slate-400">
                  Code non public · démo vidéo à venir
                </span>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  return (
    <section id="projects" className="relative py-28 md:py-40">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="04"
          kicker="Projets"
          title="De l'IA embarquée jusqu'aux roues."
          intro="Chaque démo ci-dessous est une scène 3D calculée en direct dans votre navigateur, avec la logique du projet : détection de chute, cartographie et planification, gestion de flotte, cinématique différentielle. Le Bumperbot est le vrai modèle du dépôt, assemblé à partir de ses maillages STL. En attendant les vidéos des robots réels."
        />
        <div className="space-y-32 md:space-y-44">
          {projects.map((p, i) => (
            <ProjectRow key={p.id} p={p} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
