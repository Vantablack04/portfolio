import { AnimatePresence } from "motion/react";
import { useState } from "react";
import { About } from "./components/About";
import { Cursor, Nav, Preloader, ScrollProgress, useSmoothScroll } from "./components/Chrome";
import { Awards } from "./components/Awards";
import { Contact } from "./components/Contact";
import { Flagship } from "./components/Flagship";
import { Hero } from "./components/Hero";
import { Journey } from "./components/Journey";
import { Projects } from "./components/Projects";
import { Skills } from "./components/Skills";

export default function App() {
  const [ready, setReady] = useState(false);
  useSmoothScroll();
  return (
    <>
      <AnimatePresence>{!ready && <Preloader onDone={() => setReady(true)} />}</AnimatePresence>
      <div className="noise" />
      <Cursor />
      <ScrollProgress />
      <Nav />
      <main className="overflow-x-clip">
        <Hero ready={ready} />
        <About />
        <Journey />
        <Flagship />
        <Projects />
        <Skills />
        <Awards />
        <Contact />
      </main>
    </>
  );
}
