import { motion, useInView } from "motion/react";
import { Compass, FlaskConical, Gauge, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { marquee } from "../data/content";
import { site } from "../data/site";
import { Reveal, SectionHeading, Spotlight } from "./ui/primitives";

const termLines: { t: string; c?: string }[] = [
  { t: "$ ros2 run fortune profil", c: "text-white" },
  { t: "[INFO] nom ............ Fortune NGOMA" },
  { t: "[INFO] formation ...... Cycle ingénieur Robotique & Cobotique" },
  { t: "[INFO] école .......... UEMF – EIDIA, Fès" },
  { t: "[INFO] stage .......... LMSD · USMBA (juin → août 2026)" },
  { t: "[INFO] focus .......... [navigation, commande floue, optimisation, vision]" },
  { t: "[INFO] langages ....... [Python, C++]" },
  { t: "[ OK ] prêt pour le prochain défi", c: "text-emerald" },
];

function Terminal() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    if (!inView) return;
    let line = 0,
      ch = 0;
    const out: string[] = [];
    const id = setInterval(() => {
      if (line >= termLines.length) return clearInterval(id);
      const full = termLines[line].t;
      const step = line === 0 ? 1 : 4;
      ch = Math.min(ch + step, full.length);
      out[line] = full.slice(0, ch);
      setShown([...out]);
      if (ch >= full.length) {
        line++;
        ch = 0;
      }
    }, 22);
    return () => clearInterval(id);
  }, [inView]);
  return (
    <div ref={ref} className="overflow-hidden rounded-2xl border border-white/10 bg-ink-900/90 shadow-2xl shadow-cyan/5">
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald/70" />
        <span className="ml-3 font-mono text-[11px] text-slate-500">fortune@robotics: ~/ros2_ws</span>
      </div>
      <div className="min-h-[260px] space-y-1.5 p-5 font-mono text-[12.5px] leading-relaxed text-slate-400">
        {shown.map((l, i) => (
          <div key={i} className={termLines[i].c}>
            {l.startsWith("[INFO]") ? (
              <>
                <span className="text-cyan">[INFO]</span>
                {l.slice(6)}
              </>
            ) : (
              l
            )}
            {i === shown.length - 1 && <span className="ml-0.5 inline-block h-3.5 w-2 translate-y-0.5 animate-pulse bg-cyan" />}
          </div>
        ))}
      </div>
    </div>
  );
}

const values = [
  { icon: Gauge, title: "Mesurer avant d'affirmer", text: "Fonctions de coût, scénarios de validation séparés, résultats reproductibles au chiffre près." },
  { icon: Compass, title: "Penser le système complet", text: "De la perception à l'actionneur : un robot fonctionne quand toute la chaîne fonctionne." },
  { icon: FlaskConical, title: "Simulation d'abord", text: "Gazebo et simulations sur mesure pour itérer vite et sans risque avant le robot réel." },
  { icon: Users, title: "Travailler en équipe", text: "Chef de projet sur HospiBot, stage en binôme : coordonner, documenter, livrer." },
];

export function About() {
  return (
    <section id="about" className="relative py-28 md:py-40">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="01"
          kicker="Profil"
          title="Ingénieur en devenir, passionné de robots autonomes."
          intro={`Élève-ingénieur en Robotique & Cobotique à l'${site.school}, je m'intéresse à ce qui permet à un robot mobile de se déplacer seul et en sécurité parmi les humains : la perception, la navigation et surtout la commande, que je règle par l'optimisation plutôt qu'à l'intuition.`}
        />

        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <Terminal />
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={0.08 * i}>
                <Spotlight className="glass h-full rounded-2xl p-5 transition-colors hover:border-white/20">
                  <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan/20 to-violet/20 text-cyan">
                    <v.icon size={20} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{v.text}</p>
                </Spotlight>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      {/* bandeau défilant */}
      <div className="relative mt-24 overflow-hidden border-y border-white/5 bg-white/[0.015] py-6 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <motion.div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {[...marquee, ...marquee].map((m, i) => (
            <span key={i} className="flex items-center gap-12 font-display text-2xl font-medium text-slate-500 md:text-3xl">
              {m}
              <span className="text-cyan/50">✦</span>
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
