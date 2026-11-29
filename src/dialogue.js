// Motor de diálogo: falas, respostas de Jorge, escolhas e efeitos no mundo.
//
// Um roteiro é uma lista de passos, lidos em ordem:
//   'texto'                       fala de quem está conversando com Jorge
//   { who: 'Jorge', t: '...' }    fala de outra pessoa (retrato muda junto)
//   { ask: 'pergunta', opts: [{ l: 'resposta', then: [...passos], when?(flags, world) }] }
//                                 escolha; os passos de `then` entram na fila
//   { set: { flag: valor } }      grava flags do mundo
//   { do(world, dlg) {} }         efeito arbitrário (ouro, item, explosão...)
//   { gold: n } / { potions: n }  presentes com aviso na tela
//   { item: {...equip} }          item de equipamento entra na bolsa
//   { shop: 'rufo' }              fecha a conversa e abre a loja
//   { end: true }                 encerra a conversa aqui
//
// O formato antigo (lista de strings) continua funcionando.

import { VIEW_W, VIEW_H } from './constants.js';
import { npcSprite } from './sprites.js';
import { RARITY } from './items.js';
import { sfx } from './audio.js';

// quem fala e com qual retrato, para os passos { who }
const SPEAKERS = {
  Jorge: 'jorge',
};

function portraitFor(sprite) {
  if (!sprite) return null;
  return npcSprite(sprite).down[0];
}

export class Dialogue {
  // npc: o interlocutor (pode ser null numa cena); script: lista de passos
  constructor(npc, script, world, opts = {}) {
    this.npc = npc;
    this.world = world;
    this.queue = Array.isArray(script) ? script.slice() : [];
    this.baseName = opts.name || npc?.name || '';
    this.basePortrait = opts.portrait !== undefined ? opts.portrait : npc?.sprite || null;
    this.ghost = opts.ghost ?? npc?.ghost ?? false;
    // quadro dourado por trás das falas (icone.js); o passo { backdrop } troca
    this.backdrop = opts.backdrop || null;
    // efeitos de fim de conversa herdados do NPC (milagres, forja, anjo...)
    this.grant = npc?.grant;
    this.grantFlag = npc?.grantFlag;
    this.forge = npc?.forge;
    this.consecrate = npc?.consecrate;
    this.openShop = null;
    this.done = false;
    this.page = null;   // { name, text, portrait, ghost } ou { ask, opts, sel }
    this.reveal = 0;
    this.pages = 0;     // páginas já mostradas (para os pontinhos)
    this.advance();
  }

  // executa passos invisíveis até achar uma fala ou uma escolha
  advance() {
    const w = this.world;
    while (this.queue.length) {
      const st = this.queue.shift();
      if (st == null) continue;
      if (typeof st === 'string') {
        this.show(this.baseName, st, this.basePortrait, this.ghost);
        return;
      }
      if (st.t !== undefined) {
        const who = st.who || this.baseName;
        const spr = st.sprite || SPEAKERS[who];
        const portrait = spr ? portraitFor(spr) : (who === this.baseName ? this.basePortrait : null);
        this.show(who, st.t, portrait, !!st.ghost);
        return;
      }
      if (st.ask !== undefined) {
        const opts = st.opts.filter((o) => !o.when || o.when(w.flags, w));
        this.page = { ask: st.ask, opts, sel: 0, name: st.who || this.baseName,
          portrait: st.who === 'Jorge' ? portraitFor('jorge') : this.basePortrait };
        this.reveal = st.ask.length;
        this.pages++;
        return;
      }
      if (st.backdrop !== undefined) this.backdrop = st.backdrop;
      if (st.set) Object.assign(w.flags, st.set);
      if (st.do) st.do(w, this);
      if (st.gold) {
        w.player.gold += st.gold;
        w.fx.text(w.player.x, w.player.y - 54, `+${st.gold} denários`, '#f0d060');
        sfx('pickup');
      }
      if (st.potions) {
        w.player.potions += st.potions;
        w.fx.text(w.player.x, w.player.y - 72, `+${st.potions} poção (Q)`, '#f08060');
      }
      if (st.item) {
        w.player.inventory.push({ kind: 'equip', ...st.item });
        w.fx.text(w.player.x, w.player.y - 90, `${st.item.name}!`, RARITY[st.item.rarity].color);
        sfx('pickup');
      }
      if (st.shop) { this.openShop = st.shop; this.finish(); return; }
      if (st.end) { this.finish(); return; }
    }
    this.finish();
  }

  show(name, text, portrait, ghost) {
    this.page = { name, text, portrait, ghost };
    this.reveal = 0;
    this.pages++;
  }

  finish() {
    this.done = true;
    this.page = null;
  }

