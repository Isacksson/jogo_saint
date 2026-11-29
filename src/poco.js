// F9: o pós-jogo. O Poço dos Sussurros e a Lua.
//
// Depois da Paixão, uma moça sentada na borda do poço da praça de Silena
// oferece a descida. O poço tem 77 andares gerados por semente, no estilo da
// Ancient Cave de Lufia II: Jorge desce no nível 1, sem o equipamento da
// jornada; os tesouros azuis voltam com ele, os vermelhos ficam lá embaixo.
// A cada 7 andares um Príncipe do pecado em versão reduzida guarda a escada.
// No fundo, a passagem para a Lua, onde o dragão fugido da devoção brasileira
// espera. A moça do poço é a própria Lua.
//
// O estado da jornada fica guardado em `flags.pocoGuarda` durante a descida e
// volta inteiro quando Jorge sobe, morre ou termina na Lua.

import { T, TILE_PX } from './constants.js';
import { rng } from './map.js';
import { GroundItem, rollDrop } from './items.js';
import {
  Imundo, ImundoChefe, Serpe, Invejoso, Possesso, Carcereiro, Augure,
  Amon, Leviata, Belzebu, Mamon, Asmodeu, Belfegor, SerpenteAntiga,
  CavaleiroGuerra, CavaleiroFome, CavaleiroMorte, Dragao,
} from './enemies.js';
import { sfx } from './audio.js';

export const ANDARES = 77;
const PW = 30, PH = 22;
export const pocoId = (n) => `poco_${n}`;
export const andarDe = (id) => (String(id).startsWith('poco_') ? Number(id.slice(5)) : 0);
const semente = (f, n) => ((f.pocoSemente || 1) * 7919 + n * 104729) | 0;

// ---------- a planta de um andar ----------

// salas ligadas em cadeia por corredores de dois tiles; a escada fica na sala
// mais distante da entrada. Pura: a mesma semente dá a mesma planta.
export function planta(n, seed) {
  const r = rng(seed);
  const tiles = new Uint8Array(PW * PH).fill(T.CWALL);
  const cava = (x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (i > 0 && j > 0 && i < PW - 1 && j < PH - 1) tiles[j * PW + i] = T.STONE;
    }
  };
  const k = 5 + (n % 4);
  const salas = [];
  for (let i = 0; i < k; i++) {
    const w = 4 + Math.floor(r() * 5), h = 3 + Math.floor(r() * 4);
    const x = 1 + Math.floor(r() * (PW - w - 2)), y = 1 + Math.floor(r() * (PH - h - 2));
    salas.push({ x, y, w, h, cx: x + (w >> 1), cy: y + (h >> 1) });
    cava(x, y, w, h);
  }
  for (let i = 1; i < salas.length; i++) {
    const a = salas[i - 1], b = salas[i];
    if (r() < 0.5) {
      cava(Math.min(a.cx, b.cx), a.cy, Math.abs(a.cx - b.cx) + 2, 2);
      cava(b.cx, Math.min(a.cy, b.cy), 2, Math.abs(a.cy - b.cy) + 2);
    } else {
      cava(a.cx, Math.min(a.cy, b.cy), 2, Math.abs(a.cy - b.cy) + 2);
      cava(Math.min(a.cx, b.cx), b.cy, Math.abs(a.cx - b.cx) + 2, 2);
    }
  }
  // ossadas e pedras soltas, só como cenário
  for (let i = 0; i < 10; i++) {
    const x = 1 + Math.floor(r() * (PW - 2)), y = 1 + Math.floor(r() * (PH - 2));
    if (tiles[y * PW + x] === T.STONE) tiles[y * PW + x] = T.BONES;
  }
  const start = [salas[0].cx, salas[0].cy];
  // distância a pé desde a entrada
  const dist = new Int16Array(PW * PH).fill(-1);
  const q = [start];
  dist[start[1] * PW + start[0]] = 0;
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, i = ny * PW + nx;
      if (nx < 0 || ny < 0 || nx >= PW || ny >= PH || dist[i] >= 0 || tiles[i] === T.CWALL) continue;
      dist[i] = dist[y * PW + x] + 1;
      q.push([nx, ny]);
    }
  }
  let fim = salas[salas.length - 1];
  for (const s of salas) if (dist[s.cy * PW + s.cx] > dist[fim.cy * PW + fim.cx]) fim = s;
  const escada = [fim.cx, fim.cy];
  tiles[escada[1] * PW + escada[0]] = T.STAIRS;
  // lugares livres para inimigos e tesouros, longe da entrada
  const livres = [];
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === T.STONE && dist[i] > 6) livres.push([i % PW, Math.floor(i / PW)]);
  }
  for (let i = livres.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [livres[i], livres[j]] = [livres[j], livres[i]]; }
  return { tiles, start, escada, livres, dist, salas, r };
}

