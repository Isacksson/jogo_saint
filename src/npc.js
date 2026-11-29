// NPCs: aldeões, objetos sagrados e criaturas com diálogo.
//
// Uma definição de NPC pode trazer:
//   lines(flags)        — falas simples (formato antigo, ainda aceito)
//   talk(flags, world)  — roteiro do motor de diálogo (dialogue.js): falas,
//                         respostas de Jorge, escolhas, efeitos e missões
//   when(flags)         — só existe no mapa enquanto devolver true
//   at(flags)           — [tx, ty] alternativo conforme o progresso
//   kind                — 'person' (padrão), 'object' (examinar), 'dragon', 'lamb'
//   object              — nome do recorte em buildObjects() para kind 'object'
//   silent              — cenografia viva (estandarte, rebanho): sem conversa

import { TILE_PX, SCALE } from './constants.js';
import { npcSprite, buildAltarSprite, buildObjects, buildDragonSprites, buildCordeiro } from './sprites.js';

const SPRITE_PX = 16 * SCALE;

export class Npc {
  constructor(def) {
    this.def = def;
    this.homeTx = def.tx;
    this.homeTy = def.ty;
    this.x = (def.tx + 0.5) * TILE_PX;
    this.y = (def.ty + 0.5) * TILE_PX;
    this.id = def.id;
    this.name = def.name;
    this.relic = !!def.relic;
    this.ghost = !!def.ghost;
    this.kind = def.kind || (this.relic ? 'object' : 'person');
    this.grant = def.grant;
    this.grantFlag = def.grantFlag; // flag de mundo concedida ao fim da conversa
    this.forge = !!def.forge; // a Forja Fria de Núrsia (cena de Ascalon, C6)
    this.consecrate = !!def.consecrate; // o Fogo do Abismo (consagração, D1)
    this.vendor = def.vendor; // id do mercador (economy.js), se for uma loja
    this.lines = def.lines;
    this.silent = !!def.silent;
    if (this.kind === 'banner') this.sprite = null;
    else if (this.relic) this.sprite = buildAltarSprite();
    else if (this.kind === 'object') this.sprite = buildObjects()[def.object || 'urn'];
    else if (this.kind === 'dragon') this.sprite = buildDragonSprites().down[0];
    else if (this.kind === 'lamb') this.sprite = buildCordeiro()[0];
    else this.sprite = npcSprite(def.sprite || 'mira').down[0];
  }

  // presença e posição dependem do progresso: recalculadas a cada consulta
  visible(flags) {
    return this.def.when ? !!this.def.when(flags) : true;
  }

  place(flags) {
    const pos = this.def.at?.(flags);
    const [tx, ty] = pos || [this.homeTx, this.homeTy];
    this.x = (tx + 0.5) * TILE_PX;
    this.y = (ty + 0.5) * TILE_PX;
  }

  // roteiro completo da conversa (strings ou passos do motor de diálogo)
  getScript(world) {
    if (this.def.talk) return this.def.talk(world.flags, world);
    return this.lines(world.flags);
  }

  isNear(player) {
    if (this.silent) return false;
    const reach = this.kind === 'dragon' ? 100 : 56;
    return Math.hypot(player.x - this.x, player.y - this.y) < reach;
  }

  get label() {
    if (this.kind === 'object' || this.relic) return 'E — Examinar';
    if (this.vendor && !this.def.talk) return `E — Negociar (${this.name})`;
    return `E — Falar (${this.name})`;
  }

  render(ctx, cam, world, elapsed) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;

    if (this.kind === 'banner') {
      // estandarte branco com a cruz vermelha de Jorge, batendo ao vento
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(x - 2, y - 70, 4, 72);
      const wave = Math.sin(elapsed * 3 + this.homeTx) * 3;
      ctx.fillStyle = '#f0ece0';
      ctx.beginPath();
      ctx.moveTo(x + 2, y - 68);
      ctx.lineTo(x + 30, y - 66 + wave);
      ctx.lineTo(x + 30, y - 38 + wave);
      ctx.lineTo(x + 2, y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b8201c';
      ctx.fillRect(x + 13, y - 64 + wave / 2, 5, 22);
      ctx.fillRect(x + 5, y - 56 + wave / 2, 22, 5);
      return;
    }

    if (this.relic || this.ghost) {
      // brilho místico
      const pulse = 0.18 + 0.1 * Math.sin(elapsed * 3);
      const g = ctx.createRadialGradient(x, y - 14, 4, x, y - 14, 40);
      g.addColorStop(0, `rgba(180, 200, 255, ${pulse})`);
      g.addColorStop(1, 'rgba(180, 200, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 40, y - 54, 80, 80);
    }

    const big = this.kind === 'dragon';
    // objetos mantêm a proporção do recorte; pessoas e bichos são 16×16
    const dw = big ? SPRITE_PX * 2 : this.kind === 'object' ? this.sprite.width * SCALE : SPRITE_PX;
    const dh = big ? SPRITE_PX * 2 : this.kind === 'object' ? this.sprite.height * SCALE : SPRITE_PX;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, big ? 30 : 10, big ? 10 : 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (this.ghost) ctx.globalAlpha = 0.75 + 0.1 * Math.sin(elapsed * 2);
    if (big) ctx.filter = 'saturate(0.55) brightness(0.9)'; // a besta ferida e mansa
    const bob = this.ghost ? Math.sin(elapsed * 2.2) * 3 : big ? Math.sin(elapsed * 1.3) * 2 : 0;
    ctx.drawImage(this.sprite, Math.round(x - dw / 2), Math.round(y - dh + 8 + bob), dw, dh);
    ctx.restore();

    // o cinto de Sabra no pescoço da besta, como na Legenda Áurea
    if (big) {
      ctx.strokeStyle = '#e8d8b0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x - 4, y - dh * 0.5, 14, 6, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 8, y - dh * 0.46);
      ctx.quadraticCurveTo(x + 40, y - 10, x + 52, y + 4);
      ctx.stroke();
    }

    if (world.player.alive && this.isNear(world.player)) {
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#f0e0b0';
      const ly = y - dh - 2;
      ctx.strokeText(this.label, x, ly);
      ctx.fillText(this.label, x, ly);
    }
  }
}
