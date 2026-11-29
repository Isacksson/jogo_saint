// As galerias das fossas (Fase F4): entre a entrada de cada fossa e a arena do
// chefe, seis salas de quebra-cabeça presas a uma regra do pecado (plano, §5.1).
//
//   Ira      — barulho: golpes e alavancas acordam a guarnição; o estrondo
//              devolve as pedras da sala ao lugar. Pedras afundam na lava.
//   Inveja   — reflexo: um duplo de Jorge anda espelhado; o feixe do farol
//              corre reto e os espelhos giram com E.
//   Gula     — miragem: a névoa esconde chão de fumaça; quem jejua vê o chão
//              firme, quem come cura e chama glutões. O Espelho revela a fumaça.
//   Avareza  — peso: a ponte não aguenta bolsa de 50 denários; sacos de 25
//              pesam nas lajes e nos pratos da balança; o cofre de esmola alivia.
//   Luxúria  — sedução: vozes trocam os passos; o Cordeiro escorrega até topar
//              em algo e recusa as pétalas.
//   Preguiça — torpor: os possessos só se mexem quando Jorge se mexe; as pedras
//              adormecidas só deslizam enquanto o sino da sala ecoa.
//
// Cada sala é um desenho de 11×9 em texto (legenda em CHARS). A fábrica monta o
// mapa, o quebra-cabeça (puzzles.js), os NPCs de inscrição, os tesouros das
// alcovas e o objeto da regra (GalleryRule), que o laço do jogo consulta.
// Cada alcova acima de uma sala só abre com um instrumento obtido mais adiante
// ou com a ferramenta de um companheiro: volta-se a ela depois do chefe.

import { VIRTUDE_GALERIA } from './atoii.js';
import { T, TILE_PX } from './constants.js';
import { sfx } from './audio.js';
import { npcSprite, buildCordeiro } from './sprites.js';
import { hasInstrument } from './instruments.js';
import { heldDir } from './puzzles.js';

export const ROOM_W = 11;
export const ROOM_H = 9;
export const ROOM_Y0 = 6;      // linha de topo das salas no mapa
export const DOOR_LY = 4;      // linha local das portas entre salas
export const roomX0 = (i) => 1 + i * 12;

const BRIDGE_LIMIT = 50;       // denários que a ponte ainda aguenta (menos que isso)
const SACK = 25;               // um saco de moedas
const WAKE_TIME = 7;           // segundos que as pedras ficam acordadas após o sino
const NOISE_MAX = 100;

// legenda dos desenhos de sala
//   .  chão          #  parede          +  cruz que recomeça a sala
//   s  inscrição     q  NPC especial    B  bloco    H  bloco pesado
//   p  laje rasa     P  laje funda      1-4 alavancas ligadas
//   z  sentinela adormecida (Ira)       L  lava (a pedra afunda nela)
//   d  início do duplo  E  farol  O  olho de pedra  / \  espelhos (Inveja)
//   ~  névoa de chão firme  o  névoa de fumaça  f  comida (Gula)
//   X  abismo  =  ponte  c  cofre de esmola  g  moedas  A Z  pratos (Avareza)
//   C  Cordeiro  x  pétalas  v  vozes (Luxúria)
//   S  pedra adormecida  b  sino  m  possesso em torpor (Preguiça)

function parseRooms(rooms) {
  return rooms.map((room, i) => {
    const x0 = roomX0(i);
    const cells = [];
    room.map.forEach((row, ly) => {
      if (row.length !== ROOM_W) throw new Error(`sala ${i} linha ${ly}: ${row.length} colunas`);
      [...row].forEach((ch, lx) => cells.push({ ch, lx, ly, x: x0 + lx, y: ROOM_Y0 + ly }));
    });
    if (room.map.length !== ROOM_H) throw new Error(`sala ${i}: ${room.map.length} linhas`);
    const of = (chs) => cells.filter((c) => chs.includes(c.ch));
    return { ...room, index: i, x0, y0: ROOM_Y0, cells, of };
  });
}

// ---------------------------------------------------------------------------
// a fábrica
// ---------------------------------------------------------------------------

function makeGaleria(cfg) {
  const rooms = parseRooms(cfg.rooms);
  const n = rooms.length;
  const w = n * 12 + 1, h = 16;
  const { floor, wall } = cfg;
  const doorY = ROOM_Y0 + DOOR_LY;

  const puzzle = {
    floor, blocks: [], heavyBlocks: [], sleepBlocks: [], lambs: [],
    plates: [], levers: [], doors: [], resets: [],
    sink: (world, x, y, t) => !!world.rule?.sink?.(x, y, t),
    // a última porta grava a virtude contrária ao pecado (atoii.js)
    onSolve: { [`sala${n - 1}`]: (world) => { world.flags[VIRTUDE_GALERIA[cfg.rule]] = true; } },
  };
  const npcs = [], spawns = [], treasures = [], mirages = [], anchors = [];

  for (const r of rooms) {
    const i = r.index;
    for (const c of r.of('B')) puzzle.blocks.push([c.x, c.y, i]);
    for (const c of r.of('H')) puzzle.heavyBlocks.push([c.x, c.y, i]);
    for (const c of r.of('S')) puzzle.sleepBlocks.push([c.x, c.y, i]);
    for (const c of r.of('C')) puzzle.lambs.push([c.x, c.y, i]);
    r.of('p').forEach((c, k) => puzzle.plates.push({ tx: c.x, ty: c.y, id: `r${i}p${k}`, room: i }));
    r.of('P').forEach((c, k) => puzzle.plates.push({ tx: c.x, ty: c.y, id: `r${i}P${k}`, room: i, heavy: true }));
    for (const c of r.of('1234')) {
      const links = (r.links?.[c.ch] || []).map((k) => `r${i}l${k}`);
      puzzle.levers.push({ tx: c.x, ty: c.y, id: `r${i}l${c.ch}`, room: i, links, label: 'Alavanca' });
    }
    for (const c of r.of('+')) puzzle.resets.push([c.x, c.y, i]);
    for (const c of r.of('z')) spawns.push(['imundo', c.x, c.y]);
    for (const c of r.of('m')) spawns.push(['possesso', c.x, c.y]);
    r.of('s').forEach((c, k) => npcs.push({
      id: `${cfg.id}_insc${i}${k ? `_${k}` : ''}`, tx: c.x, ty: c.y, kind: 'object', object: 'grave',
      name: `Inscrição da ${i + 1}ª sala`, lines: () => [`"${r.sign}"`],
    }));
    for (const c of r.of('q')) npcs.push({ ...cfg.special, tx: c.x, ty: c.y });

    const plateIds = puzzle.plates.filter((p) => p.room === i).map((p) => p.id);
    const solved = (st) => {
      if (!plateIds.every((id) => st.plates[id])) return false;
      const R = st.world?.rule;
      if (r.of('O').length && !R?.beamHit(i)) return false;
      if (r.of('AZ').length && !R?.pansBalanced(i)) return false;
      if (r.goal) {
        for (const [k, want] of Object.entries(r.goal)) if (!!st.levers[`r${i}l${k}`] !== want) return false;
      }
      return true;
    };
    puzzle.doors.push({
      key: `sala${i}`, tiles: [[r.x0 + ROOM_W, doorY]], open: solved,
      preopen: (f) => !!f.sealsBroken?.[cfg.fossa],
      msg: i === n - 1 ? cfg.doneMsg : 'A porta de pedra cede. A sala seguinte espera.',
    });

    // a alcova acima da sala: aberta por instrumento ou companheiro
    const al = r.alcove;
    if (al) {
      const gx = r.x0 + 5;
      if (al.gate === 'mirage') {
        mirages.push({ tx: gx, ty: 5, tiles: [[gx, 5]], to: floor, inst: al.inst, label: al.label, msg: al.msg, hint: al.hint });
      }
      if (al.gate === 'lava') anchors.push([gx, 2], [gx, ROOM_Y0 + 1]); // ida e volta da Corda
      (al.loot || []).forEach((item, k) => treasures.push({ tx: r.x0 + 4 + k * 2, ty: 2, item }));
    }
  }

  return {
    name: cfg.name, w, h,
    base: wall, outside: wall, gateFloor: floor,
    dark: cfg.dark, mood: 'dark',
    peaceText: cfg.peaceText,
    generate(m) {
      for (const r of rooms) {
        m.fillRect(r.x0, ROOM_Y0, ROOM_W, ROOM_H, floor);
        for (const c of r.cells) {
          const t = { '#': wall, L: T.LAVA, X: T.CHASM, '=': T.BRIDGE, x: T.PETALS,
            c: T.FURN, b: T.FURN, E: T.FURN, O: T.FURN, '/': T.FURN, '\\': T.FURN }[c.ch];
          if (t !== undefined) m.set(c.x, c.y, t);
        }
        m.set(r.x0 + ROOM_W, doorY, floor); // porta (lacrada pelo quebra-cabeça)
        const al = r.alcove;
        if (al) {
          const gx = r.x0 + 5;
          m.fillRect(r.x0 + 3, 1, 5, 4, floor);
          const gate = { crack: T.CRACK, rune: T.RUNE, mirage: wall, lava: T.LAVA }[al.gate];
          m.set(gx, 5, gate);
          if (al.gate === 'lava') m.fillRect(r.x0 + 3, 4, 5, 1, T.LAVA);
        }
      }
      m.set(0, doorY, floor); // entrada
    },
    puzzle,
    gallery: { id: cfg.id, rule: cfg.rule, fossa: cfg.fossa, rooms },
    spawns,
    npcs,
    treasures,
    mirages,
    anchors,
    altars: [[roomX0(0) + 9, ROOM_Y0 + 1]],
    portals: [
      { x: 0, y: doorY, w: 1, h: 1, to: cfg.entry.to, tx: cfg.entry.tx, ty: cfg.entry.ty },
      { x: w - 1, y: doorY, w: 1, h: 1, to: cfg.fossa, tx: 4, ty: 3 },
    ],
    spawn: [1, doorY],
  };
}