// ---------- quem vive em cada andar ----------

export const BANDO = [
  [1, Imundo], [1, Serpe], [12, Invejoso], [20, Possesso], [30, ImundoChefe],
  [40, Carcereiro], [55, Augure],
];
export const PRINCIPES = [Amon, Leviata, Belzebu, Mamon, Asmodeu, Belfegor, SerpenteAntiga, CavaleiroGuerra, CavaleiroFome, CavaleiroMorte];
export const temPrincipe = (n) => n % 7 === 0 && n < ANDARES;

// F10: o eco de um Príncipe começa com cerca de 85% da força e chega inteiro
// ao fundo (era sempre metade, curto demais nos primeiros andares)
export const fatorPrincipe = (n) => 0.85 + n / 513;

export function domar(e, n, fator = 1) {
  // sem chave, sem selo, sem cena: no poço eles são só eco do que foram
  e.keyCarrier = false;
  e.opensGate = false;
  e.isBoss = false;
  e.onDeath = null;
  e.hpMax = Math.max(8, Math.round(e.hpMax * (0.7 + n / 25) * fator));
  e.hp = e.hpMax;
  e.dmg = Math.max(3, Math.round((e.dmg || 8) * (0.6 + n / 90)));
  e.xpValue = Math.round((e.xpValue || 10) * (1 + n / 20));
  return e;
}

// ---------- tesouros ----------

const AZUIS = {
  arma: ['Lâmina dos Sussurros', 'Lança do Eco'],
  escudo: ['Escudo do Fundo', 'Broquel da Corda'],
  armadura: ['Cota do Abismo', 'Manto do Poço'],
  medalha: ['Medalha do Eco', 'Conta da Moça'],
};
// F10: o azul sobe para a superfície, então fica na faixa do Consagrado
// (arma 7, escudo 4, armadura 50, medalha 100) e só a passa bem no fundo
const VALOR_AZUL = { arma: [5, 19], escudo: [2, 25], armadura: [20, 2.2], medalha: [40, 1.25] };
export const valorAzul = (slot, n) => VALOR_AZUL[slot][0] + Math.floor(n / VALOR_AZUL[slot][1]);
const DOM_AZUL = { arma: 'brasa', escudo: 'muralha', armadura: 'vigilia', medalha: 'zelo' };

function tesouroAzul(r, n) {
  const slots = Object.keys(AZUIS);
  const slot = slots[Math.floor(r() * slots.length)];
  return {
    kind: 'equip', slot, rarity: 2, azul: true, dom: DOM_AZUL[slot],
    name: AZUIS[slot][Math.floor(r() * 2)],
    value: valorAzul(slot, n),
  };
}

function tesouroVermelho() {
  // o mesmo que um demônio deixaria, sempre algo
  for (let i = 0; i < 8; i++) { const d = rollDrop(); if (d) return { ...d, vermelho: true }; }
  return { kind: 'potion' };
}

// ---------- a descida e a subida ----------

