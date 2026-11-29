// O grupo de Jorge (Fase F2 do plano de expansão).
//
// Jorge é controlado pelo jogador; até dois companheiros o seguem sozinhos,
// com táticas simples escolhidas nos altares (tecla P perto de um altar):
//   atacar   — vão atrás do maligno mais próximo
//   proteger — ficam junto de Jorge e só batem no que chega perto dele
//   poupar   — guardam a Fé: atacam pouco e curam quando podem
//
// Quem está no grupo é DERIVADO das flags (sabraNoGrupo, demetrioNoGrupo...),
// como as patentes do Anjo, então saves antigos e novos concordam sempre.
// A formação ativa mora em flags.formacao; a vida dos companheiros não é
// salva (volta cheia ao carregar), o que evita estados presos.
//
// Cada companheiro traz uma ferramenta de campo (tecla T):
//   Sabra    — o Cinto: laça uma criatura mansa, que passa a seguir Jorge e
//              pesa nas placas de pressão; T de novo a solta onde está
//   Demétrio — o Aríete: derruba muros rachados (T.CRACK) e deixa empurrar
//              os blocos pesados (T.HEAVY)
//   Atanásio — o Grimório: lê selos e inscrições (T.RUNE) e os desfaz

import { TILE_PX, SCALE, T } from './constants.js';
import { npcSprite, buildCordeiro } from './sprites.js';
import { sfx } from './audio.js';

const SPRITE_PX = 16 * SCALE;

export const COMPANIONS = {
  sabra: {
    name: 'Sabra', sprite: 'sabra', hpBase: 64, hpLv: 7, color: '#f0a8b8',
    role: 'Funda e adaga', tool: 'cinto', toolName: 'Cinto de Sabra',
    range: 210, atkCd: 1.15, dmg: 5, dmgLv: 1.2, guard: 1,
    joined: (f) => !!f.sabraNoGrupo && !f.sabraFicou,
    special: 'Chuva de pedras',
  },
  demetrio: {
    name: 'Demétrio', sprite: 'jorge:28:-6', hpBase: 120, hpLv: 12, color: '#c8b070',
    role: 'Escudo e machado', tool: 'ariete', toolName: 'Aríete de Demétrio',
    range: 44, atkCd: 1.0, dmg: 9, dmgLv: 1.6, guard: 0.55,
    joined: (f) => (!!f.demetrioNoGrupo && !f.demetrioCaiu) || !!f.demetrioVolta,
    special: 'Muralha de escudos',
  },
  atanasio: {
    name: 'Atanásio', sprite: 'anastacio:220:-8', hpBase: 58, hpLv: 6, color: '#b8a0f0',
    role: 'Alquimia', tool: 'grimorio', toolName: 'Grimório de Atanásio',
    range: 170, atkCd: 1.6, dmg: 6, dmgLv: 1.1, guard: 1.1,
    joined: (f) => !!f.atanasioNoGrupo && !f.atanasioMorto,
    special: 'Maldição tornada bênção',
  },
};

export const TACTICS = {
  atacar: 'Atacar',
  proteger: 'Proteger Jorge',
  poupar: 'Poupar a Fé',
};

// quem pode andar com Jorge agora (na ordem em que entraram)
export function roster(flags) {
  return Object.keys(COMPANIONS).filter((id) => COMPANIONS[id].joined(flags));
}

// a formação ativa: no máximo dois, só gente do grupo; completa sozinha
export function formation(flags) {
  const r = roster(flags);
  let f = (flags.formacao || []).filter((id) => r.includes(id));
  for (const id of r) if (f.length < 2 && !f.includes(id)) f.push(id);
  f = f.slice(0, 2);
  return f;
}

export function setFormation(flags, ids) {
  flags.formacao = ids.slice(0, 2);
}

export function inFormation(flags, id) {
  return formation(flags).includes(id);
}

export function tacticOf(flags, id) {
  return flags.taticas?.[id] || 'atacar';
}

// o tiro de funda de Sabra (e o frasco de Atanásio, que estoura em área)
class Shot {
  constructor(x, y, target, dmg, kind) {
    this.x = x; this.y = y;
    const dx = target.x - x, dy = (target.y - 14) - y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = kind === 'frasco' ? 300 : 520;
    this.vx = (dx / d) * sp; this.vy = (dy / d) * sp;
    this.dmg = dmg; this.kind = kind;
    this.t = 0; this.dead = false;
  }

