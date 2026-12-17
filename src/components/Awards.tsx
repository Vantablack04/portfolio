import type React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Award as AwardIcon, CalendarDays, Car, Check, ChevronLeft, ChevronRight, Cog, Hourglass, Layers, MapPin, Maximize2, Terminal, Trophy, X } from "lucide-react";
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

type Slide = { src: string; alt: string; title: string; caption: string; credit?: string };

const SLIDES: Slide[] = [
  ...award.gallery.map((g, k) => ({
    src: g.src,
    alt: `Honoris Day ${award.date} : ${g.title.toLowerCase()}`,
    title: `${String(k + 1).padStart(2, "0")} · ${g.title}`,
    caption: g.caption,
    credit: g.credit,
  })),
  {
    src: award.image,
    alt: `${award.certificate} décerné à Fortune NGOMA`,
    title: `${String(award.gallery.length + 1).padStart(2, "0")} · Le certificat`,
    caption: `${award.certificate} · ${award.title}`,
  },
];
const CERT_INDEX = SLIDES.length - 1;

function Lightbox({ index, onChange }: { index: number | null; onChange: (i: number | null) => void }) {
  const open = index !== null;
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChange(null);
      if (e.key === "ArrowRight") onChange(((index ?? 0) + 1) % SLIDES.length);
      if (e.key === "ArrowLeft") onChange(((index ?? 0) - 1 + SLIDES.length) % SLIDES.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, index, onChange]);
  const s = index !== null ? SLIDES[index] : null;
  const nav = (d: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(((index ?? 0) + d + SLIDES.length) % SLIDES.length);
  };
  return (
    <AnimatePresence>
      {s && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-ink-950/92 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onChange(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Honoris Day en images"
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={s.src}
              src={s.src}
              alt={s.alt}
              className="max-h-[78vh] w-auto max-w-full rounded-xl shadow-2xl shadow-amber/20"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
            />
          </AnimatePresence>
          <div className="max-w-2xl text-center" onClick={(e) => e.stopPropagation()}>
            <div className="font-mono text-xs tracking-wider text-amber uppercase">{s.title}</div>
            <div className="mt-1 text-sm text-slate-300">{s.caption}</div>
            {s.credit && <div className="mt-1 text-[11px] text-slate-500">Photo : {s.credit}</div>}
          </div>
          <button onClick={nav(-1)} className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 md:left-6" aria-label="Photo précédente">
            <ChevronLeft size={22} />
          </button>
          <button onClick={nav(1)} className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 md:right-6" aria-label="Photo suivante">
            <ChevronRight size={22} />
          </button>
          <button onClick={() => onChange(null)} className="absolute top-5 right-5 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20" aria-label="Fermer">
            <X size={20} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Awards() {
  const [idx, setIdx] = useState<number | null>(null);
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
            <button onClick={() => setIdx(CERT_INDEX)} className="group relative block w-full cursor-zoom-in text-left" aria-label="Agrandir le certificat">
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
                Le {award.date}, à l'{award.venue}, l'UESCOM (Union des Étudiants & Stagiaires Congolais au Maroc) célébrait la 3<sup>e</sup> édition
                de son Honoris Day, sous le patronage du {award.patron}. J'y ai reçu le Prix d'excellence académique dans la catégorie Sciences &
                Techniques.
              </p>
              <p className="mt-3 leading-relaxed text-mist">
                Ce prix distingue les étudiants congolais du Maroc ayant obtenu au moins {award.threshold}/20 de moyenne générale sur l'année{" "}
                {award.academicYear.replace("-", "–")}. J'ai terminé cette année, ma 2<sup>e</sup> du cycle ingénieur Robotique & Cobotique à l'UEMF,
                avec <span className="text-amber">17,77/20</span>, à la première place de ma promotion.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="mt-7 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-amber/20 bg-amber/15">
                {[
                  { v: <Counter to={award.average} decimals={2} suffix="/20" />, l: `moyenne ${award.academicYear}` },
                  { v: <>1<sup className="text-base">er</sup></>, l: "de ma promotion" },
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

        {/* ───────── La cérémonie en images ───────── */}
        <div className="mt-24">
          <Reveal>
            <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-amber uppercase">
              <span className="h-px w-8 bg-amber/60" /> Honoris Day · la cérémonie en images
            </div>
          </Reveal>
          <ol className="mt-6 grid gap-4 lg:grid-cols-[1.45fr_1fr_1fr]">
            {award.gallery.map((g, k) => (
              <Reveal key={g.src} delay={0.08 * k}>
                <li className="h-full">
                  <button
                    onClick={() => setIdx(k)}
                    className="group relative block h-72 w-full cursor-zoom-in overflow-hidden rounded-2xl border border-white/10 text-left md:h-[380px]"
                    aria-label={`Agrandir : ${g.title}`}
                  >
                    <img
                      src={g.src}
                      width={g.w}
                      height={g.h}
                      alt={`Honoris Day : ${g.title.toLowerCase()}`}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${k === 2 ? "object-[50%_40%]" : "object-center"}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-950/95 via-ink-950/20 to-transparent" />
                    <span className="absolute top-4 left-4 rounded-full bg-ink-950/70 px-3 py-1 font-mono text-[11px] text-amber backdrop-blur">
                      {String(k + 1).padStart(2, "0")} · {g.time}
                    </span>
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <div className="font-display text-lg font-semibold text-white">{g.title}</div>
                      <div className="mt-1 text-sm leading-snug text-slate-300">{g.caption}</div>
                    </div>
                  </button>
                </li>
              </Reveal>
            ))}
          </ol>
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

      <Lightbox index={idx} onChange={setIdx} />
    </section>
  );
}
