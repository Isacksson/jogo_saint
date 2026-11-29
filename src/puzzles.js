// Quebra-cabeças de sala: blocos de pedra, placas de pressão, alavancas,
// braseiros em ordem, portas lacradas e a cruz que recomeça a sala.
//
// Definição em def.puzzle de um mapa:
//   blocks:   [[tx, ty], ...]           blocos empurráveis (T.BLOCK)
//   heavyBlocks: [[tx, ty], ...]        blocos pesados (T.HEAVY): só com Demétrio
//   plates:   [{ tx, ty, id, heavy }]   placa: pressionada por bloco, por Jorge,
//             por um companheiro ou por uma criatura laçada; `heavy` só aceita
//             bloco ou criatura
//   levers:   [{ tx, ty, id, label }]   E alterna
//   braziers: [{ tx, ty, id, sym }]     E acende; `order` diz a sequência certa
//   order:    ['id', ...]               errar a ordem apaga todos
//   doors:    [{ key, tiles: [[x,y]], open(state), msg }]
//             portas de T.SEAL; abertas, ficam abertas para sempre (flags.puzzles)
//   reset:    [tx, ty]                  cruz de madeira: E devolve os blocos
//   onSolve:  { key: (world) => {} }    efeito extra ao abrir uma porta
//
// O estado vivo (blocos, chamas, alavancas) mora na sala e se perde ao recarregar
// o jogo; só o que foi resolvido é salvo, então nada fica preso pela metade.

import { T, TILE_PX } from './constants.js';
import { input } from './input.js';
import { sfx } from './audio.js';

const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const PUSH_DELAY = 0.22;

export class RoomPuzzle {
  constructor(mapId, map, def) {
    this.mapId = mapId;
    this.map = map;
    this.def = def;
    this.blocks = (def.blocks || []).map(([x, y]) => [x, y]);
    this.heavy = (def.heavyBlocks || []).map(([x, y]) => [x, y]);
    this.lit = [];
    this.levers = {};
    this.pushT = 0;
    this.pushDir = null;
    this.placeBlocks();
  }

  placeBlocks() {
    for (const [x, y] of this.blocks) this.map.set(x, y, T.BLOCK);
    for (const [x, y] of this.heavy) this.map.set(x, y, T.HEAVY);
  }

  key(k) { return `${this.mapId}:${k}`; }

  isOpen(flags, k) { return !!flags.puzzles?.[this.key(k)]; }

  // ao entrar na sala: portas já resolvidas continuam abertas
  restore(flags) {
    for (const d of this.def.doors || []) {
      if (this.isOpen(flags, d.key) || d.preopen?.(flags)) for (const [x, y] of d.tiles) this.map.set(x, y, d.floor ?? this.floorAt(x, y));
      else for (const [x, y] of d.tiles) this.map.set(x, y, T.SEAL);
    }
  }

  floorAt() { return this.def.floor ?? T.STONE; }

  // `who` é a lista de corpos sobre o mapa: Jorge, companheiros, criaturas
  plateDown(p, who) {
    const t = this.map.get(p.tx, p.ty);
    if (t === T.BLOCK || t === T.HEAVY) return true;
    const on = (b) => Math.floor(b.x / TILE_PX) === p.tx && Math.floor(b.y / TILE_PX) === p.ty;
    const bodies = Array.isArray(who) ? who : [who];
    // só um bloco ou uma criatura pesam o bastante numa placa pesada
    if (p.heavy) return bodies.some((b) => b.led !== undefined && on(b));
    return bodies.some(on);
  }

  state(who) {
    const plates = {};
    for (const p of this.def.plates || []) plates[p.id] = this.plateDown(p, who);
    return { plates, levers: this.levers, lit: this.lit, order: this.def.order || [] };
  }

