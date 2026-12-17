import { ArrowUp, ArrowUpRight, Download, Mail } from "lucide-react";
import { site } from "../data/site";
import { scrollToId } from "./Chrome";
import { GithubIcon, LinkedinIcon } from "./ui/icons";
import { Magnetic, Reveal, SplitText } from "./ui/primitives";

export function Contact() {
  const links = [
    { href: site.links.linkedin, label: "LinkedIn", sub: "linkedin.com/in/fortune-ngoma", icon: LinkedinIcon, show: true },
    { href: site.links.github, label: "GitHub", sub: "github.com/Vantablack04", icon: GithubIcon, show: true },
    { href: `mailto:${site.links.email}`, label: "E-mail", sub: site.links.email, icon: Mail, show: !!site.links.email },
  ].filter((l) => l.show);

  return (
    <section id="contact" className="relative overflow-hidden pt-28 pb-10 md:pt-40">
      <div className="absolute bottom-0 left-1/2 -z-10 h-[600px] w-[1000px] -translate-x-1/2 translate-y-1/3 rounded-full bg-gradient-to-r from-cyan/20 via-violet/20 to-amber/10 blur-[120px]" />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <Reveal>
          <div className="mb-6 flex items-center gap-3 font-mono text-xs tracking-[0.25em] text-cyan uppercase">
            <span className="text-slate-500">06</span>
            <span className="h-px w-10 bg-gradient-to-r from-cyan to-transparent" />
            Contact
          </div>
        </Reveal>
        <h2 className="max-w-5xl font-display text-5xl leading-[0.95] font-bold tracking-tighter text-white md:text-8xl">
          <SplitText text="Construisons le prochain" /> <SplitText text="robot ensemble." className="text-gradient" delay={0.25} />
        </h2>
        <Reveal delay={0.2}>
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mist">
            Stage de fin d'études, projet de recherche ou simple échange autour de la robotique mobile : je réponds avec plaisir.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-3 md:grid-cols-3">
          {links.map((l, i) => (
            <Reveal key={l.label} delay={0.08 * i}>
              <a
                href={l.href}
                target="_blank"
                rel="noreferrer"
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

        <footer className="mt-28 flex flex-col items-center justify-between gap-4 border-t border-white/5 pt-8 text-xs text-slate-500 md:flex-row">
          <span>
            © {new Date().getFullYear()} {site.name} · {site.role}
          </span>
          <span className="font-mono">React · Three.js · Motion · Tailwind · Vite</span>
          <button onClick={() => scrollToId("top")} className="inline-flex items-center gap-1.5 transition hover:text-white">
            Haut de page <ArrowUp size={14} />
          </button>
        </footer>
      </div>
    </section>
  );
}