// ponto de chegada pela entrada e pela volta da fossa
export const galleryEntry = () => [1, ROOM_Y0 + DOOR_LY];
export const galleryBack = (id) => [GALLERY_MAPS[id].w - 2, ROOM_Y0 + DOOR_LY];

// ---------------------------------------------------------------------------
// o objeto da regra
// ---------------------------------------------------------------------------

const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const VOICES = [
  '"Para que tanta pressa, cavaleiro? Fica comigo."',
  '"Ninguém precisa saber. Vem por aqui."',
  '"Tão cansado... deixa a lança e descansa."',
];

export class GalleryRule {
  constructor(mapId, def, map) {
    this.mapId = mapId;
    this.def = def;
    this.map = map;
    this.kind = def.gallery.rule;
    this.rooms = def.gallery.rooms;
    this.noise = 0;
    this.prevState = 'normal';
    this.prevTile = null;
    this.prevPos = null;
    this.moved = false;
    this.seen = new WeakSet();
    // Inveja: espelhos (posição → '/' ou '\\') e o duplo
    this.mirrors = {};
    this.mirror0 = {};
    for (const r of this.rooms) {
      for (const c of r.of('/\\')) { this.mirrors[`${c.x},${c.y}`] = c.ch; this.mirror0[`${c.x},${c.y}`] = c.ch; }
    }
    this.dbl = null;
    // Gula: fumaça escondida, fumaça revelada, comida
    this.falseSet = new Set();
    this.mist = new Set();
    for (const r of this.rooms) {
      for (const c of r.of('o')) { this.falseSet.add(`${c.x},${c.y}`); this.mist.add(`${c.x},${c.y}`); }
      for (const c of r.of('~')) this.mist.add(`${c.x},${c.y}`);
    }
    this.false0 = new Set(this.falseSet);
    this.revealed = new Set();
    this.eaten = new Set();
    this.fallCd = 0;
    // Avareza: sacos em lajes e pratos, moedas recolhidas
    this.sacks = {};
    this.taken = new Set();
    this.takenBy = {};
    this.bridgeCd = 0;
    // Luxúria
    this.voiceCd = 0;
    // Preguiça
    this.wakeT = 0;
    this.rings = {};
  }

