// Quadros fixos no estilo de ícone bizantino (fundo dourado, figuras planas,
// moldura vermelha), desenhados por código. Usados por trás do diálogo nas
// cenas-chave: Dialogue({ backdrop: 'miguel' }) ou o passo { backdrop: 'x' }.
//
// Quadros: miguel (o sonho do Prólogo), roda (a roda partida), rosas (o fim),
// cinto (o cinto no pescoço do dragão), muro (o muro de Nicomédia).

import { VIEW_W, VIEW_H } from './constants.js';

const GOLD = '#d8b050';
const GOLD_D = '#a88430';
const RED = '#8a2018';
const INK = '#2a1a10';

function frame(ctx, t) {
  // o ouro do fundo, com um leve brilho que corre
  const g = ctx.createLinearGradient(0, 0, VIEW_W, VIEW_H);
  g.addColorStop(0, '#c89a3c');
  g.addColorStop(0.5 + 0.1 * Math.sin(t * 0.6), '#f0d078');
  g.addColorStop(1, '#b08030');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // folha de ouro em quadrículas, como num ícone velho
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = GOLD_D;
  ctx.lineWidth = 1;
  for (let x = 0; x < VIEW_W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke(); }
  for (let y = 0; y < VIEW_H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // moldura vermelha com filete de ouro
  ctx.strokeStyle = RED;
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, VIEW_W - 18, VIEW_H - 18);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, VIEW_W - 44, VIEW_H - 44);
}

function halo(ctx, x, y, r) {
  ctx.fillStyle = '#f8e098';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = GOLD_D;
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, Math.PI * 2); ctx.stroke();
}

function face(ctx, x, y, r) {
  ctx.fillStyle = '#d8a878';
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // os olhos grandes e o nariz longo dos ícones
  ctx.fillStyle = INK;
  ctx.fillRect(x - r * 0.42, y - r * 0.15, r * 0.25, r * 0.12);
  ctx.fillRect(x + r * 0.17, y - r * 0.15, r * 0.25, r * 0.12);
  ctx.fillRect(x - 1, y - r * 0.1, 2, r * 0.45);
  ctx.fillRect(x - r * 0.18, y + r * 0.5, r * 0.36, 2);
}

// a inscrição no alto, como os nomes escritos dos ícones
function title(ctx, txt) {
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.fillText(txt, VIEW_W / 2, 58);
}

function dragon(ctx, cx, cy, s, tamed) {
  ctx.fillStyle = tamed ? '#5a7a48' : '#3a6a3a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  // o corpo em volta de si mesmo
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * 0.1 + (i / 40) * Math.PI * 1.7;
    const r = s * (1 - i / 70);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.45;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = 40; i >= 0; i--) {
    const a = Math.PI * 0.1 + (i / 40) * Math.PI * 1.7;
    const r = s * (1 - i / 70) - s * 0.22 * (1 - i / 50);
    ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.45);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // a cabeça erguida e a asa de morcego
  const hx = cx + Math.cos(Math.PI * 0.1) * s, hy = cy + Math.sin(Math.PI * 0.1) * s * 0.45;
  ctx.beginPath();
  ctx.moveTo(hx - 10, hy); ctx.lineTo(hx + 30, hy - 26); ctx.lineTo(hx + 44, hy - 18); ctx.lineTo(hx + 20, hy + 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c82818';
  ctx.fillRect(hx + 30, hy - 22, 4, 4);
  ctx.fillStyle = '#7a3a28';
  ctx.beginPath();
  ctx.moveTo(cx - s * 0.2, cy - s * 0.2);
  ctx.lineTo(cx - s * 0.6, cy - s * 0.75); ctx.lineTo(cx - s * 0.45, cy - s * 0.45);
  ctx.lineTo(cx - s * 0.8, cy - s * 0.55); ctx.lineTo(cx - s * 0.5, cy - s * 0.25);
  ctx.lineTo(cx - s * 0.85, cy - s * 0.2); ctx.lineTo(cx - s * 0.35, cy - s * 0.05);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function angelFigure(ctx, x, y, t, cloak = RED) {
  // as asas de penas longas, abertas
  ctx.fillStyle = '#f0e8d0';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 18, y - 30);
    ctx.quadraticCurveTo(x + side * 140, y - 150 + Math.sin(t) * 4, x + side * 120, y + 40);
    ctx.lineTo(x + side * 30, y + 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + side * 30, y - 10 + i * 4);
      ctx.lineTo(x + side * (40 + i * 18), y - 90 + i * 28);
      ctx.stroke();
    }
  }
  // a túnica azul e o manto vermelho
  ctx.fillStyle = '#2c4e8e';
  ctx.beginPath();
  ctx.moveTo(x - 28, y - 40); ctx.lineTo(x + 28, y - 40); ctx.lineTo(x + 40, y + 120); ctx.lineTo(x - 40, y + 120);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 30, y - 42); ctx.lineTo(x + 10, y - 42); ctx.lineTo(x - 12, y + 110); ctx.lineTo(x - 44, y + 116);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  halo(ctx, x, y - 66, 34);
  face(ctx, x, y - 64, 20);
}

