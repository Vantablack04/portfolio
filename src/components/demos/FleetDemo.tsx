// Fleet Lab : 3 robots (éclaireur, transporteur, nettoyeur) avec les paramètres YAML du projet
// (vitesse max., décharge, seuils batterie), tableau de bord temps réel et arrêt d'urgence.
import { OctagonX, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCanvasLoop } from "../ui/primitives";

export type Status = "executing" | "returning" | "charging" | "stopped";
interface Robot {
  id: string;
  type: string;
  color: string;
  speed: number;
  drain: number;
  low: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  battery: number;
  status: Status;
  tasks: number;
  dist: number;
  home: [number, number];
  trail: [number, number][];
}

const mk = (id: string, type: string, color: string, speed: number, drain: number, low: number, battery: number, home: [number, number]): Robot => ({
  id,
  type,
  color,
  speed,
  drain,
  low,
  x: home[0],
  y: home[1],
  tx: home[0],
  ty: home[1],
  battery,
  status: "executing",
  tasks: 0,
  dist: 0,
  home,
  trail: [],
});

export const LABEL: Record<Status, string> = { executing: "en mission", returning: "retour charge", charging: "en charge", stopped: "ARRÊT" };

export function FleetDemo() {
  const robots = useRef<Robot[]>([
    mk("alpha", "scout", "#22d3ee", 3.5, 0.8, 35, 95, [0.1, 0.85]),
    mk("beta", "transporter", "#a78bfa", 1.5, 1.2, 40, 100, [0.2, 0.85]),
    mk("gamma", "cleaner", "#f472b6", 1.0, 0.6, 30, 70, [0.3, 0.85]),
  ]);
  const [estop, setEstop] = useState(false);
  const estopRef = useRef(false);
  estopRef.current = estop;
  const [snap, setSnap] = useState(() => robots.current.map((r) => ({ ...r })));

  useEffect(() => {
    const id = setInterval(() => setSnap(robots.current.map((r) => ({ ...r }))), 250);
    return () => clearInterval(id);
  }, []);

  const ref = useCanvasLoop((ctx, w, h, t, dt) => {
    const R = robots.current;
    for (const r of R) {
      if (estopRef.current) {
        r.status = "stopped";
        continue;
      }
      if (r.status === "stopped") r.status = "executing";
      const dx = r.tx - r.x,
        dy = r.ty - r.y;
      const d = Math.hypot(dx, dy);
      if (r.status === "charging") {
        r.battery = Math.min(100, r.battery + 14 * dt);
        if (r.battery >= 99) {
          r.status = "executing";
          r.tx = 0.45 + Math.random() * 0.5;
          r.ty = 0.1 + Math.random() * 0.6;
        }
        continue;
      }
      if (d < 0.01) {
        if (r.status === "returning") {
          r.status = "charging";
        } else {
          r.tasks++;
          r.tx = 0.42 + Math.random() * 0.53;
          r.ty = 0.08 + Math.random() * 0.62;
        }
      } else {
        const v = (r.speed * 0.045 * dt) / d;
        const step = Math.min(1, v);
        r.x += dx * step;
        r.y += dy * step;
        r.dist += r.speed * dt;
        r.battery = Math.max(0, r.battery - r.drain * 2.2 * dt);
      }
      if (r.status === "executing" && r.battery < r.low) {
        r.status = "returning";
        r.tx = r.home[0];
        r.ty = r.home[1];
      }
      if (Math.random() < 0.5) {
        r.trail.push([r.x, r.y]);
        if (r.trail.length > 40) r.trail.shift();
      }
    }

    ctx.clearRect(0, 0, w, h);
    // zones
    ctx.strokeStyle = "rgba(148,163,184,0.12)";
    ctx.setLineDash([4, 6]);
    ctx.strokeRect(0.38 * w, 0.05 * h, 0.6 * w, 0.7 * h);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(148,163,184,0.5)";
    ctx.font = "9px JetBrains Mono Variable, monospace";
    ctx.fillText("ZONE_A · entrepôt", 0.39 * w + 4, 0.05 * h + 14);
    // stations de charge
    ctx.fillStyle = "rgba(52,211,153,0.08)";
    ctx.fillRect(0.04 * w, 0.78 * h, 0.32 * w, 0.17 * h);
    ctx.fillStyle = "rgba(52,211,153,0.7)";
    ctx.fillText("⚡ stations de charge", 0.05 * w, 0.97 * h - 4);

    for (const r of R) {
      ctx.strokeStyle = r.color + "55";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      r.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
      ctx.stroke();
      if (r.status === "executing") {
        ctx.strokeStyle = r.color + "88";
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(r.x * w, r.y * h);
        ctx.lineTo(r.tx * w, r.ty * h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = r.color;
        ctx.strokeRect(r.tx * w - 4, r.ty * h - 4, 8, 8);
      }
      const pulse = r.status === "stopped" ? 0.5 + 0.5 * Math.sin(t * 10) : 1;
      ctx.fillStyle = r.status === "stopped" ? `rgba(244,63,94,${pulse})` : r.color;
      ctx.beginPath();
      ctx.arc(r.x * w, r.y * h, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "600 10px JetBrains Mono Variable, monospace";
      ctx.fillText(r.id, r.x * w + 11, r.y * h + 4);
    }
  });

  return (
    <div className="grid sm:grid-cols-[1.2fr_1fr]">
      <div className="relative">
        <canvas ref={ref} className="block aspect-square w-full" aria-label="Simulation de flotte multi-robots" />
        {estop && <div className="pointer-events-none absolute inset-0 border-2 border-rose-500/70 shadow-[inset_0_0_60px_rgba(244,63,94,0.35)]" />}
      </div>
      <FleetPanel robots={snap} estop={estop} onToggle={() => setEstop((e) => !e)} />
    </div>
  );
}

export interface PanelRobot {
  id: string;
  type: string;
  color: string;
  battery: number;
  low: number;
  status: Status;
  tasks: number;
}

/** Tableau de bord /get_fleet_status, partagé par les vues 2D et 3D. */
export function FleetPanel({ robots, estop, onToggle }: { robots: PanelRobot[]; estop: boolean; onToggle: () => void }) {
  const avg = robots.reduce((s, r) => s + r.battery, 0) / robots.length;
  return (
    <div className="flex flex-col gap-2.5 border-t border-white/5 p-4 font-mono text-[11px] sm:border-t-0 sm:border-l">
      <div className="text-[10px] tracking-widest text-slate-500 uppercase">/get_fleet_status</div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-white/[0.03] p-2">
          <div className="text-lg text-white">{robots.length}</div>
          <div className="text-[9px] text-slate-500">robots</div>
        </div>
        <div className="rounded-lg bg-white/[0.03] p-2">
          <div className="text-lg text-white">{robots.filter((r) => r.status === "executing").length}</div>
          <div className="text-[9px] text-slate-500">en mission</div>
        </div>
        <div className="rounded-lg bg-white/[0.03] p-2">
          <div className="text-lg text-white">{avg.toFixed(0)}%</div>
          <div className="text-[9px] text-slate-500">batterie moy.</div>
        </div>
      </div>
      {robots.map((r) => (
        <div key={r.id} className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
          <div className="flex items-center justify-between">
            <span className="flex min-w-0 items-center gap-1.5 text-white" title={r.type}>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />
              {r.id}
            </span>
            <span className={"shrink-0 " + (r.status === "stopped" ? "text-rose-400" : r.status === "charging" ? "text-emerald" : "text-slate-400")}>{LABEL[r.status]}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${r.battery}%`, background: r.battery < r.low ? "#fb7185" : r.battery < 60 ? "#fbbf24" : "#34d399" }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[9.5px] text-slate-500">
            <span>{r.battery.toFixed(0)} % · seuil {r.low} %</span>
            <span>{r.tasks} tâches</span>
          </div>
        </div>
      ))}
      <button
        onClick={onToggle}
        className={`mt-auto flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
          estop ? "bg-emerald text-ink-950 hover:bg-emerald/80" : "bg-rose-500 text-white hover:bg-rose-400"
        }`}
      >
        {estop ? <Play size={14} /> : <OctagonX size={14} />}
        {estop ? "Reprendre les missions" : "Arrêt d'urgence"}
      </button>
    </div>
  );
}