export function iniciarDescida(world) {
  const f = world.flags, p = world.player;
  if (f.pocoGuarda) return;
  f.pocoGuarda = JSON.parse(JSON.stringify({
    level: p.level, xp: p.xp, xpNext: p.xpNext, equip: p.equip, inventory: p.inventory,
    gold: p.gold, potions: p.potions, fury: p.fury,
  }));
  f.pocoSemente = (f.pocoSemente || 0) + 1;
  f.pocoAndar = 0;
  delete f.pocoPrincipe;
  world.esquecerMapas?.('poco_');
  p.level = 1; p.xp = 0; p.xpNext = 40;
  p.equip = {}; p.inventory = []; p.gold = 0; p.potions = 3; p.fury = 0;
  p.montado = false;
  p.refreshStats();
  p.hp = p.hpMax; p.faith = p.faithMax;
}

export function sairDoPoco(world, motivo) {
  const f = world.flags, p = world.player;
  const g = f.pocoGuarda;
  if (!g) return;
  // só o que é azul sobe
  const azuis = [...p.inventory, ...Object.values(p.equip || {})].filter((it) => it?.azul);
  Object.assign(p, { level: g.level, xp: g.xp, xpNext: g.xpNext, equip: g.equip, inventory: g.inventory,
    gold: g.gold, potions: g.potions, fury: g.fury });
  p.inventory.push(...azuis);
  f.pocoAzuis = (f.pocoAzuis || 0) + azuis.length;
  if (f.luaVencida && !f.luaPremio) {
    f.luaPremio = true;
    p.inventory.push({ kind: 'equip', slot: 'arma', rarity: 2, name: 'Lança de Prata', value: 11, dom: 'lua' });
  }
  delete f.pocoGuarda;
  f.pocoAndar = 0;
  p.refreshStats();
  p.hp = p.hpMax;
  p.faith = p.faithMax;
  world.esquecerMapas?.('poco_');
  f.pocoUltimaSaida = motivo;
  const card = {
    morte: ['O poço devolveu Jorge à praça.', 'O que era vermelho ficou lá embaixo.'],
    subida: ['Jorge sobe pela corda.', 'Os tesouros azuis vêm com ele.'],
    lua: ['A Lua pousa Jorge na borda do poço.', 'A praça dorme. Ninguém viu nada.'],
  }[motivo];
  world.pendingTravel = { to: 'silena', tx: 21, ty: 15, card };
}

// ---------- os andares ----------

function corda(n) {
  return {
    id: `corda_${n}`, tx: 0, ty: 0, name: 'A corda que sobe à praça', kind: 'object', object: 'bucket',
    talk: () => [
      `A corda sobe até um círculo de céu do tamanho de uma moeda. Andar ${n} de ${ANDARES}.`,
      { ask: 'Subir agora?', opts: [
        { l: 'Subir com o que é azul.', then: [{ do: (w) => sairDoPoco(w, 'subida') }] },
        { l: 'Descer mais.', then: ['Jorge solta a corda. Os sussurros chamam pelo nome dele, de baixo.'] },
      ] },
    ],
  };
}

function defAndar(n) {
  const def = {
    name: `Poço dos Sussurros, andar ${n}`,
    w: PW, h: PH, base: T.STONE, outside: T.CWALL, mood: 'dungeon', dark: 'torch', interior: false,
    semRelogio: true, poco: n,
    peaceText: n >= 70 ? 'Os sussurros calam' : 'Os sussurros ecoam',
    npcs: [],
    portals: [],
    generate(m) {
      const pl = planta(n, semente(fakeFlags.atual, n));
      m.tiles.set(pl.tiles);
      def.plantaAtual = pl;
      const prox = n + 1 <= ANDARES - 1 ? planta(n + 1, semente(fakeFlags.atual, n + 1)).start : null;
      def.portals = [{
        x: pl.escada[0], y: pl.escada[1], w: 1, h: 1,
        to: prox ? pocoId(n + 1) : 'lua', tx: prox ? prox[0] : 16, ty: prox ? prox[1] : 20,
        locked: temPrincipe(n) ? (f) => (f.pocoPrincipe || 0) < n : undefined,
        lockedMsg: 'Um Príncipe guarda a escada. O eco dele precisa calar primeiro.',
      }];
      // a corda: no primeiro andar e depois de cada Príncipe
      def.npcs.length = 0;
      if (n === 1 || temPrincipe(n)) {
        const c = corda(n);
        const pos = n === 1 ? [pl.start[0], Math.max(1, pl.start[1] - 1)] : [pl.escada[0] + 1, pl.escada[1]];
        c.tx = pos[0]; c.ty = pos[1];
        if (m.isSolidTile(c.tx, c.ty)) [c.tx, c.ty] = [pl.start[0] + 1, pl.start[1]];
        def.npcs.push(c);
      }
    },
  };
  return def;
}