  // ---------- geometria ----------
  roomAt(tx, ty) {
    const i = Math.floor((tx - 1) / 12);
    const r = this.rooms[i];
    if (!r) return null;
    const lx = tx - r.x0, ly = ty - r.y0;
    return lx >= 0 && lx < ROOM_W && ly >= 0 && ly < ROOM_H ? r : null;
  }
  tileOf(b) { return [Math.floor(b.x / TILE_PX), Math.floor(b.y / TILE_PX)]; }
  center(x, y) { return [(x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX]; }
  near(p, x, y, r = 60) { const [cx, cy] = this.center(x, y); return Math.hypot(p.x - cx, p.y - cy) < r; }
  entryOf(r) { return [r.x0, r.y0 + DOOR_LY]; }
  sendBack(world, r, text, color = '#e8c890') {
    const p = world.player;
    const [ex, ey] = this.entryOf(r);
    p.x = (ex + 0.5) * TILE_PX; p.y = (ey + 0.5) * TILE_PX;
    p.kbX = 0; p.kbY = 0;
    this.prevTile = [ex, ey];
    world.fx.text(p.x, p.y - 60, text, color);
  }

  // ---------- ciclo ----------
  enter(world) {
    this.prevTile = null;
    this.prevPos = null;
    this.dbl = null;
    this.noise = 0;
    this.wakeT = 0;
    if (this.kind === 'ira') {
      for (const e of world.enemies) {
        if (this.seen.has(e)) continue;
        this.seen.add(e);
        e.dormant = true;
      }
    }
  }

  update(dt, world) {
    const p = world.player;
    const [tx, ty] = this.tileOf(p);
    const r = this.roomAt(tx, ty);
    this.moved = !!this.prevPos && (Math.hypot(p.x - this.prevPos[0], p.y - this.prevPos[1]) > 0.5 || p.state !== 'normal');
    this.prevPos = [p.x, p.y];
    this.fallCd = Math.max(0, this.fallCd - dt);
    this.bridgeCd = Math.max(0, this.bridgeCd - dt);
    this.voiceCd = Math.max(0, this.voiceCd - dt);
    this.wakeT = Math.max(0, this.wakeT - dt);

    if (this.kind === 'ira') this.updateNoise(dt, world, r);
    if (this.kind === 'inveja') this.updateDouble(world, r, tx, ty);
    if (r && p.state === 'normal') {
      const k = `${tx},${ty}`;
      if (this.kind === 'gula') {
        if (this.falseSet.has(k) && this.fallCd <= 0) {
          this.fallCd = 0.8;
          p.hp = Math.max(1, p.hp - 8);
          sfx('hurt');
          world.fx.addShake(4);
          this.sendBack(world, r, 'O chão era fumaça! Jorge cai e volta à entrada da sala.', '#e08060');
        }
        for (const c of r.of('f')) {
          const fk = `${c.x},${c.y}`;
          if (fk !== k || this.eaten.has(fk)) continue;
          this.eaten.add(fk);
          p.hp = Math.min(p.hpMax, p.hp + 25);
          world.flags.jejumQuebrado = true;
          sfx('coin');
          world.fx.text(p.x, p.y - 60, 'Pão quente e uvas... e os glutões sentem o cheiro!', '#f0b060');
          world.spawnEnemy?.('imundo', c.x - 1, c.y - 1);
          world.spawnEnemy?.('imundo', c.x + 1, c.y + 1);
        }
      }
      if (this.kind === 'avareza') {
        if (this.map.get(tx, ty) === T.BRIDGE && p.gold >= BRIDGE_LIMIT && this.bridgeCd <= 0) {
          this.bridgeCd = 0.8;
          sfx('heavy');
          this.sendBack(world, r, `A ponte range sob ${p.gold} denários e te devolve à margem.`);
        }
        for (const c of r.of('g')) {
          const gk = `${c.x},${c.y}`;
          if (gk !== k || this.taken.has(gk)) continue;
          this.taken.add(gk);
          const amt = r.pile || 30;
          p.gold += amt;
          this.takenBy[r.index] = (this.takenBy[r.index] || 0) + amt;
          sfx('coin');
          world.fx.text(p.x, p.y - 60, `+${amt} denários`, '#f0d060');
        }
      }
      if (this.kind === 'luxuria' && r.of('v').some((c) => c.x === tx && c.y === ty)
        && p.invertT <= 0 && this.voiceCd <= 0) {
        p.invertT = 3;
        this.voiceCd = 4.5;
        sfx('cast');
        world.fx.text(p.x, p.y - 60, VOICES[(tx + ty) % VOICES.length], '#f0a8c8');
        world.fx.text(p.x, p.y - 80, 'Os passos se confundem!', '#f8c8d8');
      }
    }
    this.prevTile = [tx, ty];
  }

  // Ira: golpes, esquivas e alavancas fazem barulho
  updateNoise(dt, world, r) {
    const p = world.player;
    if (p.state !== this.prevState) {
      if (p.state === 'attack' || p.state === 'heavy') this.noise += 22;
      if (p.state === 'dodge') this.noise += 10;
    }
    this.prevState = p.state;
    this.noise = Math.max(0, this.noise - 9 * dt);
    if (this.noise >= NOISE_MAX && r) {
      this.noise = 30;
      let woke = 0;
      for (const e of world.enemies) {
        if (!e.alive || !e.dormant) continue;
        const er = this.roomAt(...this.tileOf(e));
        if (er === r) { e.dormant = false; woke++; }
      }
      if (!woke) {
        world.spawnEnemy?.('imundo', r.x0 + 2, r.y0 + 1);
        world.spawnEnemy?.('imundo', r.x0 + 8, r.y0 + 7);
      }
      world.puzzle?.resetRoom(world, r.index);
      world.fx.addShake(7);
      sfx('hurt');
      world.fx.text(p.x, p.y - 64, 'O estrondo acorda a guarnição! As pedras voltam ao lugar.', '#f07050');
    }
  }

  onLever(world) { if (this.kind === 'ira') this.noise += 22; }

  // Inveja: o duplo repete cada passo de Jorge, espelhado na horizontal
  updateDouble(world, r, tx, ty) {
    if (!r || !r.of('d').length) { this.dbl = null; return; }
    if (!this.dbl || this.dbl.room !== r.index) {
      const d = r.of('d')[0];
      this.dbl = { room: r.index, x: d.x, y: d.y, rx: d.x, ry: d.y };
      return;
    }
    const pt = this.prevTile;
    if (pt) {
      const dx = tx - pt[0], dy = ty - pt[1];
      if (Math.abs(dx) + Math.abs(dy) === 1) this.stepDouble(r, -dx, dy);
      else if (Math.abs(dx) === 1 && Math.abs(dy) === 1) {
        if (!this.stepDouble(r, -dx, dy)) { if (!this.stepDouble(r, -dx, 0)) this.stepDouble(r, 0, dy); }
      }
    }
    // o desenho desliza até a casa
    this.dbl.rx += (this.dbl.x - this.dbl.rx) * 0.35;
    this.dbl.ry += (this.dbl.y - this.dbl.ry) * 0.35;
  }

  stepDouble(r, dx, dy) {
    const nx = this.dbl.x + dx, ny = this.dbl.y + dy;
    if (!this.roomAt(nx, ny) || this.roomAt(nx, ny) !== r || this.map.isSolidTile(nx, ny)) return false;
    this.dbl.x = nx; this.dbl.y = ny;
    return true;
  }

  // Inveja: o feixe sai do farol e corre reto; espelhos desviam, sólidos param
  beam(i) {
    const r = this.rooms[i];
    const e = r.of('E')[0];
    if (!e) return { path: [], hit: false };
    let [dx, dy] = DIRV[r.beamDir || 'right'];
    let x = e.x, y = e.y;
    const path = [[x, y]];
    for (let n = 0; n < 60; n++) {
      x += dx; y += dy;
      if (this.roomAt(x, y) !== r) { path.push([x - dx * 0.5, y - dy * 0.5]); return { path, hit: false }; }
      path.push([x, y]);
      const m = this.mirrors[`${x},${y}`];
      if (m === '/') { [dx, dy] = [-dy, -dx]; continue; }
      if (m === '\\') { [dx, dy] = [dy, dx]; continue; }
      if (r.of('O').some((c) => c.x === x && c.y === y)) return { path, hit: true };
      if (this.map.isSolidTile(x, y)) return { path, hit: false };
    }
    return { path, hit: false };
  }
  beamHit(i) { return this.beam(i).hit; }

  // Avareza: os pratos pesam igual (e não vazios)
  pansBalanced(i) {
    const r = this.rooms[i];
    const a = r.of('A').reduce((s, c) => s + (this.sacks[`${c.x},${c.y}`] || 0), 0);
    const z = r.of('Z').reduce((s, c) => s + (this.sacks[`${c.x},${c.y}`] || 0), 0);
    return a > 0 && a === z;
  }

  // corpos extras para as lajes: o duplo, os sacos de moedas
  bodies() {
    const out = [];
    if (this.dbl) { const [x, y] = this.center(this.dbl.x, this.dbl.y); out.push({ x, y }); }
    for (const [k, nSacks] of Object.entries(this.sacks)) {
      if (!nSacks) continue;
      const [sx, sy] = k.split(',').map(Number);
      const [x, y] = this.center(sx, sy);
      out.push({ x, y, heavy: true });
    }
    return out;
  }

  blocksPiece(x, y) {
    if (this.dbl && this.dbl.x === x && this.dbl.y === y) return true;
    return !!this.sacks[`${x},${y}`];
  }

  // a pedra empurrada afunda na lava (Ira) ou na fumaça (Gula)
  sink(x, y, t) {
    if (this.kind === 'ira') return t === T.LAVA;
    if (this.kind === 'gula') return this.falseSet.has(`${x},${y}`);
    return false;
  }
  onSink(world, x, y) { this.falseSet.delete(`${x},${y}`); }

  // Preguiça: as pedras acordadas e o torpor dos possessos
  awake() { return this.wakeT > 0; }
  enemyDt(dt) {
    if (this.kind !== 'preguica') return dt;
    return this.moved || this.wakeT > 0 ? dt : 0;
  }

  // E: espelhos, cofres, sacos, sino
  interact(world) {
    const p = world.player;
    const [tx, ty] = this.tileOf(p);
    const r = this.roomAt(tx, ty);
    if (!r) return false;
    if (this.kind === 'inveja') {
      for (const c of r.of('/\\')) {
        if (!this.near(p, c.x, c.y)) continue;
        const k = `${c.x},${c.y}`;
        this.mirrors[k] = this.mirrors[k] === '/' ? '\\' : '/';
        sfx('hit');
        world.fx.text(p.x, p.y - 58, 'O espelho gira com um rangido de bronze.', '#d0e8c8');
        return true;
      }
    }
    if (this.kind === 'avareza') {
      for (const c of r.of('c')) {
        if (!this.near(p, c.x, c.y)) continue;
        if (p.gold <= 0) { world.fx.text(p.x, p.y - 58, 'A bolsa já está vazia.', '#c0b090'); return true; }
        world.flags.esmolaGaleria = (world.flags.esmolaGaleria || 0) + p.gold;
        world.fx.text(p.x, p.y - 58, `${p.gold} denários caem no cofre dos pobres.`, '#f0d060');
        p.gold = 0;
        sfx('coin');
        return true;
      }
      // a laje ou o prato mais perto: põe ou tira um saco
      const spots = r.of('PAZ').filter((c) => this.near(p, c.x, c.y, 64))
        .sort((a, b) => Math.hypot(p.x - (a.x + 0.5) * TILE_PX, p.y - (a.y + 0.5) * TILE_PX)
          - Math.hypot(p.x - (b.x + 0.5) * TILE_PX, p.y - (b.y + 0.5) * TILE_PX));
      const c = spots[0];
      if (c) {
        const k = `${c.x},${c.y}`;
        const cap = c.ch === 'P' ? 1 : 3;
        const have = this.sacks[k] || 0;
        if (have < cap && p.gold >= SACK) {
          this.sacks[k] = have + 1;
          p.gold -= SACK;
          sfx('heavy');
          world.fx.text(p.x, p.y - 58, `Um saco de ${SACK} denários pesa sobre a pedra.`, '#f0d060');
        } else if (have > 0) {
          this.sacks[k] = have - 1;
          p.gold += SACK;
          sfx('coin');
          world.fx.text(p.x, p.y - 58, `Jorge recolhe um saco (+${SACK}).`, '#f0d060');
        } else {
          world.fx.text(p.x, p.y - 58, `Falta peso: um saco pede ${SACK} denários.`, '#c0b090');
        }
        return true;
      }
    }
    if (this.kind === 'preguica') {
      for (const c of r.of('b')) {
        if (!this.near(p, c.x, c.y)) continue;
        const max = r.rings ?? Infinity;
        const used = this.rings[r.index] || 0;
        if (used >= max) {
          world.fx.text(p.x, p.y - 58, 'O sino rachou de tanto tocar. Reza na cruz para recomeçar a sala.', '#a8c0a0');
          return true;
        }
        this.rings[r.index] = used + 1;
        this.wakeT = WAKE_TIME;
        sfx('pray');
        world.fx.addShake(3);
        world.fx.text(p.x, p.y - 58, 'DONG. As pedras abrem os olhos... e os possessos também.', '#d8e8c0');
        return true;
      }
    }
    return false;
  }

  // R: o Espelho de Luzia mostra o que é fumaça na névoa da Gula
  instrument(world) {
    if (this.kind !== 'gula' || !hasInstrument(world.flags, 'espelho')) return false;
    const p = world.player;
    const [tx, ty] = this.tileOf(p);
    let found = 0;
    for (const k of this.falseSet) {
      const [x, y] = k.split(',').map(Number);
      if (Math.hypot(x - tx, y - ty) <= 2.6 && !this.revealed.has(k)) { this.revealed.add(k); found++; }
    }
    if (!found && !this.mist.has(`${tx},${ty}`)) return false;
    sfx('cast');
    world.fx.whiteFlash = Math.max(world.fx.whiteFlash, 0.12);
    world.fx.text(p.x, p.y - 58, found ? 'O Espelho mostra a fumaça pelo que ela é.' : 'Aqui o chão é firme.', '#f8f4d8');
    return true;
  }

  // a cruz recomeça a sala: o duplo, os espelhos, o jejum, os sacos, o sino
  onReset(world, room) {
    const p = world.player;
    for (const r of this.rooms) {
      if (room !== null && r.index !== room) continue;
      for (const c of r.of('/\\')) this.mirrors[`${c.x},${c.y}`] = this.mirror0[`${c.x},${c.y}`];
      if (this.dbl?.room === r.index) { const d = r.of('d')[0]; Object.assign(this.dbl, { x: d.x, y: d.y }); }
      for (const c of r.of('o')) this.falseSet.add(`${c.x},${c.y}`);
      for (const c of r.of('f')) this.eaten.delete(`${c.x},${c.y}`);
      for (const c of r.of('PAZ')) {
        const k = `${c.x},${c.y}`;
        if (this.sacks[k]) { p.gold += this.sacks[k] * SACK; delete this.sacks[k]; }
      }
      if (this.takenBy[r.index]) {
        p.gold = Math.max(0, p.gold - this.takenBy[r.index]);
        delete this.takenBy[r.index];
        for (const c of r.of('g')) this.taken.delete(`${c.x},${c.y}`);
      }
      this.rings[r.index] = 0;
    }
    if (this.kind === 'gula') world.flags.jejumQuebrado = false;
    this.wakeT = 0;
  }

  // ---------- desenho ----------
  render(ctx, cam, world, elapsed) {
    const sx = (x) => x * TILE_PX - cam.x, sy = (y) => y * TILE_PX - cam.y;
    const view = (x, y) => sx(x) > -TILE_PX && sx(x) < 1000 && sy(y) > -TILE_PX && sy(y) < 600;
    const fasting = !world.flags.jejumQuebrado;

    if (this.kind === 'gula') {
      for (const k of this.mist) {
        const [x, y] = k.split(',').map(Number);
        if (!view(x, y)) continue;
        const wob = 0.5 + 0.5 * Math.sin(elapsed * 1.7 + x * 1.3 + y * 0.7);
        ctx.fillStyle = `rgba(232, 220, 200, ${0.28 + 0.08 * wob})`;
        ctx.fillRect(sx(x), sy(y), TILE_PX, TILE_PX);
        if (!this.falseSet.has(k) && fasting) {
          ctx.fillStyle = `rgba(248, 216, 96, ${0.16 + 0.12 * wob})`;
          ctx.fillRect(sx(x) + 6, sy(y) + 6, TILE_PX - 12, TILE_PX - 12);
        }
        if (this.falseSet.has(k) && this.revealed.has(k)) {
          ctx.strokeStyle = 'rgba(200, 60, 40, 0.8)';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx(x) + 5, sy(y) + 5, TILE_PX - 10, TILE_PX - 10);
        }
      }
      for (const r of this.rooms) {
        for (const c of r.of('f')) {
          if (this.eaten.has(`${c.x},${c.y}`) || !view(c.x, c.y)) continue;
          const x = sx(c.x) + TILE_PX / 2, y = sy(c.y) + TILE_PX / 2;
          ctx.fillStyle = '#c8883c';
          ctx.beginPath(); ctx.ellipse(x - 5, y + 4, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#7a3a8a';
          for (const [ox, oy] of [[6, -2], [10, 2], [8, 6], [12, 6]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 3, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }

    if (this.kind === 'ira') {
      for (const e of world.enemies) {
        if (!e.alive || !e.dormant) continue;
        const bob = Math.sin(elapsed * 2 + e.x) * 3;
        ctx.font = 'italic bold 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#c8c0e0';
        ctx.fillText('z z', e.x - cam.x + 10, e.y - cam.y - 48 + bob);
      }
    }

    if (this.kind === 'inveja') {
      for (const r of this.rooms) {
        if (!view(r.x0 + 5, r.y0 + 4) && !view(r.x0, r.y0) && !view(r.x0 + 10, r.y0 + 8)) continue;
        for (const c of r.of('E')) this.drawLamp(ctx, sx(c.x), sy(c.y), '#f8e8a0');
        for (const c of r.of('O')) this.drawEye(ctx, sx(c.x), sy(c.y), this.beamHit(r.index));
        for (const c of r.of('/\\')) {
          const m = this.mirrors[`${c.x},${c.y}`];
          const x = sx(c.x), y = sy(c.y);
          ctx.fillStyle = '#3a4a3a';
          ctx.fillRect(x + 18, y + 34, 12, 10);
          ctx.strokeStyle = '#d8f0e0';
          ctx.lineWidth = 5;
          ctx.beginPath();
          if (m === '/') { ctx.moveTo(x + 8, y + 40); ctx.lineTo(x + 40, y + 8); }
          else { ctx.moveTo(x + 8, y + 8); ctx.lineTo(x + 40, y + 40); }
          ctx.stroke();
          if (this.near(world.player, c.x, c.y)) this.label(ctx, 'E — Girar o espelho', x + 24, y - 6);
        }
        const b = this.beam(r.index);
        if (b.path.length > 1) {
          ctx.strokeStyle = `rgba(255, 240, 160, ${0.55 + 0.2 * Math.sin(elapsed * 9)})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          b.path.forEach(([x, y], k) => {
            const px = sx(x) + TILE_PX / 2, py = sy(y) + TILE_PX / 2;
            if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          });
          ctx.stroke();
        }
      }
      if (this.dbl) {
        const img = npcSprite('jorge:150:-45');
        const facing = { left: 'right', right: 'left' }[world.player.facing] || world.player.facing;
        const frame = (img[facing] || img.down)[0];
        const x = (this.dbl.rx + 0.5) * TILE_PX - cam.x, y = (this.dbl.ry + 0.5) * TILE_PX - cam.y;
        ctx.globalAlpha = 0.8;
        ctx.drawImage(frame, Math.round(x - 24), Math.round(y - 40), 48, 48);
        ctx.globalAlpha = 1;
      }
    }

    if (this.kind === 'avareza') {
      for (const r of this.rooms) {
        for (const c of r.of('c')) {
          if (!view(c.x, c.y)) continue;
          const x = sx(c.x), y = sy(c.y);
          ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 8, y + 16, 32, 26);
          ctx.fillStyle = '#8a6a2a'; ctx.fillRect(x + 8, y + 12, 32, 8);
          ctx.fillStyle = '#f0d060'; ctx.fillRect(x + 20, y + 13, 8, 3);
          if (this.near(world.player, c.x, c.y)) this.label(ctx, 'E — Dar esmola', x + 24, y - 4);
        }
        for (const c of r.of('g')) {
          if (this.taken.has(`${c.x},${c.y}`) || !view(c.x, c.y)) continue;
          const x = sx(c.x) + 24, y = sy(c.y) + 30;
          for (let k = 0; k < 5; k++) {
            ctx.fillStyle = k % 2 ? '#d8b040' : '#f0d060';
            ctx.beginPath(); ctx.ellipse(x - 8 + k * 4, y - k * 2, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
        for (const c of r.of('AZ')) {
          if (!view(c.x, c.y)) continue;
          const x = sx(c.x), y = sy(c.y);
          ctx.strokeStyle = '#b89040'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x + 8, y + 30); ctx.lineTo(x + 24, y - 8); ctx.lineTo(x + 40, y + 30); ctx.stroke();
          ctx.fillStyle = '#8a6a30'; ctx.beginPath(); ctx.ellipse(x + 24, y + 32, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
        }
        for (const c of r.of('PAZ')) {
          const nS = this.sacks[`${c.x},${c.y}`] || 0;
          if (!view(c.x, c.y)) continue;
          for (let k = 0; k < nS; k++) this.drawSack(ctx, sx(c.x) + 14 + k * 10, sy(c.y) + 26 - k * 4);
          if (this.near(world.player, c.x, c.y, 64) && c.ch !== 'P') this.label(ctx, `E — Prato (${nS})`, sx(c.x) + 24, sy(c.y) - 12);
          else if (this.near(world.player, c.x, c.y, 64)) this.label(ctx, nS ? 'E — Tirar o saco' : `E — Pôr ${SACK} denários`, sx(c.x) + 24, sy(c.y) - 12);
        }
      }
    }

    if (this.kind === 'luxuria') {
      const lamb = buildCordeiro();
      for (const r of this.rooms) {
        for (const c of r.of('v')) {
          if (!view(c.x, c.y)) continue;
          const a = 0.15 + 0.1 * Math.sin(elapsed * 3 + c.x);
          ctx.fillStyle = `rgba(240, 140, 190, ${a})`;
          ctx.fillRect(sx(c.x), sy(c.y), TILE_PX, TILE_PX);
          ctx.strokeStyle = `rgba(250, 190, 220, ${a * 2})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx(c.x) + 24, sy(c.y) + 24, 8 + 6 * ((elapsed * 0.8 + c.y) % 1), 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      for (const pc of world.puzzle?.pieces || []) {
        if (pc.kind !== T.LAMB || pc.gone || !view(pc.x, pc.y)) continue;
        const frame = lamb[Math.floor(elapsed * 2) % lamb.length];
        ctx.drawImage(frame, sx(pc.x), sy(pc.y) - 4, TILE_PX, TILE_PX);
      }
    }

    if (this.kind === 'preguica') {
      for (const r of this.rooms) {
        for (const c of r.of('b')) {
          if (!view(c.x, c.y)) continue;
          const x = sx(c.x), y = sy(c.y);
          const used = this.rings[r.index] || 0;
          const max = r.rings ?? Infinity;
          ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x + 6, y + 2, 36, 5);
          ctx.fillStyle = used >= max ? '#6a6050' : '#b88a3a';
          ctx.beginPath(); ctx.moveTo(x + 12, y + 34); ctx.quadraticCurveTo(x + 24, y + 2, x + 36, y + 34); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#2a2018'; ctx.fillRect(x + 22, y + 34, 4, 6);
          if (this.near(world.player, c.x, c.y)) {
            const left = max === Infinity ? '' : ` (${Math.max(0, max - used)})`;
            this.label(ctx, `E — Tocar o sino${left}`, x + 24, y - 6);
          }
        }
      }
      for (const pc of world.puzzle?.pieces || []) {
        if (pc.kind !== T.SLEEP || pc.gone || !view(pc.x, pc.y)) continue;
        const x = sx(pc.x) + 24, y = sy(pc.y);
        if (this.wakeT > 0) {
          ctx.fillStyle = `rgba(220, 240, 180, ${0.25 + 0.15 * Math.sin(elapsed * 10)})`;
          ctx.fillRect(sx(pc.x), sy(pc.y), TILE_PX, TILE_PX);
        } else {
          ctx.font = 'italic 12px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#b8c8a8';
          ctx.fillText('z', x + 10, y - 2 + Math.sin(elapsed * 2 + pc.x) * 3);
        }
      }
    }
  }

  drawLamp(ctx, x, y, color) {
    ctx.fillStyle = '#4a4438'; ctx.fillRect(x + 12, y + 20, 24, 24);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + 24, y + 18, 10, 0, Math.PI * 2); ctx.fill();
  }

  drawEye(ctx, x, y, lit) {
    ctx.fillStyle = '#3a3a34'; ctx.fillRect(x + 6, y + 6, 36, 36);
    ctx.fillStyle = lit ? '#f8e070' : '#8a8478';
    ctx.beginPath(); ctx.ellipse(x + 24, y + 24, 14, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit ? '#fff8d0' : '#2a2824';
    ctx.beginPath(); ctx.arc(x + 24, y + 24, 4, 0, Math.PI * 2); ctx.fill();
  }

  drawSack(ctx, x, y) {
    ctx.fillStyle = '#8a6a3a';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 8, 8, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4020'; ctx.fillRect(x + 3, y - 2, 6, 4);
    ctx.fillStyle = '#f0d060'; ctx.font = 'bold 8px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(SACK), x + 6, y + 11);
  }

  label(ctx, txt, x, y) {
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = '#e8cf9a';
    ctx.fillText(txt, x, y);
  }

  // a faixa da regra, no alto da tela
  renderHud(ctx, world) {
    const p = world.player;
    let txt = null, bar = null;
    if (this.kind === 'ira') { txt = 'Barulho'; bar = this.noise / NOISE_MAX; }
    if (this.kind === 'gula') txt = world.flags.jejumQuebrado ? 'Jejum quebrado: reza na cruz para recomeçar' : 'Jejum guardado: o chão firme brilha';
    if (this.kind === 'avareza') txt = `Bolsa: ${p.gold} denários · a ponte aguenta menos de ${BRIDGE_LIMIT}`;
    if (this.kind === 'luxuria' && p.invertT > 0) txt = 'As vozes confundem os passos!';
    if (this.kind === 'preguica') txt = this.wakeT > 0 ? `O sino ecoa: ${Math.ceil(this.wakeT)} s` : 'Torpor: nada se move se tu não te moves';
    if (this.kind === 'inveja' && this.dbl) txt = 'O reflexo anda ao contrário';
    if (!txt) return;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    const x = 480, y = 26;
    ctx.fillStyle = 'rgba(10, 6, 4, 0.6)';
    ctx.fillRect(x - 190, y - 16, 380, bar !== null ? 30 : 22);
    ctx.fillStyle = '#e8d8b0';
    ctx.fillText(txt, x, y);
    if (bar !== null) {
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(x - 150, y + 5, 300, 6);
      ctx.fillStyle = bar > 0.7 ? '#e05030' : '#d0a040';
      ctx.fillRect(x - 150, y + 5, 300 * Math.min(1, bar), 6);
    }
  }
}

// ---------------------------------------------------------------------------
// as seis galerias
// ---------------------------------------------------------------------------

const oboloDaViuva = { slot: 'medalha', rarity: 2, name: 'Óbolo da Viúva', value: 95 };

// os pobres de Lourenço, à saída da Galeria da Avareza: a escolha das moedas
function pobresTalk(f) {
  const dado = f.esmolaGaleria || 0;
  if (f.esmolaDecidida) {
    return [f.esmolaPobres
      ? '"Lourenço dizia que nós somos o tesouro da Igreja. Hoje fomos o teu." Uma velha te abençoa com a mão torta.'
      : '"Vai em paz, soldado. Ninguém te deve nada, e tu não deves a ninguém."'];
  }
  if (dado <= 0) {
    return [
      'Uma fila de mendigos espera junto à porta, de mãos estendidas para o cofre vazio.',
      '"Os cofres desta galeria eram nossos, soldado. Ninguém pôs nada neles hoje."',
    ];
  }
  return [
    'Os mendigos contam as moedas que tiraste da bolsa para atravessar as pontes.',
    { who: 'Uma velha', t: `"São ${dado} denários. Lourenço guardava o que o prefeito queria para os pobres. São teus, se quiseres de volta."` },
    {
      ask: 'O que fazes com as moedas dos cofres?',
      opts: [
        { l: '"Ficai com elas. Eram vossas antes de serem minhas."', then: [
          { set: { esmolaDecidida: true, esmolaPobres: dado, esmolaGaleria: 0 } },
          ...(dado >= BRIDGE_LIMIT ? [{ item: oboloDaViuva }] : []),
          '"Uma viúva deu duas moedas e deu mais que todos", diz a velha, e põe na tua mão uma moedinha gasta.',
          '✝ O Óbolo da Viúva lembra quem dá do pouco que tem.',
        ] },
        { l: '"Preciso delas para a estrada."', then: [
          { set: { esmolaDecidida: true, esmolaPobres: 0, esmolaGaleria: 0 } },
          { gold: dado },
          '"Então que te sirvam bem", diz a velha, sem rancor, e devolve tudo até a última moeda.',
        ] },
      ],
    },
  ];
}

export const GALLERY_MAPS = {
  // ---------- Ira: o barulho ----------
  galeria_ira: makeGaleria({
    id: 'galeria_ira', rule: 'ira', name: 'Galeria da Ira', fossa: 'fossa_ira',
    floor: T.HELLFLOOR, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'catacumbas', tx: 27, ty: 24 },
    doneMsg: 'A última porta cede em silêncio. Abaixo, o rio de fogo de Amon.',
    peaceText: 'A guarnição dorme... por ora',
    rooms: [
      { sign: 'Aqui dorme a guarnição de Amon. Quem empurra em silêncio passa; quem fere acorda a todos.', map: [
        '...........',
        '..z.....z..',
        '...s.......',
        '...........',
        '...B...p...',
        '...........',
        '...........',
        '..z.....+..',
        '...........',
      ] },
      { sign: 'Duas lajes, duas pedras. A pressa da espada não move pedra nenhuma.', map: [
        '...#.......',
        '...#...p...',
        '...#.......',
        '.....B.....',
        '...........',
        '..B......z.',
        '...#.......',
        '...#..p....',
        's..#.....+.',
      ], alcove: { gate: 'crack', loot: [
        { kind: 'gold', amount: 70 },
        { kind: 'equip', slot: 'arma', rarity: 1, name: 'Gládio da Guarnição', value: 6 },
      ] } },
      { sign: 'Quatro braços e um só corpo: quem move um move os vizinhos. Os de fora desçam, os de dentro fiquem de pé. Cada rangido acorda alguém.',
        links: { 1: [2], 2: [1, 3], 3: [2, 4], 4: [3] },
        goal: { 1: true, 2: false, 3: false, 4: true },
        map: [
          '...........',
          '...........',
          '..1.2.3.4..',
          '...........',
          '...........',
          '....s......',
          '...........',
          '..z.....z..',
          '........+..',
        ] },
      { sign: 'O fogo engole a pedra e devolve chão. Duas pedras, dois passos de fogo.', map: [
        '.....LL....',
        '.....LL..z.',
        '.....LL....',
        '.....LL....',
        '...B.LL.p..',
        '.....LL....',
        '..B..LL....',
        '.....LL....',
        '+....LL..s.',
      ] },
      { sign: 'A laje funda só sente o peso da pedra. Os que dormem ao redor não gostam de golpes.', map: [
        '...........',
        '...........',
        '..###.###..',
        '..#z...z#..',
        '....B......',
        '..#z...z#..',
        '..###P###..',
        '...........',
        's.......+..',
      ] },
      { sign: 'A última laje pede pedra, e o fogo pede outra antes dela.', map: [
        '......L....',
        '......L....',
        '..B...L....',
        '......L..z.',
        '...B..L..P.',
        '......L....',
        '......L....',
        '......L....',
        '+.....L..s.',
      ], alcove: { gate: 'lava', loot: [
        { kind: 'equip', slot: 'medalha', rarity: 2, name: 'Estaca de Sebastião', value: 90 },
      ] } },
    ],
  }),

  // ---------- Inveja: o reflexo ----------
  galeria_inveja: makeGaleria({
    id: 'galeria_inveja', rule: 'inveja', name: 'Galeria da Inveja', fossa: 'fossa_inveja',
    floor: T.ENVYFLOOR, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'porto_luzia', tx: 26, ty: 22 },
    doneMsg: 'O reflexo some no vidro. Abaixo, o charco de Leviatã.',
    peaceText: 'Só o teu reflexo te espia',
    rooms: [
      { sign: 'O teu reflexo te segue, mas ao contrário: tu à direita, ele à esquerda. Duas lajes pedem dois pés.', map: [
        '...........',
        '...........',
        '...........',
        '...........',
        '..p...p.d..',
        '...........',
        '...........',
        '........+..',
        's..........',
      ] },
      { sign: 'Onde a parede o segura, ele fica e tu segues. Assim se desfaz a imitação. Sai e volta, e ele recomeça.', map: [
        '...........',
        '.p.........',
        '...........',
        '..#.....#..',
        '........d..',
        '...........',
        '........#..',
        '........p..',
        's.........+',
      ], alcove: { gate: 'mirage', inst: 'espelho', label: 'Espelho',
        msg: 'O Espelho devolve a luz ao vidro negro, e o vidro se abre como água.',
        hint: 'Um vidro negro, sem reflexo nenhum. Só um espelho santo o faria ver.',
        loot: [
          { kind: 'gold', amount: 90 },
          { kind: 'equip', slot: 'escudo', rarity: 1, name: 'Broquel Espelhado', value: 4 },
        ] } },
      { sign: 'A luz do farol corre reta até achar um espelho. Gira os espelhos (E) e leva-a ao olho de pedra.', beamDir: 'right', map: [
        '...........',
        'E..../.....',
        '...........',
        '...........',
        '...........',
        '...........',
        '.O...\\.....',
        '...........',
        's........+.',
      ] },
      { sign: 'Ele não atravessa o muro que tu contornas.', map: [
        '....#......',
        '....#.p....',
        '....#......',
        '...........',
        '....#...d..',
        '....#......',
        '..p.#......',
        '....#......',
        's.........+',
      ] },
      { sign: 'Uma pedra engole a luz. Tira-a do caminho, e depois os espelhos.', beamDir: 'right', map: [
        '...........',
        '...........',
        '...\\..../..',
        '...........',
        '...........',
        '...O.......',
        '...........',
        'E...B...\\..',
        's........+.',
      ], alcove: { gate: 'rune', loot: [
        { kind: 'equip', slot: 'medalha', rarity: 2, name: 'Olho de Luzia', value: 100 },
      ] } },
      { sign: 'Luz e reflexo juntos: o olho aceso e as duas lajes pisadas ao mesmo tempo. Sai e volta, e o reflexo recomeça.', beamDir: 'left', map: [
        '.\\........E',
        '..p........',
        '..........s',
        '....#.#....',
        '........d..',
        '....#.#....',
        '...........',
        '........p..',
        '.O.......+.',
      ] },
    ],
  }),

  // ---------- Gula: a miragem ----------
  galeria_gula: makeGaleria({
    id: 'galeria_gula', rule: 'gula', name: 'Galeria da Gula', fossa: 'fossa_gula',
    floor: T.FEASTFLOOR, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'ermo_antao', tx: 33, ty: 17 },
    doneMsg: 'A névoa se desfaz. Abaixo, o banquete de Belzebu.',
    peaceText: 'O cheiro do banquete ainda paira',
    rooms: [
      { sign: 'A névoa da gula esconde chão de fumaça. Quem jejua vê as pedras firmes brilharem.', map: [
        '...ooooo...',
        '...ooooo...',
        '.f.o~~~o...',
        '...o~o~o...',
        '...~~o~o.p.',
        '...ooo~~...',
        '...ooooo...',
        '...ooooo...',
        's..ooooo.+.',
      ] },
      { sign: 'Comer cura o corpo e cega o caminho. Se comeste, reza na cruz: o jejum recomeça.', map: [
        '..ooooooo..',
        '.fo~~~ooo..',
        '..o~o~ooo..',
        '..o~o~~~o..',
        '..~~ooo~op.',
        '..ooooo~o..',
        '..ooo~~~o..',
        '..ooo~~~~..',
        's.ooooooo+.',
      ] },
      { sign: 'Onde não há chão, uma pedra que cai vira chão.', map: [
        '....o..o...',
        '....o..o...',
        '....o..o...',
        '....o..o...',
        '..B.o..o.p.',
        '....o..o...',
        '....oB.o...',
        '....o..o...',
        's...o..o.+.',
      ], alcove: { gate: 'crack', loot: [{ kind: 'gold', amount: 100 }] } },
      { sign: 'A mesa farta chama os glutões. Há outro caminho, para quem não come.', map: [
        '###########',
        '###########',
        '###########',
        's#########.',
        '..f.f.f..p.',
        '.#########.',
        '.~~~oooooo.',
        '.oo~~~~ooo.',
        '+ooooo~~~~.',
      ] },
      { sign: 'A pedra que afunda não chega à laje. Manda outra atrás.', map: [
        '...oooooo..',
        '...o~ooo~..',
        '...oo~o~o..',
        '...o~o~o...',
        '..B~~o~~.P.',
        '...oo~oo~..',
        '..Boooooo..',
        '...o~~o~o..',
        '+..oooooo.s',
      ] },
      { sign: 'O labirinto do banquete. Jejua, ou ergue o Espelho para ver o que é fumaça.', map: [
        '.oo~~~~ooo.',
        '.oo~oo~ooo.',
        '.~~~oo~~~o.',
        '.~ooofoo~o.',
        '.~oooooo~o.',
        '.ooo~~~~~o.',
        '.ooo~ooooo.',
        '.ofo~~~~~~p',
        'sooooooooo+',
      ], alcove: { gate: 'mirage', inst: 'cajado', label: 'Cajado',
        msg: 'O Cajado bate na parede de pão endurecido, e ela se esfarela.',
        hint: 'Uma parede de pão velho, dura como pedra. Talvez o bastão de um eremita a prove.',
        loot: [{ kind: 'equip', slot: 'armadura', rarity: 2, name: 'Túnica do Jejum', value: 50 }] } },
    ],
  }),

  // ---------- Avareza: o peso ----------
  galeria_avareza: makeGaleria({
    id: 'galeria_avareza', rule: 'avareza', name: 'Galeria da Avareza', fossa: 'fossa_avareza',
    floor: T.TREASURE, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'tesouro', tx: 28, ty: 16 },
    doneMsg: 'Os pratos se aquietam. Abaixo, o cofre de Mamon.',
    peaceText: 'As moedas tilintam no escuro',
    special: { id: 'pobres', name: 'Os pobres de Lourenço', sprite: 'teodoro:30:-28', talk: pobresTalk },
    rooms: [
      { sign: 'A ponte dos pobres não aguenta bolsa de 50 denários. O cofre de esmola recebe o que pesa.', map: [
        '.....X.....',
        '.....X.....',
        '..c..X.....',
        '.....X.....',
        '.....=..p..',
        '.....X.....',
        '.....X.....',
        '.....X.....',
        's....X..+..',
      ] },
      { sign: 'A laje funda pede peso. Um saco de 25 denários pesa como pedra (E junto à laje).', pile: 30, map: [
        '...........',
        '...g.......',
        '...........',
        '...........',
        '.......P...',
        '...........',
        '...........',
        's.......+..',
        '...........',
      ] },
      { sign: 'Atravessa leve; do outro lado há moedas para o peso.', pile: 30, map: [
        '....X......',
        '....X..g...',
        '.c..X......',
        '....X......',
        '....=...P..',
        '....X......',
        '....X......',
        '....X......',
        's...X...+..',
      ], alcove: { gate: 'mirage', inst: 'balanca', label: 'Balança',
        msg: 'A Balança equilibra os contrapesos, e a parede de ferro sobe.',
        hint: 'Uma parede de ferro sobre contrapesos travados. Falta-te a Balança do diácono.',
        loot: [{ kind: 'equip', slot: 'arma', rarity: 2, name: 'Grelha de Lourenço', value: 9 }] } },
      { sign: 'Os dois pratos da balança devem pesar igual. E junto ao prato põe ou tira um saco.', pile: 30, map: [
        '........X..',
        '.g......X..',
        '........X..',
        '..A..Z..X..',
        '........=..',
        '.g......X..',
        '........X..',
        'c.......X..',
        's.....+.X..',
      ], alcove: { gate: 'rune', loot: [{ kind: 'gold', amount: 150 }] } },
      { sign: 'Para a ponte, menos de 50; para a laje, ao menos 25. O cofre ajuda quem conta.', pile: 30, map: [
        '.....X.....',
        '.g...X.....',
        '.....X.....',
        '..c..X.....',
        '.....=..P..',
        '.....X.....',
        '.g...X.....',
        '.....X.....',
        's....X..+..',
      ] },
      { sign: 'O último prato, a última ponte. Os pobres de Lourenço esperam à saída.', pile: 30, map: [
        '...X.......',
        '.g.X...g...',
        '...X.......',
        '...X.A...Z.',
        '...=.......',
        '...X.......',
        'c..X...c..+',
        '...X.......',
        's..X....q..',
      ] },
    ],
  }),

  // ---------- Luxúria: a sedução ----------
  galeria_luxuria: makeGaleria({
    id: 'galeria_luxuria', rule: 'luxuria', name: 'Galeria da Luxúria', fossa: 'fossa_luxuria',
    floor: T.ROSEFLOOR, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'jardim_ines', tx: 33, ty: 15 },
    doneMsg: 'As vozes se calam. Abaixo, o jardim de Asmodeu.',
    peaceText: 'Só o perfume, e nenhuma voz',
    rooms: [
      { sign: 'O Cordeiro só anda por chão limpo e escorrega até topar em algo. As pétalas o detêm.', map: [
        '...........',
        '...v...v...',
        '...........',
        '...........',
        '...C....Px.',
        '...........',
        '...v...v...',
        '...........',
        's........+.',
      ] },
      { sign: 'Empurra o Cordeiro duas vezes; as pétalas dizem onde ele para.', map: [
        '...........',
        '...........',
        '..C........',
        '.....v.....',
        '.....v.....',
        '.....v.....',
        '.......Px..',
        '..x........',
        's........+.',
      ], alcove: { gate: 'mirage', inst: 'grinalda', label: 'Grinalda',
        msg: 'As sebes se afastam diante da Grinalda: há um canteiro escondido.',
        hint: 'Sebes vivas, fechadas como punhos. Só se abrem a algo puro.',
        loot: [{ kind: 'equip', slot: 'medalha', rarity: 2, name: 'Rosa de Inês', value: 105 }] } },
      { sign: 'As vozes do jardim confundem os passos: por um instante, a direita vira esquerda.', map: [
        '....v.v....',
        '...........',
        '..C...x....',
        '...........',
        'vv.........',
        '...........',
        '...........',
        '.....P.....',
        's....#...+.',
      ] },
      { sign: 'O Cordeiro na laje funda, e tu na outra.', map: [
        '...........',
        '...........',
        '..C.....Px.',
        '...........',
        '...........',
        '...vvv.....',
        '..p........',
        '...........',
        's........+.',
      ] },
      { sign: 'Sem pétala que o detenha, uma pedra serve de muro.', map: [
        '...........',
        '..C........',
        '...........',
        '...v.v.....',
        '...........',
        '...........',
        '..P........',
        '....B......',
        's........+.',
      ], alcove: { gate: 'crack', loot: [{ kind: 'gold', amount: 120 }] } },
      { sign: 'Três empurrões, três paradas. Pensa antes de empurrar.', map: [
        '...........',
        '.C.....x...',
        '...........',
        '..v....v...',
        '...........',
        '..v....v...',
        '...........',
        '........Px.',
        's.....x..+.',
      ] },
    ],
  }),

  // ---------- Preguiça: o torpor ----------
  galeria_preguica: makeGaleria({
    id: 'galeria_preguica', rule: 'preguica', name: 'Galeria da Preguiça', fossa: 'fossa_preguica',
    floor: T.SLOTHFLOOR, wall: T.HELLWALL, dark: 'torch',
    entry: { to: 'nursia', tx: 13, ty: 9 },
    doneMsg: 'O eco do sino se apaga. Abaixo, a cela de Belfegor.',
    peaceText: 'Tudo dorme, e tu não',
    rooms: [
      { sign: 'As pedras dormem como os monges. Toca o sino (E), e por um instante elas acordam.', map: [
        '...........',
        '...b.......',
        '...........',
        '...........',
        '...S...P...',
        '...........',
        '...........',
        '...........',
        's........+.',
      ] },
      { sign: 'O sino tem dois toques nesta sala. Duas pedras, duas lajes.', rings: 2, map: [
        '...........',
        '.b.........',
        '...S...P...',
        '...........',
        '...........',
        '...........',
        '...S...P...',
        '...........',
        's........+.',
      ] },
      { sign: 'No torpor, os possessos só se mexem quando tu te mexes. Mede cada passo.', map: [
        '...........',
        '.m.......m.',
        '..#######..',
        '...........',
        '...........',
        '..#######..',
        '.m.......m.',
        '...........',
        's......p.+.',
      ], alcove: { gate: 'mirage', inst: 'sino', label: 'Sino',
        msg: 'O Sino de Bento canta, e a grade enferrujada desperta e sobe.',
        hint: 'Uma grade emperrada de musgo e sono. Nada a move... a não ser um chamado.',
        loot: [{ kind: 'equip', slot: 'escudo', rarity: 2, name: 'Escudo de Núrsia', value: 6 }] } },
      { sign: 'Uma pedra acordada, outra dormindo, e um só toque de sino.', rings: 1, map: [
        '...........',
        '...........',
        '...B..P....',
        '...........',
        '...........',
        '.........b.',
        '...S...P...',
        '...........',
        's........+.',
      ] },
      { sign: 'Dois toques. Cada toque acorda a pedra e também os que dormem de ódio.', rings: 2, map: [
        '...........',
        '...........',
        '..S..P.....',
        '...........',
        '....b......',
        '...........',
        '..P.....S..',
        '.m.......m.',
        's........+.',
      ] },
      { sign: 'A última cela: duas lajes fundas e uma rasa para os teus pés.', map: [
        '...........',
        '..b........',
        '...........',
        '...S....P..',
        '...........',
        '...B....P..',
        '...........',
        '.....p.....',
        's.m......+.',
      ], alcove: { gate: 'rune', loot: [
        { kind: 'equip', slot: 'medalha', rarity: 2, name: 'Regra de Bento', value: 110 },
      ] } },
    ],
  }),
};
