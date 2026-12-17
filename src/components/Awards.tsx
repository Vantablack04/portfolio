import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Award as AwardIcon, CalendarDays, Car, Check, Cog, Hourglass, Layers, MapPin, Maximize2, Terminal, Trophy, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { award, otherCourses, selfDrivingTrack, type Course } from "../data/content";
import { scrollToId } from "./Chrome";
import { Counter, Reveal, SectionHeading, Spotlight, Tag } from "./ui/primitives";

const COURSE_ICONS = { terminal: Terminal, layers: Layers, arm: Cog };

function status(c: Course) {
  if (c.certificate) return { label: "Certifié", tone: "text-emerald" };
  if (c.progress > 0) return { label: `En cours · ${c.progress} %`, tone: "text-amber" };
  return { label: "Inscrit · à venir", tone: "text-slate-400" };
}

/** Anneau de progression ; coche une fois le certificat obtenu. */
function Ring({ c, label, color = "#22d3ee" }: { c: Course; label: ReactNode; color?: string }) {
  const r = 22;
  const len = 2 * Math.PI * r;
  const done = !!c.certificate;
  const pct = done ? 100 : c.progress;
  return (
    <div className="relative grid h-14 w-14 shrink-0 place-items-center">
      <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90">
        <circle cx="28" cy="28" r={r} fill="#0b0f19" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <motion.circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={done ? "#34d399" : color}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={len}
          initial={{ strokeDashoffset: len }}
          whileInView={{ strokeDashoffset: len * (1 - pct / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        />
      </svg>
      <span className="relative font-mono text-[11px] text-white">{done ? <Check size={18} className="text-emerald" /> : pct > 0 ? `${pct}%` : label}</span>
    </div>
  );
}

function Lightbox({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] grid place-items-center bg-ink-950/90 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={award.certificate}
        >
          <motion.img
            src={award.image}
            alt={`${award.certificate} décerné à Fortune NGOMA`}
            className="max-h-[88vh] w-auto max-w-full rounded-xl shadow-2xl shadow-amber/20"
            initial={{ scale: 0.92, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 220, damping: 24 }}
          />
          <button onClick={onClose} className="absolute top-5 right-5 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20" aria-label="Fermer">
            <X size={20} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Awards() {
  const [open, setOpen] = useState(false);
  const all = [...selfDrivingTrack, ...otherCourses];
  const inProgress = all.filter((c) => !c.certificate && c.progress > 0).length;
  const certified = all.filter((c) => c.certificate).length;

  return (
    <section id="awards" className="relative py-28 md:py-40">
      <div className="pointer-events-none absolute top-40 left-1/2 -z-10 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-amber/[0.07] blur-[120px]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="06"
          kicker="Distinctions & certifications"
          title="Récompensé pour le travail, toujours en train d'apprendre."
          intro="Une distinction qui me tient à cœur, et les formations que je suis en parallèle de ma dernière année pour aller plus loin en robotique autonome."
        />

        {/* ───────── Distinction ───────── */}
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <Reveal>
            <button onClick={() => setOpen(true)} className="group relative block w-full cursor-zoom-in text-left" aria-label="Agrandir le certificat">
              <div className="absolute -inset-5 -z-10 rounded-[2rem] bg-gradient-to-br from-amber/40 via-pink/15 to-violet/30 opacity-60 blur-3xl transition duration-700 group-hover:opacity-90" />
              <motion.div
                className="relative overflow-hidden rounded-2xl border border-amber/30 bg-ink-900 p-2 shadow-2xl shadow-black/50"
                initial={{ rotate: -2.5 }}
                whileHover={{ rotate: 0, scale: 1.015 }}
                transition={{ type: "spring", stiffness: 160, damping: 18 }}
              >
                <img
                  src={award.image}
                  width={award.imageSize.w}
                  height={award.imageSize.h}
                  alt={`${award.certificate} : ${award.title}`}
                  loading="lazy"
                  className="h-auto w-full rounded-xl"
                />
                {/* reflet qui balaie le certificat */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
                <span className="absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-full bg-ink-950/80 px-3 py-1.5 text-xs text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <Maximize2 size={13} /> Agrandir
                </span>
              </motion.div>
              {/* médaille */}
              <motion.div
                className="absolute -top-6 -right-3 grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-amber via-yellow-300 to-amber text-ink-950 shadow-[0_0_40px_-4px_rgba(251,191,36,0.8)] md:-right-6"
                initial={{ scale: 0, rotate: -40 }}
                whileInView={{ scale: 1, rotate: 0 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 200, damping: 12, delay: 0.4 }}
              >
                <div className="grid h-[68px] w-[68px] place-items-center rounded-full border-2 border-dashed border-ink-950/25">
                  <Trophy size={30} strokeWidth={2.2} />
                </div>
              </motion.div>
            </button>
          </Reveal>

          <div>
            <Reveal>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] tracking-wider text-amber uppercase">
                <span className="inline-flex items-center gap-1.5">
                  <AwardIcon size={14} /> Prix d'excellence académique
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-400 normal-case">
                  <CalendarDays size={13} /> {award.date}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-400 normal-case">
                  <MapPin size={13} /> {award.place}
                </span>
              </div>
              <h3 className="mt-4 font-display text-3xl leading-tight font-semibold tracking-tight text-white md:text-[2.6rem]">
                Meilleur étudiant congolais <span className="text-gradient-warm">en sciences & techniques</span>
              </h3>
              <p className="mt-5 leading-relaxed text-mist">
                Lors de l'{award.event.split(" · ")[1]}, organisé par l'UESCOM, j'ai reçu le certificat d'excellence académique dans la catégorie
                Sciences & Techniques. Ce prix distingue les étudiants congolais du Maroc ; je l'ai obtenu avec une moyenne générale de 17,77/20 en
                2<sup>e</sup> année du cycle ingénieur Robotique & Cobotique à l'Université Euro-Méditerranéenne de Fès.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-7 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-amber/20 bg-amber/15">
                {[
                  { v: <Counter to={award.average} decimals={2} suffix="/20" />, l: "moyenne générale" },
                  { v: <>2<sup className="text-base">e</sup> année</>, l: "cycle ingénieur" },
                  { v: <>UMB #3</>, l: "Honoris Day" },
                ].map((s, i) => (
                  <div key={i} className="bg-ink-950/90 px-4 py-4">
                    <div className="font-display text-xl font-semibold text-amber tabular-nums md:text-2xl">{s.v}</div>
                    <div className="mt-0.5 text-xs text-mist">{s.l}</div>
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal delay={0.18}>
              <figure className="mt-7 border-l-2 border-amber/60 pl-5">
                <blockquote className="font-hand text-2xl leading-snug text-slate-200 md:text-[1.7rem]">« {award.quote} »</blockquote>
                <figcaption className="mt-2 text-xs text-slate-500">Extrait du certificat · {award.org}</figcaption>
              </figure>
            </Reveal>
          </div>
        </div>

        {/* ───────── Formations en ligne ───────── */}
        <div className="mt-32">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h3 className="font-display text-2xl font-semibold text-white md:text-3xl">Certifications en cours</h3>
                <p className="mt-3 leading-relaxed text-mist">
                  {all.length} formations Udemy que je suis en parallèle de ma dernière année : conduite autonome, navigation, manipulateurs, ROS 2
                  Jazzy. Chaque certificat sera ajouté ici dès son obtention.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 font-mono text-[11px]">
                <span className="rounded-full border border-white/10 px-3 py-1 text-slate-300">{all.length} formations</span>
                {inProgress > 0 && <span className="rounded-full border border-amber/30 bg-amber/10 px-3 py-1 text-amber">{inProgress} en cours</span>}
                {certified > 0 && <span className="rounded-full border border-emerald/30 bg-emerald/10 px-3 py-1 text-emerald">{certified} certifiée(s)</span>}
              </div>
            </div>
          </Reveal>

          {/* parcours Self Driving & ROS 2 */}
          <Reveal delay={0.08}>
            <div className="glass mt-10 rounded-3xl p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-cyan/25 to-violet/25 text-cyan">
                  <Car size={24} />
                </div>
                <div>
                  <div className="font-mono text-[11px] tracking-wider text-cyan uppercase">Parcours · 4 modules</div>
                  <div className="font-display text-xl font-semibold text-white">Self Driving and ROS 2 – Learn by Doing!</div>
                  <div className="text-sm text-mist">{selfDrivingTrack[0].instructors} · Udemy</div>
                </div>
              </div>

              <ol className="relative mt-8 grid gap-6 md:grid-cols-4 md:gap-4">
                <span className="absolute top-7 right-[12%] left-[12%] hidden h-px bg-gradient-to-r from-cyan/60 via-violet/40 to-white/10 md:block" />
                {selfDrivingTrack.map((c, i) => {
                  const st = status(c);
                  return (
                    <motion.li
                      key={c.title}
                      className="relative flex gap-4 md:flex-col md:items-center md:text-center"
                      initial={{ opacity: 0, y: 16 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.1 * i, duration: 0.6 }}
                    >
                      <Ring c={c} label={String(i + 1).padStart(2, "0")} />
                      <div>
                        <div className="font-medium text-white">{c.short}</div>
                        <div className={`mt-0.5 font-mono text-[11px] ${st.tone}`}>{st.label}</div>
                        <div className="mt-2 flex flex-wrap gap-1.5 md:justify-center">
                          {c.topics.map((t) => (
                            <Tag key={t}>{t}</Tag>
                          ))}
                        </div>
                        {c.related && (
                          <button
                            onClick={() => scrollToId(c.related!.target)}
                            className="mt-2 inline-flex items-center gap-1 text-xs text-cyan transition hover:text-white"
                          >
                            Mis en pratique : {c.related.label} <ArrowRight size={12} />
                          </button>
                        )}
                        {c.certificate && (
                          <a href={c.certificate} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-emerald">
                            Voir le certificat <ArrowRight size={12} />
                          </a>
                        )}
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            </div>
          </Reveal>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {otherCourses.map((c, i) => {
              const Icon = COURSE_ICONS[c.icon];
              const st = status(c);
              return (
                <Reveal key={c.title} delay={0.08 * i}>
                  <Spotlight tilt className="glass flex h-full flex-col rounded-2xl p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="grid h-11 w-11 place-items-center rounded-xl bg-violet/15 text-violet">
                        <Icon size={22} />
                      </div>
                      <Ring c={c} label={<Hourglass size={16} className="text-slate-500" />} color="#a855f7" />
                    </div>
                    <div className="mt-5 font-display text-lg font-semibold text-white">{c.short}</div>
                    <div className="mt-1 text-sm leading-snug text-mist">{c.title}</div>
                    <div className="mt-auto pt-5">
                      <div className="text-xs text-slate-500">{c.instructors} · Udemy</div>
                      <div className={`mt-1 font-mono text-[11px] ${st.tone}`}>{st.label}</div>
                      {c.certificate && (
                        <a href={c.certificate} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-emerald">
                          Voir le certificat <ArrowRight size={12} />
                        </a>
                      )}
                    </div>
                  </Spotlight>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>

      <Lightbox open={open} onClose={() => setOpen(false)} />
    </section>
  );
}