  // E diante de alavanca, braseiro ou cruz; devolve true se consumiu a tecla
  interact(world) {
    const p = world.player;
    const near = (o, r = 60) => Math.hypot(p.x - (o.tx + 0.5) * TILE_PX, p.y - (o.ty + 0.5) * TILE_PX) < r;
    for (const lv of this.def.levers || []) {
      if (!near(lv)) continue;
      this.levers[lv.id] = !this.levers[lv.id];
      sfx('hit');
      world.fx.text(p.x, p.y - 58, this.levers[lv.id] ? 'A alavanca desce com um estalo.' : 'A alavanca volta.', '#c8b890');
      return true;
    }
    for (const b of this.def.braziers || []) {
      if (!near(b)) continue;
      if (this.lit.includes(b.id)) {
        world.fx.text(p.x, p.y - 58, `O braseiro do ${b.sym} já arde.`, '#c0b090');
        return true;
      }
      this.lit.push(b.id);
      sfx('cast');
      world.fx.burst((b.tx + 0.5) * TILE_PX, (b.ty + 0.5) * TILE_PX - 30, '#f0a040', 14, 140);
      const order = this.def.order || [];
      const ok = order.slice(0, this.lit.length).every((id, i) => id === this.lit[i]);
      if (!ok) {
        // a ordem errada: o sopro da cripta apaga todos
        this.lit = [];
        world.fx.addShake(3);
        world.fx.text(p.x, p.y - 58, this.def.wrongMsg || 'Um sopro frio apaga todas as chamas.', '#a8b8d0');
        sfx('hurt');
      }
      return true;
    }
    if (this.def.reset && near({ tx: this.def.reset[0], ty: this.def.reset[1] })) {
      for (const [x, y] of [...this.blocks, ...this.heavy]) this.map.set(x, y, this.floorAt(x, y));
      this.blocks = (this.def.blocks || []).map(([x, y]) => [x, y]);
      this.heavy = (this.def.heavyBlocks || []).map(([x, y]) => [x, y]);
      this.placeBlocks();
      this.lit = [];
      this.levers = {};
      sfx('pray');
      world.fx.text(p.x, p.y - 58, 'Jorge reza. A sala volta a ser como era.', '#f0e0b0');
      return true;
    }
    return false;
  }

  canPushInto(x, y, world) {
    if (this.map.isSolidTile(x, y)) return false;
    // nem sobre portais, nem sobre gente
    for (const pt of world.portals) {
      if (x >= pt.x && x < pt.x + pt.w && y >= pt.y && y < pt.y + pt.h) return false;
    }
    for (const n of world.npcs) {
      if (n.visible(world.flags) && Math.floor(n.x / TILE_PX) === x && Math.floor(n.y / TILE_PX) === y) return false;
    }
    for (const b of world.party?.beasts || []) {
      if (Math.floor(b.x / TILE_PX) === x && Math.floor(b.y / TILE_PX) === y) return false;
    }
    return true;
  }