const SCENES = {
  miguel(ctx, t) {
    title(ctx, 'O ARCANJO MIGUEL');
    // tudo acima da caixa de diálogo (y < 380)
    const x = VIEW_W / 2 - 90, y = 175;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.8, 0.8);
    angelFigure(ctx, 0, 0, t);
    ctx.restore();
    // a lança que desce em diagonal sobre a boca da besta
    const x0 = x + 50, y0 = y - 60, x1 = x + 250, y1 = y + 175;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#e8d8a0';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = RED;
    ctx.fillRect(x0 - 3, y0 - 22, 6, 26);
    ctx.fillRect(x0 - 11, y0 - 14, 22, 6);
    dragon(ctx, x + 300, y + 150, 120, false);
  },

  cinto(ctx, t) {
    title(ctx, 'A BESTA MANSA');
    const x = VIEW_W / 2;
    dragon(ctx, x + 40, 360, 170, true);
    // o cinto da princesa no pescoço da fera
    ctx.strokeStyle = '#f0e8e0';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 230, 340); ctx.quadraticCurveTo(x - 40, 260 + Math.sin(t) * 6, x - 190, 300); ctx.stroke();
    ctx.fillStyle = '#e8d8e8';
    ctx.beginPath(); ctx.ellipse(x - 210, 240, 30, 80, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    halo(ctx, x - 210, 150, 26);
    face(ctx, x - 210, 152, 16);
  },

  roda(ctx, t) {
    title(ctx, 'A RODA PARTIDA');
    const cx = VIEW_W / 2, cy = 290;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(cx + (k ? 40 : -40), cy + (k ? 10 : 0));
      ctx.rotate(k ? 0.4 : -0.3 + Math.sin(t) * 0.02);
      ctx.beginPath(); ctx.arc(0, 0, 120, k ? 0 : Math.PI, k ? Math.PI : Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (k ? 0 : Math.PI) + (i / 4) * Math.PI;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); ctx.stroke();
        ctx.fillStyle = '#c8c8d0';
        ctx.fillRect(Math.cos(a) * 120 - 4, Math.sin(a) * 120 - 10, 8, 20);
      }
      ctx.restore();
    }
    halo(ctx, cx, 150, 30);
    face(ctx, cx, 152, 18);
  },

  rosas(ctx, t) {
    title(ctx, 'AS ROSAS DE LIDA');
    for (let i = 0; i < 26; i++) {
      const x = 80 + ((i * 137) % (VIEW_W - 160));
      const y = 120 + ((i * 89) % (VIEW_H - 200)) + Math.sin(t + i) * 3;
      ctx.fillStyle = i % 3 ? '#b82830' : '#e85060';
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 1.5); ctx.stroke();
      ctx.fillStyle = '#3a6a3a';
      ctx.fillRect(x - 2, y + 14, 4, 22);
    }
  },

  muro(ctx) {
    title(ctx, 'O MURO DE NICOMÉDIA');
    ctx.fillStyle = '#e8e0d0';
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 12; col++) {
        const x = 60 + col * 72 + (row % 2 ? 36 : 0), y = 150 + row * 40;
        ctx.fillRect(x, y, 66, 34);
        ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 66, 34);
      }
    }
  },
};

export function hasIcon(kind) { return !!SCENES[kind]; }

export function renderIcon(ctx, kind, t) {
  const draw = SCENES[kind];
  if (!draw) return;
  ctx.save();
  frame(ctx, t);
  draw(ctx, t);
  ctx.restore();
}