// o gerador lê a semente das flags do mundo, que PocoRule aponta antes de gerar
const fakeFlags = { atual: {} };
export function apontarFlags(flags) { fakeFlags.atual = flags; }

export class PocoRule {
  constructor(def) { this.def = def; this.n = def.poco; this.feito = false; this.morteT = 0; }
  enemyDt(dt) { return dt; }
  instrument() { return false; }
  bodies() { return []; }
  interact() { return false; }
  render() {}

  enter(world) {
    const f = world.flags, n = this.n;
    f.pocoAndar = n;
    f.pocoRecorde = Math.max(f.pocoRecorde || 0, n);
    if (this.feito) return;
    this.feito = true;
    const pl = this.def.plantaAtual;
    if (!pl) return;
    const r = rng(semente(f, n) ^ 0x5bd1);
    const livres = [...pl.livres];
    const tira = () => livres.pop();
    const tipos = BANDO.filter(([min]) => n >= min).map(([, C]) => C);
    const quantos = Math.min(livres.length - 4, 4 + Math.floor(n / 8));
    for (let i = 0; i < quantos; i++) {
      const [x, y] = tira();
      const C = tipos[Math.floor(r() * tipos.length)];
      world.enemies.push(domar(new C(x, y), n));
    }
    if (temPrincipe(n)) {
      const C = PRINCIPES[(n / 7 - 1) % PRINCIPES.length];
      const [x, y] = pl.escada;
      const e = domar(new C(x, Math.max(1, y - 1)), n, fatorPrincipe(n));
      e.principe = true;
      if (e.bossName) e.bossName = `Eco de ${e.bossName}`;
      e.onDeath = (w) => {
        w.flags.pocoPrincipe = Math.max(w.flags.pocoPrincipe || 0, n);
        w.fx.text(e.x, e.y - 80, 'O eco do Príncipe se desfaz. A escada está livre.', '#c8d8f0');
      };
      world.enemies.push(e);
    }
    // tesouros: dois vermelhos, e um azul em cerca de um terço dos andares
    for (let i = 0; i < 2 && livres.length; i++) {
      const [x, y] = tira();
      world.groundItems.push(new GroundItem((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, tesouroVermelho()));
    }
    if ((r() < 0.34 || temPrincipe(n)) && livres.length) {
      const [x, y] = tira();
      world.groundItems.push(new GroundItem((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX, tesouroAzul(r, n)));
    }
    world.total = world.enemies.length;
  }

  update(dt, world) {
    const p = world.player;
    if (!p.alive) {
      this.morteT += dt;
      if (this.morteT > 1.5) {
        this.morteT = 0;
        p.state = 'normal';
        p.hp = 1;
        sairDoPoco(world, 'morte');
      }
    }
  }

  renderHud(ctx, world) {
    ctx.save();
    ctx.font = 'bold 14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(330, 6, 300, 22);
    ctx.fillStyle = '#c8d8f0';
    const pr = temPrincipe(this.n) && (world.flags.pocoPrincipe || 0) < this.n ? ' · um Príncipe guarda a escada' : '';
    ctx.fillText(`Andar ${this.n} de ${ANDARES}${pr}`, 480, 22);
    ctx.restore();
  }
}

// ---------- a Lua ----------

export class DragaoLua extends Dragao {
  constructor(tx, ty) {
    super(tx, ty);
    this.hpMax = 2600; // F10: era 1800
    this.hp = this.hpMax;
    this.dmg = 34;
    this.xpValue = 600;
    this.blood = '#c8d0e0';
    this.bossName = 'O Dragão fugido para a Lua';
  }
  onDeath(world) {
    world.flags.luaVencida = true;
    sfx('roar');
    world.fx.addShake(12);
    world.fx.burst(this.x, this.y - 20, '#e8eef8', 50, 340);
    world.fx.text(this.x, this.y - 110, 'O dragão se desfaz em pó de prata.', '#e8eef8');
    world.pendingDialogue = { scene: 'luaFim', name: 'A Lua', sprite: null };
  }
}

const RASTROS = [[8, 16], [10, 14], [12, 13], [14, 11], [17, 10], [20, 9], [23, 9], [26, 8]];

class LuaRule {
  enter() {}
  enemyDt(dt) { return dt; }
  instrument() { return false; }
  bodies() { return []; }
  interact() { return false; }
  update(dt, world) {
    const p = world.player;
    if (!p.alive) {
      this.morteT = (this.morteT || 0) + dt;
      if (this.morteT > 1.5) { this.morteT = 0; p.state = 'normal'; p.hp = 1; sairDoPoco(world, 'morte'); }
    }
  }
  render(ctx, cam, world, elapsed) {
    // cinza e prata: o chão perde a cor da terra
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 960, 540);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(150, 170, 210, 0.18)';
    ctx.fillRect(0, 0, 960, 540);
    // a Terra no céu, fixa na tela
    const g = ctx.createRadialGradient(880, 120, 6, 880, 120, 44);
    g.addColorStop(0, '#78a8e0'); g.addColorStop(0.7, '#3a6aa8'); g.addColorStop(1, 'rgba(20,40,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(880, 120, 44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120, 170, 90, 0.7)';
    ctx.beginPath(); ctx.ellipse(868, 112, 12, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    // rastros de cavalo nas manchas
    ctx.strokeStyle = 'rgba(200, 208, 224, 0.55)';
    ctx.lineWidth = 2;
    for (const [tx, ty] of RASTROS) {
      const x = (tx + 0.5) * TILE_PX - cam.x, y = (ty + 0.5) * TILE_PX - cam.y;
      ctx.beginPath(); ctx.arc(x, y, 7, Math.PI * 0.15, Math.PI * 0.85, true); ctx.stroke();
    }
    ctx.restore();
    void world; void elapsed;
  }
  renderHud() {}
}

function moçaTalk(f) {
  if (!f.paixaoFeita) return ['Uma moça de branco olha para dentro do poço e não responde.'];
  if (f.pocoGuarda) return ['"Já estás lá embaixo, cavaleiro. Eu sou só o eco de cima."'];
  return [
    f.pocoConheceu
      ? '"Voltaste. O poço muda a cada descida. Os sussurros não repetem o que disseram."'
      : '"Não me perguntes o nome. Eu guardo este poço desde antes da cidade. Lá embaixo há setenta e sete andares de sussurros, e no fundo, um caminho que sobe."',
    { set: { pocoConheceu: true } },
    f.pocoRecorde ? `"O mais fundo que chegaste foi o andar ${f.pocoRecorde}."` : '"Quem desce, desce sem as glórias. Nível de recruta, mãos vazias. O que achares de azul, sobe contigo. O vermelho fica."',
    { ask: 'Descer ao Poço dos Sussurros?', opts: [
      { l: 'Descer.', then: [
        { do: (w) => {
          iniciarDescida(w);
          const [sx, sy] = planta(1, semente(w.flags, 1)).start;
          w.pendingTravel = { to: pocoId(1), tx: sx, ty: sy, card: ['Jorge desce pela corda.', 'As glórias ficam na borda do poço.'] };
        } },
      ] },
      { l: 'Ainda não.', then: ['"O poço espera. Ele tem mais paciência do que as pessoas que caem nele."'] },
    ] },
  ];
}

function luaTalk(f) {
  return [
    'A moça do poço está ali, mas agora brilha por inteiro.',
    '"Sim, sou eu. Lá na terra do pau-brasil, daqui a muitos séculos, vão olhar para mim e dizer que as manchas são os rastros do teu cavalo branco. Que o dragão fugiu para cá e tu vieste atrás."',
    '"Eles terão razão do jeito deles. O teu martírio já está escrito, e nenhum poço muda isso. Mas o povo guarda os santos onde pode alcançá-los. Eu sou alta, e sou de todos."',
    f.luaPremio ? '"Vai. A lança de prata já está contigo."' : '"Leva esta lança. É de prata, a cor que eu tenho para dar."',
    { ask: 'Voltar para Silena?', opts: [
      { l: 'Voltar.', then: [{ do: (w) => sairDoPoco(w, 'lua') }] },
      { l: 'Ficar mais um pouco olhando a Terra.', then: ['Lá embaixo, uma bola azul e verde gira devagar. Em algum ponto dela, uma mãe em Lida acende uma lamparina.'] },
    ] },
  ];
}

export const POCO_SCENES = {
  luaFim: () => [
    'O dragão cai sobre a poeira prateada e não se levanta mais.',
    'Os passos de Alvo deixam marcas fundas no chão da Lua, em fila, até a borda da cratera.',
    { t: '"Agora a minha cara tem as tuas pegadas, cavaleiro. Vai ser assim para sempre."', who: 'A Lua' },
  ],
};

export function aplicarPoco(MAP_DEFS) {
  for (let n = 1; n < ANDARES; n++) MAP_DEFS[pocoId(n)] = defAndar(n);
  MAP_DEFS.lua = {
    name: 'A Lua', w: 34, h: 26, base: T.STONE, outside: T.ROCK, mood: 'boss', semRelogio: true, lua: true,
    peaceText: 'O silêncio da Lua',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.ROCK);
      m.fillRect(1, 1, m.w - 2, m.h - 2, T.STONE);
      const r = rng(1098);
      for (const [cx, cy, rad] of [[6, 6, 2], [27, 6, 3], [28, 19, 2], [5, 21, 1], [15, 4, 1]]) {
        for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
          if (x * x + y * y <= rad * rad) m.set(cx + x, cy + y, T.ROCK);
        }
      }
      for (let i = 0; i < 14; i++) m.set(2 + Math.floor(r() * 30), 2 + Math.floor(r() * 22), T.BONES);
    },
    spawns: [['dragao_lua', 17, 9]],
    npcs: [{ id: 'lua_moca', tx: 17, ty: 18, name: 'A Lua', sprite: 'sabra:200:30', talk: luaTalk, when: (f) => !!f.luaVencida }],
    portals: [],
  };
  // a moça na borda do poço da praça, só depois da Paixão
  MAP_DEFS.silena.npcs.push({
    id: 'moca_poco', tx: 22, ty: 13, name: 'A moça do poço', sprite: 'sabra:200:30', talk: moçaTalk,
    when: (f) => !!f.paixaoFeita,
  });
}

export const makeLuaRule = () => new LuaRule();

export const POCO_QUESTS = [
  {
    id: 'poco', title: 'O Poço dos Sussurros',
    stages: [
      { when: (f) => f.paixaoFeita && !f.pocoConheceu, text: () => 'Uma moça de branco senta na borda do poço da praça de Silena. Ir falar com ela.' },
      { when: (f) => f.pocoConheceu && !f.luaVencida,
        text: (f) => `Setenta e sete andares, nível de recruta, só o azul sobe. Mais fundo até agora: andar ${f.pocoRecorde || 0}. Tesouros azuis trazidos: ${f.pocoAzuis || 0}.` },
      { when: (f) => f.luaVencida, done: true,
        text: (f) => `O dragão fugido caiu na Lua, e as pegadas de Alvo ficaram nas manchas. Mais fundo: andar ${f.pocoRecorde || 0}.` },
    ],
  },
];
