// PV-CLIP : détection de chute embarquée.
// Pipeline illustré : YOLO11-Pose (personne + squelette) → DeepSORT (identité #1) → CLIP zero-shot sur le recadrage
// → décision temporelle sur 4 trames consécutives → ordre d'arrêt au robot.
// Les scores sont simulés à partir de la posture du squelette ; aucune image n'est stockée.
import { useCanvasLoop } from "../ui/primitives";

export const CYCLE = 10; // s
export const PROMPTS = ["une personne qui marche", "une personne qui tombe", "une personne allongée au sol"];
const MONO = "JetBrains Mono Variable, monospace";

export type Pose = { x: number; angle: number; phase: number; lying: number };

/** Posture de la personne en fonction du temps dans le cycle. */
export function poseAt(t: number): Pose {
  const walk = (s: number) => s * 0.085; // vitesse en fraction de largeur / s
  if (t < 4) return { x: 0.18 + walk(t), angle: 0, phase: t * 7, lying: 0 };
  const x0 = 0.18 + walk(4);
  if (t < 4.7) {
    const k = (t - 4) / 0.7;
    const e = k * k; // chute accélérée
    return { x: x0, angle: e * (Math.PI / 2), phase: 0, lying: 0 };
  }
  if (t < 7.6) return { x: x0, angle: Math.PI / 2, phase: 0, lying: 1 };
  if (t < 8.6) {
    const k = (t - 7.6) / 1;
    const e = 1 - (1 - k) * (1 - k);
    return { x: x0, angle: (1 - e) * (Math.PI / 2), phase: 0, lying: 1 - e };
  }
  return { x: x0 + walk(t - 8.6), angle: 0, phase: (t - 8.6) * 7, lying: 0 };
}

/** Scores CLIP simulés (softmax sur trois invites). */
export function clipScores(p: Pose, falling: boolean): number[] {
  const a = p.angle / (Math.PI / 2);
  const logits = [4 * (1 - a), falling ? 3.6 : 0.6 + a * 1.2, p.lying * 4.2 + a * 1.4];
  const m = Math.max(...logits);
  const ex = logits.map((l) => Math.exp(l - m));
  const s = ex.reduce((x, y) => x + y, 0);
  return ex.map((v) => v / s);
}