  update(dt, world) {
    const p = world.player;
    // empurrar: segurar a direção contra um bloco por um instante
    let dir = null;
    for (const d of Object.keys(DIRS)) if (input.isHeld(d)) { dir = d; break; }
    let target = null;
    if (dir && p.state === 'normal') {
      const [dx, dy] = DIRS[dir];
      const tx = Math.floor((p.x + dx * TILE_PX * 0.55) / TILE_PX);
      const ty = Math.floor((p.y - 6 + dy * TILE_PX * 0.45) / TILE_PX);
      const t = this.map.get(tx, ty);
      if (t === T.BLOCK) target = [tx, ty, dx, dy, T.BLOCK];
      else if (t === T.HEAVY) {
        if (world.party?.has('demetrio')) target = [tx, ty, dx, dy, T.HEAVY];
        else if (!this.heavyWarned) {
          this.heavyWarned = true;
          world.fx.text(p.x, p.y - 58, 'Pesado demais para um homem só. Com Demétrio ao lado, talvez.', '#c0b090');
        }
      }
    }
    if (target && this.pushDir === dir) this.pushT += dt;
    else { this.pushT = 0; this.pushDir = target ? dir : null; }
    if (target && this.pushT >= PUSH_DELAY) {
      const [tx, ty, dx, dy, kind] = target;
      if (this.canPushInto(tx + dx, ty + dy, world)) {
        this.map.set(tx, ty, this.floorAt(tx, ty));
        this.map.set(tx + dx, ty + dy, kind);
        const list = kind === T.HEAVY ? this.heavy : this.blocks;
        const b = list.find(([x, y]) => x === tx && y === ty);
        if (b) { b[0] += dx; b[1] += dy; }
        sfx('heavy');
        world.fx.burst((tx + dx + 0.5) * TILE_PX, (ty + dy + 1) * TILE_PX, '#a89878', 8, 80);
      }
      this.pushT = -0.15; // uma pausa entre um empurrão e outro
    }

    // portas: abrem quando a condição se cumpre, e então ficam abertas
    const st = this.state(world.party ? world.party.bodies(world) : p);
    for (const d of this.def.doors || []) {
      if (this.isOpen(world.flags, d.key) || d.preopen?.(world.flags) || !d.open(st)) continue;
      world.flags.puzzles = world.flags.puzzles || {};
      world.flags.puzzles[this.key(d.key)] = true;
      for (const [x, y] of d.tiles) {
        this.map.set(x, y, d.floor ?? this.floorAt(x, y));
        world.fx.burst((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, '#e8d8a0', 12, 140);
      }
      world.fx.addShake(5);
      sfx('level');
      if (d.msg) world.fx.text(p.x, p.y - 64, d.msg, '#f0e0b0');
      this.def.onSolve?.[d.key]?.(world);
    }
  }

  render(ctx, cam, world, elapsed) {
    const p = world.player;
    const st = this.state(world.party ? world.party.bodies(world) : p);
    const label = (txt, x, y) => {
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(txt, x, y);
      ctx.fillStyle = '#e8cf9a';
      ctx.fillText(txt, x, y);
    };
    const near = (o) => Math.hypot(p.x - (o.tx + 0.5) * TILE_PX, p.y - (o.ty + 0.5) * TILE_PX) < 60;

    for (const pl of this.def.plates || []) {
      const x = pl.tx * TILE_PX - cam.x, y = pl.ty * TILE_PX - cam.y;
      const down = st.plates[pl.id];
      ctx.fillStyle = '#2a2622';
      ctx.fillRect(x + 6, y + 6, TILE_PX - 12, TILE_PX - 12);
      ctx.fillStyle = down ? '#8a7a4a' : '#6a6458';
      ctx.fillRect(x + 9, y + (down ? 11 : 8), TILE_PX - 18, TILE_PX - 20);
      if (down) {
        ctx.fillStyle = 'rgba(240, 216, 120, 0.25)';
        ctx.fillRect(x + 4, y + 4, TILE_PX - 8, TILE_PX - 8);
      }
    }

    for (const lv of this.def.levers || []) {
      const x = (lv.tx + 0.5) * TILE_PX - cam.x, y = (lv.ty + 0.5) * TILE_PX - cam.y;
      const on = !!this.levers[lv.id];
      ctx.fillStyle = '#3a3430';
      ctx.fillRect(x - 10, y + 4, 20, 8);
      ctx.strokeStyle = '#7a6040';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, y + 6);
      ctx.lineTo(x + (on ? 12 : -12), y - 16);
      ctx.stroke();
      ctx.fillStyle = on ? '#c8a040' : '#8a7a60';
      ctx.beginPath();
      ctx.arc(x + (on ? 12 : -12), y - 16, 4, 0, Math.PI * 2);
      ctx.fill();
      if (near(lv)) label(`E — ${lv.label || 'Alavanca'}`, x, y - 30);
    }

    for (const b of this.def.braziers || []) {
      const x = (b.tx + 0.5) * TILE_PX - cam.x, y = (b.ty + 0.5) * TILE_PX - cam.y;
      const on = st.lit.includes(b.id);
      ctx.fillStyle = '#5a5258';
      ctx.fillRect(x - 6, y - 20, 12, 24);
      ctx.fillStyle = '#3a3238';
      ctx.fillRect(x - 11, y - 25, 22, 7);
      if (on) {
        const fl = 0.75 + 0.25 * Math.sin(elapsed * 11 + b.tx);
        const g = ctx.createRadialGradient(x, y - 30, 2, x, y - 30, 60);
        g.addColorStop(0, `rgba(248, 180, 90, ${0.45 * fl})`);
        g.addColorStop(1, 'rgba(248, 180, 90, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - 60, y - 90, 120, 120);
        ctx.fillStyle = '#f8b048';
        ctx.beginPath();
        ctx.ellipse(x, y - 32, 6, 10 * fl, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0b0';
        ctx.beginPath();
        ctx.ellipse(x, y - 30, 3, 5 * fl, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = 'italic 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c8b890';
      ctx.fillText(b.sym, x, y + 18);
      if (near(b) && !on) label('E — Acender', x, y - 46);
    }

    if (this.def.reset) {
      const [rx, ry] = this.def.reset;
      const x = (rx + 0.5) * TILE_PX - cam.x, y = (ry + 0.5) * TILE_PX - cam.y;
      ctx.fillStyle = '#6a4a2a';
      ctx.fillRect(x - 3, y - 30, 6, 32);
      ctx.fillRect(x - 12, y - 22, 24, 6);
      if (near({ tx: rx, ty: ry })) label('E — Recomeçar a sala', x, y - 40);
    }
  }
}
