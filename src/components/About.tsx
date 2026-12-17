import { motion, useInView } from "motion/react";
import { Compass, FlaskConical, Gauge, GraduationCap, Languages, MapPin, Search, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { marquee } from "../data/content";
import { site } from "../data/site";
import { useLocalTime } from "../lib/useLocalTime";
import { Reveal, SectionHeading, Spotlight } from "./ui/primitives";

const termLines: { t: string; c?: string }[] = [
  { t: "$ ros2 run fortune profil", c: "text-white" },
  { t: "[INFO] nom ............ Fortune NGOMA" },
  { t: "[INFO] trajet ......... Kinshasa, RD Congo → Fès, Maroc" },
  { t: "[INFO] formation ...... Cycle ingénieur Robotique & Cobotique (2024 → 2027)" },
  { t: "[INFO] école .......... UEMF – EIDIA" },
  { t: "[INFO] stage .......... LMSD · USMBA (juin → août 2026)" },
  { t: "[INFO] focus .......... [robotique autonome, IA embarquée, commande, vision]" },
  { t: "[INFO] langues ........ [FR C2, EN B2, ES A2]" },
  { t: "[INFO] recherche ...... stage PFE 4 à 6 mois · février 2027" },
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
      <div className="min-h-[300px] space-y-1.5 p-5 font-mono text-[12.5px] leading-relaxed text-slate-400">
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


const milestones = [
  { y: "2022", t: "Bac scientifique", p: "Kinshasa, RD Congo" },
  { y: "2022 – 2024", t: "Classes préparatoires intégrées", p: "UEMF, Fès" },
  { y: "2024 – 2027", t: "Cycle ingénieur Robotique & Cobotique", p: "EIDIA, Fès" },
  { y: "Déc. 2026", t: "Prix d'excellence académique", p: "UESCOM · moyenne 17,77/20" },
  { y: "2027", t: "Mon PFE… peut-être chez vous ?", p: "4 à 6 mois, dès février", future: true },
];

/** De Kinshasa à Fès : un arc tracé au défilement. */
function Route() {
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const path = "M 300 150 C 250 40, 120 20, 40 46";
  return (
    <svg ref={ref} viewBox="0 0 340 180" className="w-full" role="img" aria-label="De Kinshasa à Fès, environ 4 800 km">
      <defs>
        <linearGradient id="route" x1="1" x2="0" y1="1" y2="0">
          <stop offset="0" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" strokeDasharray="3 6" />
      <motion.path
        d={path}
        fill="none"
        stroke="url(#route)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        animate={inView ? { pathLength: 1 } : {}}
        transition={{ duration: 2.2, ease: [0.65, 0, 0.35, 1], delay: 0.2 }}
      />
      {/* Kinshasa */}
      <circle cx="300" cy="150" r="5" fill="#fbbf24" />
      <circle cx="300" cy="150" r="11" fill="none" stroke="#fbbf24" strokeOpacity="0.35" />
      <text x="300" y="174" textAnchor="middle" className="fill-amber font-mono text-[10px]">Kinshasa</text>
      {/* Fès */}
      <motion.g initial={{ opacity: 0, scale: 0.4 }} animate={inView ? { opacity: 1, scale: 1 } : {}} transition={{ delay: 2.2, duration: 0.5 }} style={{ originX: "40px", originY: "46px" }}>
        <circle cx="40" cy="46" r="5" fill="#22d3ee" />
        <circle cx="40" cy="46" r="11" fill="none" stroke="#22d3ee" strokeOpacity="0.35" />
      </motion.g>
      <text x="40" y="24" textAnchor="middle" className="fill-cyan font-mono text-[10px]">Fès</text>
      <motion.text
        x="150"
        y="112"
        textAnchor="middle"
        className="fill-slate-300 font-hand text-[20px]"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ delay: 1.2, duration: 0.8 }}
      >
        ≈ 4 800 km
      </motion.text>
    </svg>
  );
}

function Portrait() {
  return (
    <div className="relative">
      <div className="absolute -inset-3 -z-10 rounded-[2rem] bg-gradient-to-br from-amber/25 via-violet/20 to-cyan/25 blur-2xl" />
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border border-white/10 bg-ink-900">
        {site.photo ? (
          <img src={site.photo} alt={`Portrait de ${site.name}`} width={800} height={1000} className="h-full w-full object-cover object-top" loading="lazy" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-[radial-gradient(circle_at_30%_20%,rgba(251,191,36,0.18),transparent_55%),radial-gradient(circle_at_80%_90%,rgba(34,211,238,0.2),transparent_55%)]">
            <span className="font-display text-[7rem] leading-none font-bold tracking-tighter text-transparent [-webkit-text-stroke:1.5px_rgba(255,255,255,0.5)]">FN</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/95 to-transparent p-5 pt-16">
          <div className="font-hand text-3xl text-amber -rotate-2">Fortune</div>
          <div className="text-xs text-mist">
            {site.origin} → {site.location}
          </div>
        </div>
      </div>
    </div>
  );
}

function NowCard() {
  const time = useLocalTime(site.timezone);
  const rows = [
    { icon: GraduationCap, t: "Dernière année du cycle ingénieur" },
    { icon: Search, t: site.availability.replace(/^Disponible pour un /, "Je cherche un ") },
    { icon: MapPin, t: `${site.location} · il est ${time} ici` },
    { icon: Languages, t: site.languages.map((l) => `${l.name} ${l.level}`).join(" · ") },
  ];
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-emerald uppercase">
        <span className="relative flex h-2 w-2">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-emerald" />
          <span className="relative h-2 w-2 rounded-full bg-emerald" />
        </span>
        En ce moment
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.t} className="flex gap-3 text-sm leading-snug text-slate-300">
            <r.icon size={16} className="mt-0.5 shrink-0 text-cyan" />
            {r.t}
          </li>
        ))}
      </ul>
    </div>
  );
}

