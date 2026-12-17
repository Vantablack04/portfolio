import { motion, useScroll, useSpring } from "motion/react";
import { ArrowRight, CornerDownRight, Rocket } from "lucide-react";
import { useRef } from "react";
import { journey } from "../data/content";
import { scrollToId } from "./Chrome";
import { Reveal, SectionHeading, Tag } from "./ui/primitives";

const ACCENT: Record<string, string> = {
  cyan: "#22d3ee",
  violet: "#a855f7",
  amber: "#fbbf24",
  emerald: "#34d399",
  pink: "#f472b6",
};

export function Journey() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 70%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 25 });

  return (
    <section id="journey" className="relative py-28 md:py-40">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(168,85,247,0.08),transparent_60%)]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="02"
          kicker="Parcours"
          title="Chaque projet prépare le suivant."
          intro="Mon parcours suit une progression logique : maîtriser les briques de ROS 2, les assembler dans un système complet, poser une question de recherche à l'université, y répondre en laboratoire, puis descendre jusqu'aux roues pour préparer le robot réel."
        />

        <div ref={ref} className="relative">
          {/* ligne */}
          <div className="absolute top-0 bottom-0 left-[19px] w-px bg-white/10 md:left-1/2 md:-translate-x-1/2" />
          <motion.div
            style={{ scaleY }}
            className="absolute top-0 bottom-0 left-[19px] w-px origin-top bg-gradient-to-b from-cyan via-violet to-amber md:left-1/2 md:-translate-x-1/2"
          />

          <div className="space-y-14 md:space-y-6">
            {journey.map((s, i) => {
              const color = ACCENT[s.accent];
              const left = i % 2 === 0;
              return (
                <div key={s.id} className="relative md:grid md:grid-cols-2 md:gap-16">
                  {/* nœud */}
                  <motion.div
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true, margin: "-120px" }}
                    transition={{ type: "spring", stiffness: 260, damping: 18 }}
                    className="absolute top-6 left-[19px] z-10 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full border bg-ink-950 font-mono text-xs font-semibold md:left-1/2"
                    style={{ borderColor: color, color, boxShadow: `0 0 28px -4px ${color}` }}
                  >
                    {s.index}
                  </motion.div>

                  <div className={`pl-14 md:pl-0 ${left ? "md:col-start-1 md:pr-4 md:text-right" : "md:col-start-2 md:pl-4"}`}>
                    <Reveal y={40}>
                      <div
                        className={`group glass relative rounded-2xl p-6 transition duration-500 hover:-translate-y-1 md:p-7 ${left ? "md:ml-auto" : ""}`}
                        style={{ maxWidth: 520 }}
                      >
                        <div
                          className="absolute inset-x-6 top-0 h-px opacity-60"
                          style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)` }}
                        />
                        <div className={`flex flex-wrap items-center gap-2 font-mono text-[11px] tracking-wider uppercase ${left ? "md:justify-end" : ""}`}>
                          <span style={{ color }}>{s.phase}</span>
                          <span className="text-slate-600">/</span>
                          <span className="text-slate-400">{s.period}</span>
                        </div>
                        <h3 className="mt-3 font-display text-xl leading-tight font-semibold text-white md:text-2xl">{s.title}</h3>
                        <div className="mt-1.5 text-sm text-slate-400">{s.place}</div>
                        <p className="mt-4 text-[15px] leading-relaxed text-mist">{s.text}</p>
                        <div className={`mt-5 flex flex-wrap gap-2 ${left ? "md:justify-end" : ""}`}>
                          {s.tags.map((t) => (
                            <Tag key={t}>{t}</Tag>
                          ))}
                        </div>
                        <div
                          className={`mt-5 flex items-start gap-2 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-3 text-left text-[13px] leading-relaxed text-slate-300`}
                        >
                          <CornerDownRight size={16} className="mt-0.5 shrink-0" style={{ color }} />
                          <span>{s.bridge}</span>
                        </div>
                        {s.project && (
                          <button
                            onClick={() => scrollToId(s.project === "pso" ? "flagship" : `project-${s.project}`)}
                            className={`mt-4 inline-flex items-center gap-1.5 text-sm font-medium transition hover:gap-2.5`}
                            style={{ color }}
                          >
                            Voir le projet <ArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    </Reveal>
                  </div>
                </div>
              );
            })}

            {/* prochaine étape */}
            <div className="relative md:grid md:grid-cols-2 md:gap-16">
              <motion.div
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true }}
                className="absolute top-6 left-[19px] z-10 grid h-10 w-10 -translate-x-1/2 place-items-center rounded-full border border-dashed border-white/40 bg-ink-950 text-white md:left-1/2"
              >
                <Rocket size={16} />
              </motion.div>
              <div className="pl-14 md:col-start-1 md:pr-4 md:pl-0 md:text-right">
                <Reveal>
                  <div className="relative ml-auto rounded-2xl border border-dashed border-white/15 p-6 md:p-7" style={{ maxWidth: 520 }}>
                    <div className="font-mono text-[11px] tracking-wider text-amber uppercase">Prochaine étape · 2027</div>
                    <h3 className="mt-3 font-display text-xl font-semibold text-white md:text-2xl">Du simulateur au robot réel</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-mist">
                      Déployer le contrôleur optimisé sur robot, élargir la validation (domain randomization, occlusions) et explorer
                      l'apprentissage par renforcement, dans le cadre d'un projet de fin d'études.
                    </p>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