  update(dt, world) {
    this.t += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.t > 1.2 || world.map.isSolidAt(this.x, this.y)) { this.burst(world); return; }
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - this.x, e.y - 14 - this.y) < 22) { this.hit(e, world); return; }
    }
  }

  hit(e, world) {
    if (this.kind === 'frasco') { this.burst(world); return; }
    e.takeDamage(this.dmg, this.vx * 0.3, this.vy * 0.3, world);
    if (Math.random() < 0.3) e.stunT = Math.max(e.stunT || 0, 0.8);
    this.dead = true;
  }

  burst(world) {
    if (this.dead) return;
    this.dead = true;
    if (this.kind !== 'frasco') return;
    world.fx.burst(this.x, this.y, '#a888e8', 16, 160);
    for (const e of world.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) < 80) {
        e.takeDamage(this.dmg, 0, 0, world);
        e.slowT = Math.max(e.slowT || 0, 2);
      }
    }
  }

  render(ctx, cam) {
    ctx.fillStyle = this.kind === 'frasco' ? '#b898f8' : '#c8c0b0';
    ctx.beginPath();
    ctx.arc(this.x - cam.x, this.y - cam.y, this.kind === 'frasco' ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export class Companion {
  constructor(id, slot) {
    this.id = id;
    this.def = COMPANIONS[id];
    this.slot = slot;
    this.x = 0; this.y = 0;
    this.hp = 1; this.hpMax = 1;
    this.down = false;
    this.fury = 0;
    this.atkT = 0.8;
    this.hitT = 0;
    this.dir = 'down';
    this.moving = false;
    this.anim = Math.random() * 4;
    this.flash = 0;
    this.placed = false;
    this.swing = 0;
  }

  get alive() { return !this.down; }
  get name() { return this.def.name; }

  scale(level) {
    const max = Math.round(this.def.hpBase + this.def.hpLv * (level - 1));
    if (max !== this.hpMax) {
      const ratio = this.hpMax > 1 ? this.hp / this.hpMax : 1;
      this.hpMax = max;
      this.hp = this.down ? 0 : Math.max(1, Math.round(max * ratio));
    }
  }

  // ao trocar de mapa (ou entrar no grupo): surge logo atrás de Jorge
  snapTo(p) {
    const side = this.slot === 0 ? -1 : 1;
    this.x = p.x + side * 30;
    this.y = p.y + 22;
    this.placed = true;
  }

  revive(frac = 1) {
    this.down = false;
    this.hp = Math.max(1, Math.round(this.hpMax * frac));
  }

  takeHit(dmg, world) {
    if (this.down) return;
    const real = Math.max(1, Math.round(dmg * this.def.guard));
    this.hp -= real;
    this.flash = 0.14;
    this.fury = Math.min(100, this.fury + 9);
    world.fx.text(this.x, this.y - 40, String(real), '#f0a090');
    if (this.hp <= 0) {
      this.hp = 0;
      this.down = true;
      world.fx.text(this.x, this.y - 60, `${this.name} caiu!`, '#e88060');
      world.fx.burst(this.x, this.y - 12, '#a8281e', 14, 160);
      sfx('hurt');
    }
  }

  moveAxis(map, mx, my) {
    const nx = this.x + mx, ny = this.y + my;
    const hw = 9, hh = 6;
    for (const [cx, cy] of [[nx - hw, ny - hh], [nx + hw, ny - hh], [nx - hw, ny + hh], [nx + hw, ny + hh]]) {
      if (map.isSolidAt(cx, cy)) return false;
    }
    this.x = nx; this.y = ny;
    return true;
  }

  walkToward(tx, ty, speed, dt, map) {
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { this.moving = false; return d; }
    const step = Math.min(d, speed * dt);
    const okX = this.moveAxis(map, (dx / d) * step, 0);
    const okY = this.moveAxis(map, 0, (dy / d) * step);
    // preso numa quina: desliza pelo outro eixo
    if (!okX && !okY) this.moveAxis(map, (dy / d) * step * 0.7, (dx / d) * step * 0.7);
    this.moving = true;
    if (Math.abs(dx) > Math.abs(dy)) this.dir = dx < 0 ? 'left' : 'right';
    else this.dir = dy < 0 ? 'up' : 'down';
    return d;
  }

  update(dt, world, party) {
    const p = world.player;
    this.anim += dt * (this.moving ? 8 : 2);
    this.flash = Math.max(0, this.flash - dt);
    this.hitT = Math.max(0, this.hitT - dt);
    this.swing = Math.max(0, this.swing - dt);
    if (!this.placed) this.snapTo(p);
    if (this.down) { this.moving = false; return; }

    // ficou muito para trás (porta, corda, esquiva longa): reaparece junto
    if (Math.hypot(p.x - this.x, p.y - this.y) > 420) this.snapTo(p);

    const tactic = tacticOf(world.flags, this.id);
    const leash = tactic === 'proteger' ? 110 : tactic === 'poupar' ? 150 : 260;
    const target = this.pickTarget(world, leash);

    // os malignos que encostam ferem também os companheiros
    if (this.hitT <= 0) {
      for (const e of world.enemies) {
        if (!e.alive || e.isNpcAlly || e.dormant) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < 30) {
          this.takeHit(Math.max(3, (e.dmg || 8) * 0.6), world);
          this.hitT = 0.9;
          break;
        }
      }
    }

    // Atanásio cura quem está mal (sempre no "poupar", e no aperto nos outros)
    if (this.id === 'atanasio') this.tryHeal(dt, world, party, tactic);

    // golpe especial: a barra de Fúria do companheiro cheia
    if (this.fury >= 100 && (target || p.hp < p.hpMax * 0.4)) {
      this.special(world, party);
      this.fury = 0;
    }

    this.atkT -= dt;
    if (target) {
      const d = Math.hypot(target.x - this.x, target.y - this.y);
      const want = this.def.range * 0.85;
      if (d > want) this.walkToward(target.x, target.y, 150, dt, world.map);
      else this.moving = false;
      const cd = this.def.atkCd * (tactic === 'poupar' ? 1.8 : 1);
      if (d <= this.def.range && this.atkT <= 0) {
        this.attack(target, world);
        this.atkT = cd;
      }
      return;
    }

    // sem alvo: segue Jorge em formação, um de cada lado, um passo atrás
    const side = this.slot === 0 ? -1 : 1;
    const fx = p.x + side * 34, fy = p.y + 26;
    const d = Math.hypot(fx - this.x, fy - this.y);
    if (d > 18) this.walkToward(fx, fy, d > 160 ? 230 : 150, dt, world.map);
    else this.moving = false;
  }

  pickTarget(world, leash) {
    const p = world.player;
    let best = null, bd = Infinity;
    for (const e of world.enemies) {
      if (!e.alive || e.isNpcAlly || e.dormant) continue;
      const dj = Math.hypot(e.x - p.x, e.y - p.y);
      if (dj > leash) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  attack(e, world) {
    const lv = world.player.level;
    const dmg = Math.round(this.def.dmg + this.def.dmgLv * lv);
    this.swing = 0.2;
    if (this.id === 'sabra') {
      world.spells.push(new Shot(this.x, this.y - 18, e, dmg, 'pedra'));
      sfx('swing');
    } else if (this.id === 'atanasio') {
      world.spells.push(new Shot(this.x, this.y - 18, e, dmg, 'frasco'));
      sfx('cast');
    } else {
      const dx = e.x - this.x, dy = e.y - this.y;
      const d = Math.hypot(dx, dy) || 1;
      e.takeDamage(dmg, (dx / d) * 320, (dy / d) * 320, world);
      // o escudo de Demétrio atordoa quem ele golpeia de frente
      if (Math.random() < 0.25) e.stunT = Math.max(e.stunT || 0, 0.6);
      sfx('heavy');
    }
    this.fury = Math.min(100, this.fury + 7);
  }

  tryHeal(dt, world, party, tactic) {
    this.healT = (this.healT ?? 2) - dt;
    if (this.healT > 0) return;
    const p = world.player;
    const limit = tactic === 'poupar' ? 0.7 : 0.4;
    const hurt = [p, ...party.members.filter((m) => !m.down)]
      .filter((u) => u.hp < u.hpMax * limit)
      .sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0];
    if (!hurt) { this.healT = 0.8; return; }
    const amount = Math.round(hurt.hpMax * 0.18);
    hurt.hp = Math.min(hurt.hpMax, hurt.hp + amount);
    world.fx.text(hurt.x, hurt.y - 50, `+${amount}`, '#a8e8a0');
    world.fx.burst(hurt.x, hurt.y - 18, '#b8f0b0', 10, 120);
    this.healT = tactic === 'poupar' ? 5 : 9;
  }

  special(world, party) {
    const p = world.player;
    world.fx.text(this.x, this.y - 62, `${this.name}: ${this.def.special}!`, this.def.color);
    sfx('cast');
    if (this.id === 'sabra') {
      const alvos = world.enemies.filter((e) => e.alive && Math.hypot(e.x - this.x, e.y - this.y) < 280).slice(0, 5);
      for (const e of alvos) {
        world.spells.push(new Shot(this.x, this.y - 18, e, 10 + p.level * 2, 'pedra'));
        e.stunT = Math.max(e.stunT || 0, 1.2);
      }
    } else if (this.id === 'demetrio') {
      p.invuln = Math.max(p.invuln, 2.2);
      p.shieldT = Math.max(p.shieldT || 0, 2.2);
      for (const e of world.enemies) {
        if (e.alive && Math.hypot(e.x - this.x, e.y - this.y) < 150) e.stunT = Math.max(e.stunT || 0, 1);
      }
      world.fx.burst(p.x, p.y - 20, '#e8d8a0', 22, 200);
    } else if (this.id === 'atanasio') {
      for (const u of [p, ...party.members]) {
        if (u.down) u.revive(0.3);
        else u.hp = Math.min(u.hpMax, u.hp + Math.round(u.hpMax * 0.3));
      }
      world.fx.burst(this.x, this.y - 20, '#b8f0b0', 24, 220);
    }
  }

  render(ctx, cam) {
    const x = this.x - cam.x, y = this.y - cam.y;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const sheet = npcSprite(this.def.sprite);
    const frames = sheet[this.dir] || sheet.down;
    const img = frames[this.moving ? Math.floor(this.anim) % frames.length : 0];
    ctx.save();
    if (this.down) {
      // caído: deitado de lado, pálido
      ctx.globalAlpha = 0.6;
      ctx.translate(x, y - 6);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(img, -SPRITE_PX / 2, -SPRITE_PX / 2, SPRITE_PX, SPRITE_PX);
    } else {
      if (this.flash > 0) ctx.filter = 'brightness(2.4) saturate(0.3)';
      ctx.drawImage(img, Math.round(x - SPRITE_PX / 2), Math.round(y - SPRITE_PX + 8), SPRITE_PX, SPRITE_PX);
    }
    ctx.restore();
    if (this.down) {
      ctx.font = 'bold 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e88060';
      ctx.fillText('caído · altar ou Q', x, y - 40);
    }
  }
}

// criatura mansa que o Cinto de Sabra laça e conduz (bode, mula, novilho)
export class Beast {
  constructor(def, mapId, i) {
    this.def = def;
    this.key = `${mapId}:${def.id || i}`;
    this.name = def.name;
    this.x = (def.tx + 0.5) * TILE_PX;
    this.y = (def.ty + 0.5) * TILE_PX;
    this.led = false;
    this.anim = 0;
  }

  update(dt, world) {
    this.anim += dt;
    if (!this.led) return;
    const p = world.player;
    const dx = p.x - this.x, dy = p.y + 30 - this.y;
    const d = Math.hypot(dx, dy);
    if (d > 520) { this.x = p.x; this.y = p.y + 30; return; }
    if (d > 46) {
      const step = Math.min(d - 40, 160 * dt);
      const nx = this.x + (dx / d) * step, ny = this.y + (dy / d) * step;
      if (!world.map.isSolidAt(nx, this.y)) this.x = nx;
      if (!world.map.isSolidAt(this.x, ny)) this.y = ny;
    }
    // uma placa pesada no caminho: a criatura empaca em cima dela
    const tx = Math.floor(this.x / TILE_PX), ty = Math.floor(this.y / TILE_PX);
    const plate = (world.puzzle?.def.plates || []).find((pl) => pl.heavy && pl.tx === tx && pl.ty === ty
      && world.map.get(tx, ty) !== T.HEAVY && world.map.get(tx, ty) !== T.BLOCK);
    if (plate) {
      this.led = false;
      this.x = (tx + 0.5) * TILE_PX;
      this.y = (ty + 0.5) * TILE_PX;
      world.fx.text(this.x, this.y - 50, `${this.name} empaca em cima da placa.`, '#e8d8b0');
    }
  }

  render(ctx, cam) {
    const img = buildCordeiro();
    const x = this.x - cam.x, y = this.y - cam.y;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.filter = this.def.tint || 'sepia(0.7) brightness(0.7)';
    const frame = img[Math.floor(this.anim * 3) % img.length];
    ctx.drawImage(frame, Math.round(x - SPRITE_PX / 2), Math.round(y - SPRITE_PX + 8), SPRITE_PX, SPRITE_PX);
    ctx.restore();
    if (this.led) {
      ctx.strokeStyle = '#e8d8b0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y - 18, 8, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

// o grupo vivo no mapa atual
export class Party {
  constructor() {
    this.members = [];
    this.key = '';
    this.beasts = [];
  }

  // refaz a lista quando a formação muda; preserva a vida de quem continua
  sync(world) {
    const ids = formation(world.flags);
    const key = ids.join(',');
    if (key !== this.key) {
      const old = Object.fromEntries(this.members.map((m) => [m.id, m]));
      this.members = ids.map((id, i) => {
        const m = old[id] || new Companion(id, i);
        m.slot = i;
        if (!old[id]) { m.scale(world.player.level); m.hp = m.hpMax; m.snapTo(world.player); }
        return m;
      });
      this.key = key;
    }
    for (const m of this.members) m.scale(world.player.level);
  }

  has(id) { return this.members.some((m) => m.id === id && !m.down); }

  onEnterMap(world, def) {
    this.sync(world);
    for (const m of this.members) m.snapTo(world.player);
    // criaturas do mapa; a que vinha laçada continua junto de Jorge
    const led = this.beasts.find((b) => b.led);
    this.beasts = (def.beasts || [])
      .filter((b) => !b.when || b.when(world.flags))
      .map((b, i) => new Beast(b, world.mapId, i));
    if (led && led.def.travels) {
      led.x = world.player.x; led.y = world.player.y + 30;
      this.beasts.push(led);
    }
  }

  // corpos que pesam numa placa de pressão
  bodies(world) {
    const out = [world.player];
    for (const m of this.members) if (!m.down) out.push(m);
    for (const b of this.beasts) out.push(b);
    return out;
  }

  reviveAll() {
    for (const m of this.members) { m.revive(1); m.fury = 0; }
  }

  // Q com companheiro caído por perto: a poção vai para ele
  tryPotionRevive(world) {
    const p = world.player;
    const fallen = this.members.find((m) => m.down && Math.hypot(m.x - p.x, m.y - p.y) < 110);
    if (!fallen || p.potions <= 0) return false;
    p.potions -= 1;
    fallen.revive(0.5);
    world.fx.text(fallen.x, fallen.y - 50, `${fallen.name} se levanta!`, '#a8e8a0');
    sfx('pray');
    return true;
  }

  update(dt, world) {
    this.sync(world);
    for (const m of this.members) m.update(dt, world, this);
    for (const b of this.beasts) b.update(dt, world);
  }

  // T: a ferramenta do companheiro certo para o que estiver diante de Jorge
  useTool(world) {
    const p = world.player;
    const near = (x, y, r = 80) => Math.hypot(p.x - x, p.y - y) < r;
    const say = (msg, color = '#c0b090') => world.fx.text(p.x, p.y - 58, msg, color);
    if (!this.members.length) {
      say('Jorge está sozinho. Nenhuma ferramenta além das suas mãos.');
      return 'nenhum';
    }

    // o Cinto de Sabra: laçar ou soltar uma criatura
    const beast = this.beasts.find((b) => near(b.x, b.y, 90));
    if (beast) {
      if (!this.has('sabra')) { say('A criatura não confia em ti. Sabra saberia laçá-la.'); return 'falta'; }
      beast.led = !beast.led;
      sfx('swing');
      say(beast.led ? `Sabra passa o cinto no pescoço de ${beast.name}.` : `Sabra solta ${beast.name}.`, '#f0c0c8');
      return beast.led ? 'lacou' : 'soltou';
    }

    // o Aríete de Demétrio: o muro rachado mais perto, à frente de Jorge
    const ptx = Math.floor(p.x / TILE_PX), pty = Math.floor(p.y / TILE_PX);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = ptx + dx, ty = pty + dy;
        const tile = world.map.get(tx, ty);
        if (tile === T.CRACK) {
          if (!this.has('demetrio')) { say('O muro está rachado. Um ombro forte o derrubaria.'); return 'falta'; }
          breakCrack(world, tx, ty);
          return 'muro';
        }
        if (tile === T.RUNE) {
          if (!this.has('atanasio')) { say('Letras de um alfabeto que não conheces. Alguém versado em feitiços as leria.'); return 'falta'; }
          readRune(world, tx, ty);
          return 'runa';
        }
      }
    }
    if (world.map.get(ptx, pty) === T.HEAVY) return 'nada';
    say('Nada aqui pede a ajuda do grupo.');
    return 'nada';
  }

  // entram na lista ordenada por Y junto com Jorge e os NPCs
  entities() {
    return [...this.beasts, ...this.members];
  }
}

// muro rachado derrubado: fica no chão para sempre (flags.rachas)
export function breakCrack(world, tx, ty) {
  const map = world.map;
  const floor = map.crackFloor ?? map.gateFloor ?? T.STONE;
  // derruba o trecho rachado inteiro (rachas vizinhas caem juntas)
  const stack = [[tx, ty]];
  const keyBase = world.mapId;
  world.flags.rachas = world.flags.rachas || {};
  while (stack.length) {
    const [x, y] = stack.pop();
    if (map.get(x, y) !== T.CRACK) continue;
    map.set(x, y, floor);
    world.flags.rachas[`${keyBase}:${x},${y}`] = true;
    world.fx.burst((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, '#a89878', 14, 180);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  world.fx.addShake(6);
  sfx('heavy');
  world.fx.text(world.player.x, world.player.y - 58, 'Demétrio mete o ombro. O muro vem abaixo!', '#e8d8a0');
}

// selo lido por Atanásio: as letras se apagam e a passagem se abre
export function readRune(world, tx, ty) {
  const map = world.map;
  const floor = map.crackFloor ?? map.gateFloor ?? T.STONE;
  const stack = [[tx, ty]];
  world.flags.runas = world.flags.runas || {};
  while (stack.length) {
    const [x, y] = stack.pop();
    if (map.get(x, y) !== T.RUNE) continue;
    map.set(x, y, floor);
    world.flags.runas[`${world.mapId}:${x},${y}`] = true;
    world.fx.burst((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, '#b8a0f0', 12, 160);
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  sfx('cast');
  const msg = world.map.runeMsg || 'Atanásio lê o selo em voz baixa. As letras se apagam uma a uma.';
  world.fx.text(world.player.x, world.player.y - 58, msg, '#c8b8f8');
}

// muros e selos já desfeitos ficam desfeitos ao voltar ao mapa
export function restoreBroken(world, map) {
  const id = world.mapId;
  const floor = map.crackFloor ?? map.gateFloor ?? T.STONE;
  for (const k of Object.keys(world.flags.rachas || {})) {
    const [m, xy] = k.split(':');
    if (m !== id) continue;
    const [x, y] = xy.split(',').map(Number);
    if (map.get(x, y) === T.CRACK) map.set(x, y, floor);
  }
  for (const k of Object.keys(world.flags.runas || {})) {
    const [m, xy] = k.split(':');
    if (m !== id) continue;
    const [x, y] = xy.split(',').map(Number);
    if (map.get(x, y) === T.RUNE) map.set(x, y, floor);
  }
}

// HUD: retrato, vida e fúria de cada companheiro, abaixo das barras de Jorge
export function renderPartyHud(ctx, party) {
  let y = 88;
  ctx.save();
  for (const m of party.members) {
    ctx.fillStyle = 'rgba(14, 9, 5, 0.7)';
    ctx.fillRect(14, y, 150, 26);
    ctx.strokeStyle = m.down ? '#7a3020' : '#6a5430';
    ctx.lineWidth = 1;
    ctx.strokeRect(14.5, y + 0.5, 149, 25);
    const img = npcSprite(m.def.sprite).down[0];
    ctx.drawImage(img, 0, 0, 16, 12, 16, y + 2, 22, 17);
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = m.down ? '#e88060' : m.def.color;
    ctx.fillText(m.down ? `${m.name} (caído)` : m.name, 42, y + 10);
    ctx.fillStyle = '#241a10';
    ctx.fillRect(42, y + 14, 116, 5);
    ctx.fillStyle = '#a8281e';
    ctx.fillRect(42, y + 14, 116 * (m.hp / m.hpMax), 5);
    ctx.fillStyle = '#241a10';
    ctx.fillRect(42, y + 20, 116, 3);
    ctx.fillStyle = m.fury >= 100 ? '#f8d040' : '#b88820';
    ctx.fillRect(42, y + 20, 116 * (m.fury / 100), 3);
    y += 30;
  }
  ctx.restore();
}