/** Fenêtre temporelle : 4 trames analysées toutes les 0,25 s ; la chute n'est confirmée que si les 4 concordent. */
export function fourFrames(ct: number): boolean[] {
  return [0, 1, 2, 3].map((k) => {
    const tk = ct - (3 - k) * 0.25;
    if (tk < 0) return false;
    const s = clipScores(poseAt(tk), tk >= 4 && tk < 4.9);
    return s[1] + s[2] > 0.6;
  });
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function FallDemo() {
  const ref = useCanvasLoop((ctx, w, h, t) => {
    if (w < 80 || h < 80) return;
    const ct = t % CYCLE;
    const p = poseAt(ct);
    const falling = ct >= 4 && ct < 4.9;
    const sc = clipScores(p, falling);
    const isFall = sc[1] + sc[2] > 0.6;

    const frames = fourFrames(ct);
    const confirmed = frames.every(Boolean);

    ctx.clearRect(0, 0, w, h);
    const sceneH = h * 0.56;

    // ---------- scène ----------
    const g = ctx.createLinearGradient(0, 0, 0, sceneH);
    g.addColorStop(0, "#0b1220");
    g.addColorStop(1, "#0a0f1a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, sceneH);
    // perspective du sol
    const ground = sceneH * 0.82;
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + i * w * 0.02, ground - sceneH * 0.25);
      ctx.lineTo(w / 2 + i * w * 0.16, sceneH);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.beginPath();
    ctx.moveTo(0, ground);
    ctx.lineTo(w, ground);
    ctx.stroke();

    // squelette
    const scale = sceneH * 0.5; // hauteur d'une personne
    const fx = ((p.x % 1.15) - 0.05) * w;
    const fy = ground;
    const ang = p.angle;
    const rot = (dx: number, dy: number): [number, number] => [
      fx + dx * Math.cos(ang) - dy * Math.sin(ang),
      fy + dx * Math.sin(ang) + dy * Math.cos(ang),
    ];
    const swing = Math.sin(p.phase) * 0.18 * (1 - p.lying);
    const hip = rot(0, -0.5 * scale);
    const neck = rot(0, -0.85 * scale);
    const head = rot(0, -0.96 * scale);
    const footL = rot(swing * scale, 0);
    const footR = rot(-swing * scale, 0);
    const handL = rot(-swing * scale * 0.9 + 0.05 * scale, -0.5 * scale);
    const handR = rot(swing * scale * 0.9 - 0.05 * scale, -0.5 * scale);
    const kneeL = rot(swing * scale * 0.55 + 0.03 * scale, -0.26 * scale);
    const kneeR = rot(-swing * scale * 0.55 + 0.03 * scale, -0.26 * scale);
    const col = confirmed ? "#f87171" : "#e2e8f0";
    ctx.strokeStyle = col;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(2, scale * 0.045);
    const seg = (a: [number, number], b: [number, number]) => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };
    seg(hip, neck);
    seg(hip, kneeL);
    seg(kneeL, footL);
    seg(hip, kneeR);
    seg(kneeR, footR);
    seg(neck, handL);
    seg(neck, handR);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(head[0], head[1], scale * 0.075, 0, Math.PI * 2);
    ctx.fill();
    // articulations (keypoints)
    ctx.fillStyle = "#22d3ee";
    for (const k of [hip, neck, kneeL, kneeR, footL, footR, handL, handR]) {
      ctx.beginPath();
      ctx.arc(k[0], k[1], 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // boîte de suivi (YOLO11-Pose + DeepSORT)
    const pts = [hip, neck, head, footL, footR, handL, handR, kneeL, kneeR];
    const pad = scale * 0.1;
    const bx = Math.min(...pts.map((q) => q[0])) - pad;
    const by = Math.min(...pts.map((q) => q[1])) - pad * 1.2;
    const bw = Math.max(...pts.map((q) => q[0])) - bx + pad;
    const bh = Math.max(...pts.map((q) => q[1])) - by + pad * 0.3;
    const boxCol = confirmed ? "#f87171" : isFall ? "#fbbf24" : "#22d3ee";
    ctx.strokeStyle = boxCol;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.setLineDash([]);
    ctx.font = `600 10px ${MONO}`;
    const lab = `#1 personne ${(0.91 + 0.03 * Math.sin(t * 3)).toFixed(2)}`;
    const lw = ctx.measureText(lab).width + 10;
    ctx.fillStyle = boxCol;
    ctx.fillRect(bx, by - 16, lw, 16);
    ctx.fillStyle = "#05060a";
    ctx.fillText(lab, bx + 5, by - 4.5);

    // robot qui suit, à gauche
    const rx = Math.max(w * 0.06, fx - w * 0.26);
    const stopped = confirmed;
    ctx.fillStyle = stopped ? "rgba(248,113,113,0.18)" : "rgba(34,211,238,0.14)";
    ctx.strokeStyle = stopped ? "#f87171" : "#22d3ee";
    ctx.lineWidth = 1.5;
    rr(ctx, rx - 16, ground - 22, 32, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(rx - 9, ground - 3, 4, 0, Math.PI * 2);
    ctx.arc(rx + 9, ground - 3, 4, 0, Math.PI * 2);
    ctx.fill();
    // caméra
    ctx.fillStyle = stopped ? "#f87171" : "#22d3ee";
    ctx.fillRect(rx + 10, ground - 30, 6, 8);
    if (!stopped) {
      ctx.fillStyle = "rgba(34,211,238,0.07)";
      ctx.beginPath();
      ctx.moveTo(rx + 16, ground - 26);
      ctx.lineTo(Math.min(w, rx + w * 0.42), ground - sceneH * 0.6);
      ctx.lineTo(Math.min(w, rx + w * 0.42), ground);
      ctx.closePath();
      ctx.fill();
    }
    ctx.font = `9px ${MONO}`;
    ctx.fillStyle = stopped ? "#f87171" : "#94a3b8";
    ctx.fillText(stopped ? "v = 0.00 m/s · ARRÊT" : "v = 0.42 m/s", Math.max(4, rx - 30), ground + 14);

    // en-tête de scène
    ctx.font = `9px ${MONO}`;
    ctx.fillStyle = "#64748b";
    ctx.fillText(`cam0 · Jetson Orin Nano · t=${ct.toFixed(1)} s`, 10, 16);
    ctx.fillStyle = "rgba(52,211,153,0.9)";
    ctx.fillText("● aucune image stockée", w - ctx.measureText("● aucune image stockée").width - 10, 16);

    // ---------- panneau d'analyse ----------
    const py = sceneH + 12;
    const colW = (w - 30) / 2;
    ctx.font = `600 9px ${MONO}`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("CLIP ZERO-SHOT", 10, py + 8);
    const barH = Math.max(7, (h - py - 60) / 6);
    PROMPTS.forEach((pr, i) => {
      const y = py + 20 + i * (barH * 2 + 4);
      ctx.font = `9px ${MONO}`;
      ctx.fillStyle = "#cbd5e1";
      let txt = `« ${pr} »`;
      while (ctx.measureText(txt).width > colW - 34 && txt.length > 8) txt = txt.slice(0, -3) + "…»";
      ctx.fillText(txt, 10, y + 7);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      rr(ctx, 10, y + 11, colW - 34, barH * 0.8, 3);
      ctx.fill();
      ctx.fillStyle = i === 0 ? "#22d3ee" : i === 1 ? "#fbbf24" : "#f472b6";
      rr(ctx, 10, y + 11, Math.max(2, (colW - 34) * sc[i]), barH * 0.8, 3);
      ctx.fill();
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(sc[i].toFixed(2), colW - 18, y + 11 + barH * 0.7);
    });

    // décision temporelle
    const dx = 20 + colW;
    ctx.font = `600 9px ${MONO}`;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("DÉCISION SUR 4 TRAMES", dx, py + 8);
    const cell = Math.min((colW - 18) / 4, 34);
    frames.forEach((f, k) => {
      const x = dx + k * (cell + 6);
      ctx.fillStyle = f ? "rgba(248,113,113,0.22)" : "rgba(255,255,255,0.05)";
      ctx.strokeStyle = f ? "#f87171" : "rgba(255,255,255,0.15)";
      ctx.lineWidth = 1;
      rr(ctx, x, py + 18, cell, cell * 0.7, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = f ? "#f87171" : "#64748b";
      ctx.font = `9px ${MONO}`;
      ctx.fillText(`t-${3 - k}`, x + cell / 2 - 8, py + 18 + cell * 0.45);
    });
    const sy = py + 30 + cell * 0.7;
    rr(ctx, dx, sy, colW, 26, 6);
    ctx.fillStyle = confirmed ? "rgba(248,113,113,0.2)" : "rgba(52,211,153,0.1)";
    ctx.fill();
    ctx.font = `600 10px ${MONO}`;
    ctx.fillStyle = confirmed ? "#fca5a5" : "#6ee7b7";
    const status = confirmed ? (colW > 200 ? "CHUTE CONFIRMÉE → arrêt robot" : "CHUTE CONFIRMÉE") : isFall ? "chute suspectée…" : "RAS · suivi en cours";
    ctx.fillText(status, dx + 8, sy + 17);

    // latence
    const ly = h - 14;
    ctx.font = `9px ${MONO}`;
    ctx.fillStyle = "#64748b";
    ctx.fillText("latence · FP32", 10, ly);
    let lx = 10 + ctx.measureText("latence · FP32 ").width;
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("< 300 ms", lx, ly);
    lx += ctx.measureText("< 300 ms   ").width;
    ctx.fillStyle = "#64748b";
    ctx.fillText("→ TensorRT INT8", lx, ly);
    lx += ctx.measureText("→ TensorRT INT8 ").width;
    ctx.fillStyle = "#22d3ee";
    ctx.font = `600 9px ${MONO}`;
    ctx.fillText("< 120 ms", lx, ly);
  });

  return <canvas ref={ref} className="block aspect-[4/3] w-full" aria-label="Simulation de détection de chute PV-CLIP" />;
}
