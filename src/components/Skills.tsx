import { Bot, BrainCircuit, Code2, Eye, Globe, Wrench } from "lucide-react";
import { skills } from "../data/content";
import { Reveal, SectionHeading, Spotlight } from "./ui/primitives";

const ICONS = { bot: Bot, brain: BrainCircuit, eye: Eye, code: Code2, globe: Globe, wrench: Wrench };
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
              <Reveal key={g.title} delay={(i % 3) * 0.08} className={i === 0 ? "lg:row-span-2" : ""}>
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
            <div className="flex h-full flex-col justify-between rounded-2xl border border-dashed border-white/15 p-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">Langues & savoir-être</h3>
                <p className="mt-3 text-sm leading-relaxed text-mist">
                  Rigueur expérimentale, autonomie, rédaction technique, coordination d'équipe et communication avec un encadrant de
                  recherche.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] text-slate-300">
                <span className="rounded-full border border-white/10 px-3 py-1">Français</span>
                <span className="rounded-full border border-white/10 px-3 py-1">Anglais technique</span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
