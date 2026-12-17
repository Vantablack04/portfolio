import { ArrowUp, ArrowUpRight, Check, Copy, Download, Mail, Phone } from "lucide-react";
import { useState } from "react";
import { site } from "../data/site";
import { useLocalTime } from "../lib/useLocalTime";
import { scrollToId } from "./Chrome";
import { GithubIcon, LinkedinIcon } from "./ui/icons";
import { Magnetic, Reveal, SplitText } from "./ui/primitives";

export function Contact() {
  const links = [
    { href: site.links.linkedin, label: "LinkedIn", sub: "linkedin.com/in/fortune-ngoma-292124363", icon: LinkedinIcon, show: true },
    { href: site.links.github, label: "GitHub", sub: "github.com/Vantablack04", icon: GithubIcon, show: true },
    { href: `tel:${site.links.phone.replace(/\s/g, "")}`, label: "Téléphone", sub: site.links.phone, icon: Phone, show: !!site.links.phone },
  ].filter((l) => l.show);
  const time = useLocalTime(site.timezone);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.links.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${site.links.email}`;
    }
  };

  return (
    <section id="contact" className="relative overflow-hidden pt-28 pb-10 md:pt-40">
      <div className="absolute bottom-0 left-1/2 -z-10 h-[600px] w-[1000px] -translate-x-1/2 translate-y-1/3 rounded-full bg-gradient-to-r from-cyan/20 via-violet/20 to-amber/10 blur-[120px]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal>
          <div className="mb-6 flex items-center gap-3 font-mono text-xs tracking-[0.25em] text-cyan uppercase">
            <span className="text-slate-500">07</span>
            <span className="h-px w-10 bg-gradient-to-r from-cyan to-transparent" />
            Contact
          </div>
        </Reveal>
        <h2 className="max-w-5xl font-display text-5xl leading-[0.95] font-bold tracking-tighter text-white md:text-8xl">
          <SplitText text="Construisons le prochain" /> <SplitText text="robot ensemble." className="text-gradient" delay={0.25} />
        </h2>
        <Reveal delay={0.2}>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mist">
            Je cherche un stage de fin d'études de 4 à 6 mois à partir de février 2027, en robotique autonome, IA embarquée ou commande.
            Une offre, un projet de recherche ou juste une question sur un de mes projets : écrivez-moi, je lis et je réponds à chaque message.
          </p>
        </Reveal>

        {site.links.email && (
          <Reveal delay={0.25}>
            <div className="mt-10 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${site.links.email}?subject=${encodeURIComponent("Prise de contact via votre portfolio")}`}
                className="group inline-flex items-center gap-3 rounded-2xl bg-gradient-to-r from-cyan to-violet px-6 py-4 font-display text-lg font-semibold text-ink-950 shadow-[0_0_40px_-8px_rgba(34,211,238,0.7)] transition hover:brightness-110 md:text-xl"
              >
                <Mail size={20} />
                {site.links.email}
              </a>
              <button
                onClick={copy}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.03] px-5 py-4 text-sm text-white transition hover:border-white/40"
                aria-live="polite"
              >
                {copied ? <Check size={16} className="text-emerald" /> : <Copy size={16} />}
                {copied ? "Adresse copiée" : "Copier l'adresse"}
              </button>
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Il est <span className="font-mono text-slate-300">{time}</span> à Fès en ce moment.
            </p>
          </Reveal>
        )}

        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {links.map((l, i) => (
            <Reveal key={l.label} delay={0.08 * i}>
              <a
                href={l.href}
                {...(l.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
                className="group glass flex items-center gap-4 rounded-2xl p-5 transition duration-300 hover:-translate-y-1 hover:border-white/25"
              >
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/5 text-white transition group-hover:bg-gradient-to-br group-hover:from-cyan group-hover:to-violet group-hover:text-ink-950">
                  <l.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display font-semibold text-white">{l.label}</span>
                  <span className="block truncate text-xs text-mist">{l.sub}</span>
                </span>
                <ArrowUpRight className="text-slate-500 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" size={18} />
              </a>
            </Reveal>
          ))}
          {site.links.cv && (
            <Reveal delay={0.24}>
              <Magnetic className="block h-full">
                <a href={site.links.cv} download className="flex h-full items-center justify-center gap-2 rounded-2xl bg-white p-5 font-medium text-ink-950 transition hover:bg-cyan">
                  <Download size={18} /> Télécharger mon CV
                </a>
              </Magnetic>
            </Reveal>
          )}
        </div>

        <Reveal delay={0.1}>
          <p className="mt-20 text-center font-hand text-3xl text-amber/90 md:text-4xl">Merci d'avoir pris le temps de me lire. À bientôt !</p>
        </Reveal>

        <footer className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 text-xs text-slate-500 md:flex-row">
          <span>
            © {new Date().getFullYear()} {site.name} · {site.role}
          </span>
          <span className="font-mono">Conçu et codé à Fès · React · Three.js · Motion</span>
          <button onClick={() => scrollToId("top")} className="inline-flex items-center gap-1.5 transition hover:text-white">
            Haut de page <ArrowUp size={14} />
          </button>
        </footer>
      </div>
    </section>
  );
}