  // E/J avança; setas escolhem nas perguntas
  update(dt, input) {
    if (this.done || !this.page) return;
    if (this.page.ask !== undefined) {
      const n = this.page.opts.length;
      if (input.wasPressed('up')) this.page.sel = (this.page.sel + n - 1) % n;
      if (input.wasPressed('down')) this.page.sel = (this.page.sel + 1) % n;
      if (input.wasPressed('interact') || input.wasPressed('attack')) {
        const opt = this.page.opts[this.page.sel];
        sfx('pickup');
        this.queue = [...(opt.then || []), ...this.queue];
        this.advance();
      }
      return;
    }
    const full = this.page.text;
    this.reveal = Math.min(full.length, this.reveal + dt * 48);
    if (input.wasPressed('interact') || input.wasPressed('attack')) {
      if (this.reveal < full.length) this.reveal = full.length;
      else this.advance();
    }
  }

  // testes automatizados escolhem respostas pelo rótulo
  choose(label) {
    if (!this.page || this.page.ask === undefined) return false;
    const i = this.page.opts.findIndex((o) => o.l.includes(label));
    if (i < 0) return false;
    const opt = this.page.opts[i];
    this.queue = [...(opt.then || []), ...this.queue];
    this.advance();
    return true;
  }

  // atalho de teste: pula falas até a próxima escolha ou o fim
  skipToChoice() {
    let guard = 200;
    while (!this.done && this.page && this.page.ask === undefined && guard--) this.advance();
  }
}

// ---------- render ----------

function wrap(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) out.push(line);
  return out;
}

export function renderDialogueBox(ctx, dlg) {
  const pg = dlg.page;
  if (!pg) return;
  const asking = pg.ask !== undefined;
  const w = 784;
  ctx.save();
  ctx.font = '14px Georgia, serif';
  const tw = w - 92 - 20 - 36 - 20;
  const qLines = asking ? wrap(ctx, pg.ask, tw) : [];
  const h = asking ? Math.max(134, 64 + qLines.length * 20 + pg.opts.length * 22) : 134;
  const x = (VIEW_W - w) / 2;
  const y = VIEW_H - h - 18;

  ctx.fillStyle = 'rgba(14, 9, 5, 0.95)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a7442';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  ctx.strokeStyle = '#4a3820';
  ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

  // retrato emoldurado à esquerda
  const ps = 92;
  const px = x + 16;
  const py = y + 21;
  ctx.fillStyle = pg.ghost ? 'rgba(120, 150, 200, 0.28)' : 'rgba(60, 44, 24, 0.5)';
  ctx.fillRect(px, py, ps, ps);
  if (pg.portrait) {
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (pg.ghost) ctx.globalAlpha = 0.85;
    const sw = pg.portrait.width, sh = Math.min(pg.portrait.height, Math.round(pg.portrait.width * 13 / 16));
    ctx.drawImage(pg.portrait, 0, 0, sw, sh, px + 8, py + 8, ps - 16, (ps - 16) * sh / sw);
    ctx.restore();
  }
  ctx.strokeStyle = '#8a7442';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, ps, ps);

  const tx = px + ps + 20;
  ctx.textAlign = 'left';
  ctx.fillStyle = pg.ghost ? '#bcd0f0' : (pg.name === 'Jorge' ? '#b8d0e8' : '#e8c860');
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(pg.name, tx, y + 30);
  ctx.strokeStyle = 'rgba(138, 116, 66, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(tx, y + 39);
  ctx.lineTo(x + w - 20, y + 39);
  ctx.stroke();

  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#e8dcc0';
  if (asking) {
    let ly = y + 62;
    for (const ln of qLines) { ctx.fillText(ln, tx, ly); ly += 20; }
    ly += 4;
    pg.opts.forEach((o, i) => {
      const sel = i === pg.sel;
      ctx.fillStyle = sel ? '#f8e8a0' : '#a89870';
      ctx.font = sel ? 'bold 14px Georgia, serif' : '14px Georgia, serif';
      ctx.fillText(`${sel ? '▸ ' : '  '}${o.l}`, tx + 8, ly);
      ly += 22;
    });
  } else {
    const shown = pg.text.slice(0, Math.floor(dlg.reveal));
    let ly = y + 62;
    for (const ln of wrap(ctx, shown, tw)) { ctx.fillText(ln, tx, ly); ly += 21; }
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#9a8a62';
  ctx.font = 'italic 12px Georgia, serif';
  const revealed = asking || dlg.reveal >= pg.text.length;
  const prompt = asking ? '↑↓ escolher · E confirmar'
    : !revealed ? 'E — pular' : (dlg.queue.length ? 'E — continuar ▸' : 'E — fechar ✕');
  ctx.fillText(prompt, x + w - 18, y + h - 12);
  ctx.restore();
}
