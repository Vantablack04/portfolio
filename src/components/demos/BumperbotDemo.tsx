// Bumperbot : joystick virtuel → (v, ω) → vitesses des roues par le modèle différentiel
// (mêmes paramètres que simple_controller.py : r = 0,033 m, L = 0,17 m).
import { useRef, useState, type PointerEvent } from "react";
import { useCanvasLoop } from "../ui/primitives";

const R = 0.033,
  L = 0.17;
const V_MAX = 0.6,
  W_MAX = 2.5;

function wheels(v: number, w: number) {
  // inverse de [[r/2, r/2], [r/L, -r/L]] (simple_controller.py)
  const right = (v + (w * L) / 2) / R;
  const left = (v - (w * L) / 2) / R;
  return { left, right };
}

export function BumperbotDemo() {
  const cmd = useRef({ v: 0.35, w: 0.9 });
  const [ui, setUi] = useState({ v: 0.35, w: 0.9, active: false });
  const pose = useRef({ x: 0, y: 0, th: 0, trail: [] as [number, number][], phL: 0, phR: 0 });
  const pad = useRef<HTMLDivElement>(null);
  const idle = useRef(0);

  const setFromPointer = (e: PointerEvent) => {
    const r = pad.current!.getBoundingClientRect();
    const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) / 0.38));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) / 0.38));
    cmd.current = { v: -ny * V_MAX, w: -nx * W_MAX };
    setUi({ ...cmd.current, active: true });
  };

  const ref = useCanvasLoop((ctx, w, h, t, dt) => {
    // sans interaction : trajectoire automatique en huit
    if (!ui.active) {
      idle.current += dt;
      cmd.current = { v: 0.32, w: 1.9 * Math.sin(idle.current * 0.5) };
      if (Math.round(idle.current * 10) % 3 === 0) setUi((u) => ({ ...u, ...cmd.current }));
    }
    const p = pose.current;
    const { v, w: om } = cmd.current;
    const { left, right } = wheels(v, om);
    p.th += om * dt;
    p.x += v * dt * Math.cos(p.th) * 1.3;
    p.y += v * dt * Math.sin(p.th) * 1.3;
    p.phL += left * dt;
    p.phR += right * dt;
    // monde torique
    const lim = 1.05;
    if (p.x > lim) p.x -= 2 * lim;
    if (p.x < -lim) p.x += 2 * lim;
    if (p.y > lim * 0.75) p.y -= 1.5 * lim;
    if (p.y < -lim * 0.75) p.y += 1.5 * lim;
    const last = p.trail[p.trail.length - 1];
    if (!last || Math.hypot(last[0] - p.x, last[1] - p.y) > 0.02) {
      if (last && Math.hypot(last[0] - p.x, last[1] - p.y) > 0.5) p.trail = [];
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 160) p.trail.shift();
    }

    const S = Math.min(w / (2 * lim), h / (1.5 * lim));
    const X = (x: number) => w / 2 + x * S;
    const Y = (y: number) => h / 2 - y * S;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(148,163,184,0.06)";
    for (let g = -3; g <= 3; g += 0.25) {
      ctx.beginPath();
      ctx.moveTo(X(g), 0);
      ctx.lineTo(X(g), h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, Y(g));
      ctx.lineTo(w, Y(g));
      ctx.stroke();
    }
    // trace
    for (let i = 1; i < p.trail.length; i++) {
      ctx.strokeStyle = `rgba(244,114,182,${(i / p.trail.length) * 0.9})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(p.trail[i - 1][0]), Y(p.trail[i - 1][1]));
      ctx.lineTo(X(p.trail[i][0]), Y(p.trail[i][1]));
      ctx.stroke();
    }
    // robot vu de dessus
    const s = S * 0.5;
    ctx.save();
    ctx.translate(X(p.x), Y(p.y));
    ctx.rotate(-p.th);
    ctx.fillStyle = "#11162a";
    ctx.strokeStyle = "#f472b6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-0.55 * s, -0.42 * s, 1.1 * s, 0.84 * s, 0.18 * s);
    ctx.fill();
    ctx.stroke();
    // roues avec rayures animées
    const wheel = (side: number, ph: number, spd: number) => {
      ctx.save();
      ctx.translate(0, side * 0.5 * s);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(-0.22 * s, -0.08 * s, 0.44 * s, 0.16 * s);
      ctx.strokeStyle = spd >= 0 ? "#22d3ee" : "#fbbf24";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        const xx = ((((ph * 0.06 + k / 4) % 1) + 1) % 1) * 0.44 * s - 0.22 * s;
        ctx.beginPath();
        ctx.moveTo(xx, -0.08 * s);
        ctx.lineTo(xx, 0.08 * s);
        ctx.stroke();
      }
      ctx.restore();
    };
    wheel(-1, p.phL, left);
    wheel(1, p.phR, right);
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.moveTo(0.55 * s, 0);
    ctx.lineTo(0.3 * s, -0.14 * s);
    ctx.lineTo(0.3 * s, 0.14 * s);
    ctx.fill();
    ctx.restore();
    // ICR
    if (Math.abs(om) > 0.05 && Math.abs(v / om) < 1.6) {
      const rc = v / om;
      const cx = p.x - rc * Math.sin(p.th),
        cy = p.y + rc * Math.cos(p.th);
      ctx.strokeStyle = "rgba(251,191,36,0.3)";
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.arc(X(cx), Y(cy), Math.abs(rc) * S, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fbbf24";
      ctx.fillRect(X(cx) - 2, Y(cy) - 2, 4, 4);
      ctx.font = "9px JetBrains Mono Variable, monospace";
      ctx.fillText("CIR", X(cx) + 5, Y(cy) - 4);
    }
    void t;
  });

  const wl = wheels(ui.v, ui.w);
  return (
    <div className="grid sm:grid-cols-[1.3fr_1fr]">
      <canvas ref={ref} className="block aspect-[4/3] w-full sm:aspect-auto sm:h-full" aria-label="Simulation cinématique du Bumperbot" />
      <div className="flex flex-col gap-3 border-t border-white/5 p-4 sm:border-t-0 sm:border-l">
        <div className="font-mono text-[10px] tracking-widest text-slate-500 uppercase">Téléopération · glissez</div>
        <div
          ref={pad}
          data-cursor
          className="relative mx-auto aspect-square w-full max-w-[170px] touch-none rounded-full border border-white/10 bg-[radial-gradient(circle,rgba(244,114,182,0.12),transparent_70%)]"
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            setFromPointer(e);
          }}
          onPointerMove={(e) => e.buttons && setFromPointer(e)}
          onPointerUp={() => {
            cmd.current = { v: 0, w: 0 };
            setUi({ v: 0, w: 0, active: true });
          }}
        >
          <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
          <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
          <div
            className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink shadow-[0_0_24px_rgba(244,114,182,0.8)] transition-[left,top] duration-75"
            style={(() => {
              let kx = -ui.w / W_MAX,
                ky = -ui.v / V_MAX;
              const n = Math.hypot(kx, ky);
              if (n > 1) (kx /= n), (ky /= n);
              return { left: `${50 + kx * 38}%`, top: `${50 + ky * 38}%` };
            })()}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="rounded-lg bg-white/[0.03] p-2">
            <div className="text-slate-500">v</div>
            <div className="text-white tabular-nums">{ui.v.toFixed(2)} m/s</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] p-2">
            <div className="text-slate-500">ω</div>
            <div className="text-white tabular-nums">{ui.w.toFixed(2)} rad/s</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] p-2">
            <div className="text-slate-500">roue gauche</div>
            <div className="text-cyan tabular-nums">{wl.left.toFixed(1)} rad/s</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] p-2">
            <div className="text-slate-500">roue droite</div>
            <div className="text-cyan tabular-nums">{wl.right.toFixed(1)} rad/s</div>
          </div>
        </div>
        <div className="rounded-lg border border-white/5 bg-ink-950/60 p-2.5 font-mono text-[10px] leading-relaxed text-slate-400">
          φ̇<sub>d,g</sub> = (v ± ω·L/2) / r
          <br />
          r = 0,033 m · L = 0,17 m
        </div>
      </div>
    </div>
  );
}