const values = [
  { icon: Gauge, title: "Mesurer avant d'affirmer", text: "Fonctions de coût, scénarios de validation séparés, résultats reproductibles au chiffre près." },
  { icon: Compass, title: "Penser le système complet", text: "De la perception à l'actionneur : un robot fonctionne quand toute la chaîne fonctionne." },
  { icon: FlaskConical, title: "Simulation d'abord", text: "Gazebo et simulations sur mesure pour itérer vite et sans risque avant le robot réel." },
  { icon: Users, title: "Travailler en équipe", text: "Chef de projet sur HospiBot, stage en binôme, équipe de trois sur PV-CLIP : coordonner, documenter, livrer." },
];

export function About() {
  return (
    <section id="about" className="relative py-28 md:py-40">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="01"
          kicker="Profil"
          title="Derrière les robots, il y a une histoire."
          intro="Avant les fonctions de coût et les nœuds ROS 2, il y a un parcours, quelques convictions et beaucoup de curiosité. Voici le mien, en quelques lignes."
        />

        <div className="grid items-start gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="space-y-5 lg:sticky lg:top-28">
            <Reveal>
              <Portrait />
            </Reveal>
            <Reveal delay={0.1}>
              <NowCard />
            </Reveal>
          </div>

          <div>
            <div className="space-y-5 text-[17px] leading-relaxed text-slate-300">
              <Reveal>
                <p>
                  J'ai grandi à <span className="text-amber">Kinshasa</span>, en RD Congo, où j'ai obtenu mon bac scientifique en 2022. La même année, j'ai
                  parcouru près de 4 800 km pour rejoindre <span className="text-cyan">Fès</span> : la prépa intégrée de l'UEMF d'abord, puis le cycle
                  ingénieur Robotique & Cobotique de l'EIDIA, dont j'entame la dernière année. En décembre 2026, ce chemin a été récompensé :
                  l'UESCOM m'a désigné <span className="text-amber">meilleur étudiant congolais en sciences & techniques</span> au Maroc.
                </p>
              </Reveal>
              <Reveal delay={0.05}>
                <p>
                  Ce qui me fascine, c'est l'instant où un robot cesse d'exécuter une suite de commandes pour <em className="text-white">percevoir, décider
                  et agir</em> au milieu des humains, en sécurité. J'aime les problèmes qui se mesurent : une courbe de coût qui chute après une
                  optimisation m'en dit plus qu'une belle démo.
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <p>
                  Je n'ai presque jamais travaillé seul : chef de projet sur HospiBot, stage en binôme au LMSD, équipe de trois sur PV-CLIP, et une
                  année au bureau exécutif de l'UESCOM (plus de 100 membres) comme responsable IT & Finances. J'y ai appris qu'un projet tient autant
                  à l'écoute et à l'organisation qu'au code.
                </p>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="flex items-end gap-4 pt-2">
                  <span className="font-hand text-4xl text-amber -rotate-3">Fortune</span>
                  <svg viewBox="0 0 120 20" className="mb-2 w-24 text-amber/60" aria-hidden>
                    <motion.path
                      d="M2 14 C 30 2, 60 22, 118 6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.2, delay: 0.3 }}
                    />
                  </svg>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.1}>
              <div className="mt-10 grid items-center gap-6 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:grid-cols-[1fr_1.1fr]">
                <Route />
                <ol className="relative space-y-4 border-l border-white/10 pl-5">
                  {milestones.map((m) => (
                    <li key={m.y} className="relative">
                      <span
                        className={`absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full ${m.future ? "border border-dashed border-emerald bg-ink-950" : "bg-gradient-to-br from-amber to-cyan"}`}
                      />
                      <div className="font-mono text-[11px] text-slate-500">{m.y}</div>
                      <div className={`text-sm font-medium ${m.future ? "text-emerald" : "text-white"}`}>{m.t}</div>
                      <div className="text-xs text-mist">{m.p}</div>
                    </li>
                  ))}
                </ol>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-24 grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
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
