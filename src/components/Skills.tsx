import { motion } from "motion/react";
import { Bot, BrainCircuit, Code2, Cpu, Eye, Wrench } from "lucide-react";
import { skills } from "../data/content";
import { site } from "../data/site";
import { Reveal, SectionHeading, Spotlight } from "./ui/primitives";

const ICONS = { bot: Bot, brain: BrainCircuit, eye: Eye, code: Code2, cpu: Cpu, wrench: Wrench };
const COLORS = ["#22d3ee", "#a855f7", "#34d399", "#fbbf24", "#f472b6"];

export function Skills() {
  return (
    <section id="skills" className="relative py-28 md:py-40">
      <div className="absolute inset-0 -z-10 grid-bg opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="05"
          kicker="Compétences"
          title="Des compétences démontrées, pas déclarées."
          intro="Pas de jauge arbitraire : chaque compétence renvoie au projet où je l'ai mise en œuvre."
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((g, i) => {
            const Icon = ICONS[g.icon];
            const c = COLORS[i % COLORS.length];
            return (
              <Reveal key={g.title} delay={(i % 3) * 0.08}>
                <Spotlight tilt className="glass h-full rounded-2xl p-6">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: c + "1f", color: c }}>
                      <Icon size={22} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">{g.title}</h3>
                  </div>
                  <ul className="mt-5 space-y-3">
                    {g.items.map((s) => (
                      <li key={s.name} className="group">
                        <div className="text-[15px] text-slate-200">{s.name}</div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {s.usedIn.map((u) => (
                            <span key={u} className="rounded-md px-1.5 py-px font-mono text-[10px]" style={{ background: c + "14", color: c }}>
                              {u}
                            </span>
                          ))}
                        </div>
                      </li>
                    ))}
                  </ul>
                </Spotlight>
              </Reveal>
            );
          })}
          <Reveal delay={0.16}>
            <div className="flex h-full flex-col gap-6 rounded-2xl border border-dashed border-white/15 p-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Langues</h3>
                <div className="mt-4 space-y-3">
                  {site.languages.map((l) => (
                    <div key={l.name}>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-200">{l.name}</span>
                        <span className="font-mono text-xs text-cyan">{l.level}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-cyan to-violet"
                          initial={{ width: 0 }}
                          whileInView={{ width: `${l.pct}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Savoir-être</h3>
                <div className="mt-3 flex flex-wrap gap-2 text-[13px] text-slate-300">
                  {["Rigueur", "Esprit d'analyse", "Travail en équipe", "Gestion de projet", "Autonomie", "Sens des responsabilités"].map((q) => (
                    <span key={q} className="rounded-full border border-white/10 px-3 py-1">
                      {q}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
