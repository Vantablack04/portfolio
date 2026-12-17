import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Camera, Cpu, Eye, FileText, Gauge, Maximize2, MoveRight, Sparkles, Target, Timer, Waves, X } from "lucide-react";
import { useEffect, useState } from "react";
import { pso } from "../data/content";
import { FollowSim } from "./demos/FollowSim";
import { FuzzyPlayground } from "./demos/FuzzyPlayground";
import { PsoSwarm } from "./demos/PsoSwarm";
import { GithubIcon } from "./ui/icons";
import { Counter, DemoFrame, Reveal, SectionHeading, Spotlight, Tag } from "./ui/primitives";

const constraints = [
  { icon: Eye, v: "±33°", l: "champ de vision de la caméra" },
  { icon: Timer, v: "0,3 s", l: "latence de perception" },
  { icon: Waves, v: "σ 4 cm", l: "bruit sur la distance" },
  { icon: Gauge, v: "τ 0,25 s", l: "dynamique des actionneurs" },
];

function Pipeline() {
  const blocks = [
    { icon: Camera, title: "Perception", file: "V2_1.py", lines: ["Depth Anything V2", "YOLOv8-pose", "modèle sténopé"], color: "#34d399" },
    { icon: Cpu, title: "Commande floue", file: "fuzzy.py", lines: ["Mamdani 5×5", "min-max, centroïde", "MF optimisées"], color: "#0ea5e9" },
    { icon: Target, title: "Action", file: "robot", lines: ["modèle unicycle", "saturation, lissage", "arrêt < 0,8 m"], color: "#fbbf24" },
  ];
  return (
    <div className="relative">
      <Reveal>
        <div className="mx-auto mb-4 max-w-xl rounded-2xl border border-violet/40 bg-violet/[0.06] p-4 text-center shadow-[0_0_60px_-20px_rgba(168,85,247,0.6)]">
          <div className="flex items-center justify-center gap-2 font-display font-semibold text-violet">
            <Sparkles size={16} /> Optimisation hors ligne : PSO.py
          </div>
          <div className="mt-1 text-xs text-mist">Simulation réaliste en boucle fermée · bruit rejoué à l'identique (Common Random Numbers)</div>
        </div>
      </Reveal>
      <div className="relative mx-auto mb-4 h-10 w-px">
        <div className="absolute inset-0 bg-gradient-to-b from-violet to-sky" />
        <motion.div
          className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white shadow-[0_0_10px_#fff]"
          animate={{ top: ["0%", "100%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeIn" }}
        />
        <span className="absolute top-1/2 left-4 -translate-y-1/2 font-mono text-[10px] whitespace-nowrap text-violet">15 paramètres</span>
      </div>
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        {blocks.map((b, i) => (
          <div key={b.title} className="contents">
            <Reveal delay={i * 0.12}>
              <div className="h-full rounded-2xl border bg-ink-900/80 p-4" style={{ borderColor: b.color + "55" }}>
                <div className="flex items-center gap-2 font-display font-semibold" style={{ color: b.color }}>
                  <b.icon size={16} /> {b.title}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-500">{b.file}</div>
                <ul className="mt-3 space-y-1 text-[13px] text-mist">
                  {b.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
            {i < 2 && (
              <div className="relative flex items-center justify-center py-1 md:px-1">
                <div className="relative h-6 w-px md:h-px md:w-10">
                  <div className="absolute inset-0 bg-white/20" />
                  <motion.div
                    className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_#fff] max-md:left-1/2 md:top-1/2"
                    animate={{ left: ["0%", "100%"] }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear", delay: i * 0.5 }}
                  />
                </div>
                <span className="absolute -top-1 hidden font-mono text-[9px] whitespace-nowrap text-slate-500 md:block">{i === 0 ? "d, θ" : "v, ω"}</span>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-center font-mono text-[11px] text-slate-500">↻ boucle fermée : le déplacement du robot modifie la scène perçue</p>
    </div>
  );
}

function ScenarioChart() {
  const [hover, setHover] = useState<number | null>(null);
  const max = 55;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-300">
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-500" /> Contrôleur d'origine
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky" /> Après PSO (approche mixte)
        </span>
      </div>
      <div className="space-y-3.5" role="table" aria-label="Coût de suivi par scénario, avant et après optimisation">
        {pso.scenarios.map((s, i) => {
          const gain = Math.round((1 - s.after / s.before) * 100);
          return (
            <div
              key={s.name}
              role="row"
              className={`relative grid grid-cols-[110px_1fr_auto] items-center gap-3 rounded-lg px-2 py-1 transition sm:grid-cols-[150px_1fr_auto] ${hover === i ? "bg-white/[0.04]" : ""}`}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              <div role="cell" className="text-[13px] text-slate-300">
                {s.name}
                {s.validation && <span className="ml-1.5 rounded bg-violet/15 px-1 py-px font-mono text-[9px] text-violet">VAL</span>}
              </div>
              <div role="cell" className="space-y-[2px]">
                <motion.div
                  className="h-2.5 rounded-r bg-slate-500"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(s.before / max) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.div
                  className="h-2.5 min-w-[3px] rounded-r bg-sky"
                  initial={{ width: 0 }}
                  whileInView={{ width: `${(s.after / max) * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.1, delay: 0.4 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div role="cell" className="w-[118px] text-right font-mono text-[11px] text-slate-400 tabular-nums">
                {s.before.toFixed(2)} → <span className="text-white">{s.after.toFixed(2)}</span>
                <span className="ml-1.5 text-emerald">−{gain}%</span>
              </div>
              {hover === i && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="pointer-events-none absolute -top-9 left-1/2 z-10 -translate-x-1/2 rounded-lg border border-white/10 bg-ink-800 px-3 py-1.5 text-[11px] whitespace-nowrap text-slate-200 shadow-xl"
                >
                  {s.name} : coût {s.before.toFixed(2)} → {s.after.toFixed(2)} ({s.validation ? "validation, jamais vu" : "entraînement"})
                </motion.div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-3 font-mono text-[10px] text-slate-500">Coût de suivi (sans unité, plus bas = mieux) · source : pso_best_params.json</div>
    </div>
  );
}

const demos = [
  { id: "sim", label: "Suivi en boucle fermée", hint: "Comparez les deux contrôleurs sur les scénarios du stage." },
  { id: "fuzzy", label: "Contrôleur flou interactif", hint: "Déplacez la personne et observez l'inférence de Mamdani." },
  { id: "pso", label: "Essaim particulaire", hint: "L'algorithme d'optimisation, particule par particule." },
] as const;

export function Flagship() {
  const [tab, setTab] = useState<(typeof demos)[number]["id"]>("sim");
  const [lightbox, setLightbox] = useState<number | null>(null);

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((v) => (v === null ? v : (v + 1) % pso.figures.length));
      if (e.key === "ArrowLeft") setLightbox((v) => (v === null ? v : (v - 1 + pso.figures.length) % pso.figures.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  return (
    <section id="flagship" className="relative py-28 md:py-40">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(14,165,233,0.07),transparent_65%)]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="03"
          kicker="Projet phare · Stage PFA"
          title="Apprendre à un robot à suivre une personne, puis l'optimiser."
          intro="Stage de recherche de deux mois au Laboratoire des Mathématiques et de Science des Données (LMSD, USMBA Fès), mené en binôme. Il prolonge directement le projet de suivi de personne commencé à l'EIDIA."
        />

        {/* de l'université au laboratoire */}
        <Reveal>
          <div className="grid items-stretch gap-4 md:grid-cols-[1fr_auto_1fr]">
            <div className="glass rounded-2xl p-6">
              <div className="font-mono text-[11px] tracking-wider text-violet uppercase">Point de départ · EIDIA</div>
              <h3 className="mt-2 font-display text-xl font-semibold text-white">Un contrôleur flou réglé à la main</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">
                Détection YOLOv8, suivi ByteTrack et fusion LiDAR 2D + caméra RGB sous ROS 2, puis un contrôleur de Mamdani de 25 règles.
                Ses fonctions d'appartenance utilisaient des valeurs rondes choisies par expertise : distance « moyenne » centrée sur 3,5 m, angles extrêmes au-delà de ±40°.
              </p>
            </div>
            <div className="grid place-items-center">
              <motion.div
                animate={{ x: [0, 6, 0] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/5 text-white max-md:rotate-90"
              >
                <MoveRight size={20} />
              </motion.div>
            </div>
            <div className="border-glow rounded-2xl bg-ink-900/70 p-6">
              <div className="font-mono text-[11px] tracking-wider text-amber uppercase">Question de recherche · LMSD</div>
              <h3 className="mt-2 font-display text-xl font-semibold text-white">Le régler automatiquement, sans toucher aux règles</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">
                Comment recaler les 15 nœuds des fonctions d'appartenance pour minimiser un coût de suivi réaliste, tout en gardant
                une base de règles lisible et une bonne généralisation ?
              </p>
            </div>
          </div>
        </Reveal>

        {/* contraintes réelles */}
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {constraints.map((c, i) => (
            <Reveal key={c.l} delay={i * 0.06}>
              <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-3.5">
                <c.icon size={18} className="shrink-0 text-cyan" />
                <div>
                  <div className="font-display font-semibold text-white">{c.v}</div>
                  <div className="text-[11px] leading-tight text-mist">{c.l}</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {/* architecture */}
        <div className="mt-24">
          <Reveal>
            <h3 className="mb-8 text-center font-display text-2xl font-semibold text-white md:text-3xl">Architecture du système</h3>
          </Reveal>
          <Pipeline />
        </div>

        {/* démos */}
        <div className="mt-24">
          <Reveal>
            <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h3 className="font-display text-2xl font-semibold text-white md:text-3xl">Voir le travail en action</h3>
                <p className="mt-2 text-sm text-mist">{demos.find((d) => d.id === tab)!.hint}</p>
              </div>
              <div className="flex w-fit flex-wrap rounded-xl border border-white/10 bg-white/[0.03] p-1">
                {demos.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setTab(d.id)}
                    className={`relative rounded-lg px-3.5 py-2 text-sm transition ${tab === d.id ? "text-ink-950" : "text-slate-300 hover:text-white"}`}
                  >
                    {tab === d.id && (
                      <motion.span layoutId="demo-tab" className="absolute inset-0 rounded-lg bg-gradient-to-r from-cyan to-sky" transition={{ type: "spring", stiffness: 380, damping: 30 }} />
                    )}
                    <span className="relative">{d.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal>
            <DemoFrame video={tab === "sim" ? pso.video || undefined : undefined} label={`demo/${tab}`}>
              <AnimatePresence mode="wait">
                <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                  {tab === "sim" && <FollowSim />}
                  {tab === "fuzzy" && <FuzzyPlayground />}
                  {tab === "pso" && <PsoSwarm />}
                </motion.div>
              </AnimatePresence>
            </DemoFrame>
          </Reveal>
        </div>

        {/* résultats */}
        <div className="mt-24 grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Reveal>
              <h3 className="font-display text-2xl font-semibold text-white md:text-3xl">Résultats</h3>
              <p className="mt-2 text-sm text-mist">Simulation déterministe : 4 scénarios d'entraînement, 2 scénarios de validation tenus à l'écart.</p>
            </Reveal>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { n: <Counter to={92} prefix="−" suffix=" %" />, l: "coût à l'entraînement", c: "text-gradient" },
                { n: <Counter to={95.4} decimals={1} prefix="−" suffix=" %" />, l: "coût en validation", c: "text-gradient" },
                { n: <Counter to={0} />, l: "collision sur 6 scénarios", c: "text-gradient-warm" },
                { n: <Counter to={0} suffix=" %" />, l: "perte de cible (contre 26 à 90 %)", c: "text-gradient-warm" },
              ].map((k, i) => (
                <Reveal key={i} delay={i * 0.07}>
                  <Spotlight className="glass rounded-2xl p-5">
                    <div className={`font-display text-4xl font-bold tabular-nums ${k.c}`}>{k.n}</div>
                    <div className="mt-1 text-xs text-mist">{k.l}</div>
                  </Spotlight>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.2}>
              <div className="mt-3 overflow-hidden rounded-2xl border border-white/10">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-white/[0.04] font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                    <tr>
                      <th className="px-4 py-2.5 font-normal">Approche</th>
                      <th className="px-2 py-2.5 font-normal">Coût</th>
                      <th className="px-2 py-2.5 font-normal">Entr.</th>
                      <th className="px-4 py-2.5 font-normal">Valid.</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300 tabular-nums">
                    <tr className="border-t border-white/5">
                      <td className="px-4 py-2.5">Trapézoïdale</td>
                      <td className="px-2">13,09 → 1,663</td>
                      <td className="px-2">−87 %</td>
                      <td className="px-4">−94,7 %</td>
                    </tr>
                    <tr className="border-t border-white/5 bg-sky/[0.06]">
                      <td className="px-4 py-2.5 font-medium text-white">
                        Mixte <span className="ml-1 rounded bg-sky/20 px-1.5 py-px font-mono text-[9px] text-sky">RETENUE</span>
                      </td>
                      <td className="px-2 text-white">17,92 → 1,490</td>
                      <td className="px-2 text-white">−92 %</td>
                      <td className="px-4 text-white">−95,4 %</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <div className="glass h-full rounded-2xl p-6">
              <div className="mb-5 font-display text-lg font-semibold text-white">Coût par scénario</div>
              <ScenarioChart />
              <ul className="mt-6 space-y-2 border-t border-white/5 pt-5 text-[13px] leading-relaxed text-mist">
                <li>
                  <span className="text-white">Pas de surapprentissage.</span> Le gain en validation (−95 %) est au moins égal au gain à l'entraînement.
                </li>
                <li>
                  <span className="text-white">Reproductible.</span> Une nouvelle exécution redonne exactement le coût final de 1,4898.
                </li>
                <li>
                  <span className="text-white">Fidèle.</span> Le moteur vectorisé reste équivalent à scikit-fuzzy (écart max. 0,003 m/s).
                </li>
              </ul>
            </div>
          </Reveal>
        </div>

        {/* méthode */}
        <div className="mt-24 grid gap-4 md:grid-cols-3">
          {[
            {
              t: "Encodage contraint",
              d: "15 paramètres décodés en partitions toujours valides : couverture complète, ordre et symétrie gauche/droite. L'optimum reste interprétable.",
            },
            {
              t: "Coût multi-critères",
              d: "Erreur de distance, erreur d'angle (×2), à-coups, perte de cible (×6) et collision (×60), moyennés sur 4 scénarios variés.",
            },
            {
              t: "Common Random Numbers",
              d: "Bruit tiré une fois par scénario et rejoué pour chaque particule : le coût devient déterministe et la comparaison équitable.",
            },
          ].map((m, i) => (
            <Reveal key={m.t} delay={i * 0.08}>
              <div className="h-full rounded-2xl border border-white/5 bg-gradient-to-b from-white/[0.04] to-transparent p-6">
                <div className="font-mono text-xs text-cyan">0{i + 1}</div>
                <div className="mt-2 font-display text-lg font-semibold text-white">{m.t}</div>
                <p className="mt-2 text-sm leading-relaxed text-mist">{m.d}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* galerie */}
        <div className="mt-24">
          <Reveal>
            <div className="mb-6 flex items-end justify-between">
              <h3 className="font-display text-2xl font-semibold text-white md:text-3xl">Figures du rapport</h3>
              <span className="hidden text-xs text-slate-500 sm:block">Cliquez pour agrandir · flèches ← → pour naviguer</span>
            </div>
          </Reveal>
          <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
            {pso.figures.map((fig, i) => (
              <Reveal key={fig.src} delay={(i % 3) * 0.06} className="mb-4 break-inside-avoid">
                <button onClick={() => setLightbox(i)} className="group block w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-900 text-left">
                  <div className="relative overflow-hidden bg-[#fbfbf9]">
                    <motion.img layoutId={`fig-${i}`} src={fig.src} alt={fig.title} width={fig.w} height={fig.h} loading="lazy" className="h-auto w-full transition duration-700 group-hover:scale-[1.04]" />
                    <div className="absolute inset-0 grid place-items-center bg-ink-950/0 opacity-0 transition group-hover:bg-ink-950/30 group-hover:opacity-100">
                      <Maximize2 className="text-white drop-shadow" />
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="font-display text-sm font-semibold text-white">{fig.title}</div>
                    <div className="mt-1 text-xs leading-relaxed text-mist">{fig.caption}</div>
                  </div>
                </button>
              </Reveal>
            ))}
          </div>
        </div>

        {/* limites + liens */}
        <div className="mt-20 grid gap-4 lg:grid-cols-2">
          <Reveal>
            <div className="h-full rounded-2xl border border-white/5 bg-white/[0.02] p-6">
              <div className="font-display text-lg font-semibold text-white">Limites assumées</div>
              <ul className="mt-3 space-y-2 text-sm text-mist">
                <li>• Validation en simulation uniquement : pas encore d'essai sur robot réel.</li>
                <li>• Deux scénarios de validation, avec un bruit gaussien stationnaire.</li>
                <li>• Vitesse humaine réelle (jusqu'à 1,4 m/s) et occlusions non modélisées.</li>
              </ul>
              <div className="mt-5 font-display text-lg font-semibold text-white">Perspectives</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Essais sur robot", "Domain randomization", "CMA-ES / algorithme génétique", "Optimisation perception + commande", "Apprentissage par renforcement", "ANFIS"].map((t) => (
                  <Tag key={t}>{t}</Tag>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="flex h-full flex-col justify-between gap-6 rounded-2xl border border-white/10 bg-gradient-to-br from-sky/10 via-transparent to-violet/10 p-6">
              <div>
                <div className="font-display text-lg font-semibold text-white">Code, rapport et crédits</div>
                <p className="mt-2 text-sm leading-relaxed text-mist">
                  Travail réalisé en binôme avec <span className="text-white">Lacina SIDIBE</span>, sous la direction de{" "}
                  <span className="text-white">M. Karim ELMOUTAOUKIL</span> (LMSD). Code sous licence MIT, citable via CITATION.cff.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Python", "NumPy", "scikit-fuzzy", "Ultralytics YOLOv8", "Depth Anything V2", "OpenCV", "Matplotlib"].map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={pso.repo} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-ink-950 transition hover:bg-cyan">
                  <GithubIcon className="h-4 w-4" /> Code source <ArrowUpRight size={15} />
                </a>
                <a
                  href={pso.report}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-white transition hover:border-white/40"
                >
                  <FileText size={15} /> Rapport de stage (PDF)
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>

      {/* visionneuse */}
      <AnimatePresence>
        {lightbox !== null && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-ink-950/90 p-4 backdrop-blur-md md:p-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            data-lenis-prevent
          >
            <button className="absolute top-5 right-5 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20" aria-label="Fermer">
              <X size={20} />
            </button>
            <div className="flex max-h-full max-w-5xl flex-col items-center" onClick={(e) => e.stopPropagation()}>
              <motion.img
                layoutId={`fig-${lightbox}`}
                src={pso.figures[lightbox].src}
                alt={pso.figures[lightbox].title}
                className="max-h-[78vh] w-auto rounded-xl bg-[#fbfbf9] object-contain"
              />
              <div className="mt-4 text-center">
                <div className="font-display font-semibold text-white">{pso.figures[lightbox].title}</div>
                <div className="mt-1 text-sm text-mist">{pso.figures[lightbox].caption}</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
