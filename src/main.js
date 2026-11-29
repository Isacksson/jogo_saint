// A Lenda Áurea: Jorge e o Dragão — boot, mundo, mapas e game loop

import { ATOII_SCENES, atoIIEnter, atoIIOnBlessing, precoEdito } from './atoii.js';
import { PAIXAO_SCENES, makeProva, paixaoEnter, viagemPaixao, paginasEpilogo } from './paixao.js';
import { CAPITULO_SCENES, makeCapituloRule, DragaoLibano } from './capitulos.js';
import { TILE, TILE_PX, VIEW_W, VIEW_H, T, SCALE } from './constants.js';
import { input } from './input.js';
import { loadAssets } from './assets.js';
import { buildTiles, buildAltarSprite, buildObjects } from './sprites.js';
import { GameMap } from './map.js';
import { MAP_DEFS } from './maps.js';
import { Camera } from './camera.js';
import { Player } from './player.js';
import {
  Imundo, ImundoChefe, Amon, Dragao, Serpe,
  Invejoso, Leviata, Possesso, Belzebu, Mamon, Asmodeu, Belfegor,
  Carcereiro, CavaleiroGuerra, CavaleiroConquista, CavaleiroFome, Cobrador,
  Pretendente, CavaleiroMorte, Arauto, SerpenteAntiga, SerpenteFinal, Augure, Boneco,
} from './enemies.js';
import { initAudio, updateMusic, setMood, toggleMute, sfx } from './audio.js';
import { Npc } from './npc.js';
import { Fx } from './fx.js';
import { MIRACLES } from './miracles.js';
import {
  renderHud, renderDeath, renderVictory,
  renderLocation, renderMiracles, renderBossBar,
} from './hud.js';
import { renderInventory } from './inventory.js';
import { Shop, VENDORS, renderShop } from './economy.js';
import { FRAGMENTS, MIRACLE_FRAGMENT, grantFragment, hasAllFragments } from './fragments.js';
import { MIRACLE_INSTRUMENT, hasInstrument } from './instruments.js';
import { GroundItem } from './items.js';
import { RoadsScreen, renderRoads, nodeForMap } from './roads.js';
import { Angel } from './angel.js';
import { serializeWorld, applyPlayer, saveGame, loadSave } from './save.js';
import { Dialogue, renderDialogueBox } from './dialogue.js';
import { QuestTracker, renderQuestNotice, renderJournal } from './quests.js';
import { RoomPuzzle } from './puzzles.js';
import { GalleryRule } from './galerias.js';
import { augureScene, dragonTamedScene } from './silena.js';
import { Party, restoreBroken, renderPartyHud, roster } from './party.js';
import { partyMenu } from './grupo.js';
import { sonhoMiguelScene } from './prologo.js';
import { renderIcon } from './icone.js';
import { PROF_SCENES, avancarRelogio, viajar, renderNoite, renderRelogio, noite, aoArLivre,
  alternarMontaria, montariaAoEntrar, raioFarol } from './profundidade.js';
import { PocoRule, makeLuaRule, apontarFlags, POCO_SCENES, DragaoLua } from './poco.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// carrega a arte (Ninja Adventure Pack) antes de construir qualquer coisa
await loadAssets();

const tiles = buildTiles();
const camera = new Camera();

// cenografia: objeto desenhado com profundidade (o jogador passa por trás)
class Prop {
  constructor(img, x, baseY, scale = SCALE) {
    this.img = img;
    this.x = x;
    this.y = baseY;
    this.w = img.width * scale;
    this.h = img.height * scale;
  }

  render(ctx, cam) {
    ctx.drawImage(
      this.img,
      Math.round(this.x - cam.x - this.w / 2),
      Math.round(this.y - cam.y - this.h + 6),
      this.w, this.h
    );
  }
}

// tiles sólidos que viram cenografia: desenha-se o piso por baixo e um Prop por cima
const PROP_TILES = {
  [T.TREE]: ['tree', SCALE],
  [T.DEADTREE]: ['morta', SCALE],
  [T.ROCK]: ['boulder', 2],
};

function buildProps(map, def) {
  const objects = buildObjects();
  const props = [];
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const spec = PROP_TILES[map.get(tx, ty)];
      if (spec) {
        props.push(new Prop(objects[spec[0]], (tx + 0.5) * TILE_PX, (ty + 1) * TILE_PX, spec[1]));
      }
    }
  }
  for (const [name, tx, ty] of def.stamps || []) {
    const img = objects[name];
    props.push(new Prop(img, (tx + img.width / TILE / 2) * TILE_PX, (ty + img.height / TILE) * TILE_PX));
  }
  return props;
}

// mapas e NPCs são construídos uma única vez e reaproveitados
const gameMaps = {};
const mapNpcs = {};
const roomPuzzles = {};
const galleryRules = {};

function getMap(id) {
  if (!gameMaps[id]) {
    // F9: os andares do poço leem a semente da descida nas flags do mundo
    if (MAP_DEFS[id].poco) apontarFlags(world.flags);
    gameMaps[id] = new GameMap(MAP_DEFS[id]);
    mapNpcs[id] = (MAP_DEFS[id].npcs || []).map((d) => new Npc(d));
    if (MAP_DEFS[id].puzzle) roomPuzzles[id] = new RoomPuzzle(id, gameMaps[id], MAP_DEFS[id].puzzle);
    if (MAP_DEFS[id].gallery) galleryRules[id] = new GalleryRule(id, MAP_DEFS[id], gameMaps[id]);
    if (MAP_DEFS[id].paixao) galleryRules[id] = makeProva(MAP_DEFS[id]);
    if (MAP_DEFS[id].capitulo) galleryRules[id] = makeCapituloRule(MAP_DEFS[id]);
    if (MAP_DEFS[id].poco) galleryRules[id] = new PocoRule(MAP_DEFS[id]);
    if (MAP_DEFS[id].lua) galleryRules[id] = makeLuaRule();
  }
  return gameMaps[id];
}

const ENEMY_TYPES = {
  imundo: Imundo, serpe: Serpe, chefe: ImundoChefe,
  amon: Amon, dragao: Dragao,
  invejoso: Invejoso, leviata: Leviata,
  possesso: Possesso, belzebu: Belzebu, mamon: Mamon, asmodeu: Asmodeu, belfegor: Belfegor,
  carcereiro: Carcereiro, guerra: CavaleiroGuerra, conquista: CavaleiroConquista,
  fome: CavaleiroFome, cobrador: Cobrador, pretendente: Pretendente,
  morte: CavaleiroMorte, arauto: Arauto, serpente: SerpenteAntiga,
  serpente_final: SerpenteFinal, augure: Augure, boneco: Boneco,
  dragao_libano: DragaoLibano, dragao_lua: DragaoLua,
};

// os Quatro Cavaleiros emboscam a primeira viagem a cada destino (GDD §2.6):
// viajar para `dest` sem a flag `need` desvia para o mapa da estrada
const AMBUSHES = {
  sebaste: {
    need: 'guerra', to: 'estrada_sebaste', tx: 2, ty: 7,
    warn: 'Um cavaleiro vermelho barra a estrada adiante...',
  },
  porto_luzia: {
    need: 'conquista', to: 'estrada_porto', tx: 2, ty: 7,
    warn: 'Um vulto branco como osso aguarda na estrada da costa...',
  },
  tesouro: {
    need: 'fome', to: 'estrada_tesouro', tx: 2, ty: 7,
    warn: 'Um cavaleiro negro pesa uma balança sobre os campos queimados...',
  },
  nursia: {
    need: 'morte', to: 'estrada_nursia', tx: 2, ty: 7,
    warn: 'Um cavalo pálido aguarda na subida... e o Inferno o segue.',
  },
};

// portões trancados por chave de mini-chefe, por mapa: E diante do portão
const GATE_QUESTS = {
  pantano: {
    needs: 'temChave', sets: 'catacumbasAbertas',
    open: 'O portão range e cede...',
    locked: 'Trancado. Os imundos levaram a chave...',
  },
  sebaste: {
    needs: 'chaveForte', sets: 'sebasteLivre',
    open: 'Os ferrolhos do cárcere cedem!',
    locked: 'Trancado. As chaves ficaram com o Carcereiro...',
  },
  tesouro: {
    needs: 'chaveCofre', sets: 'cofreAberto',
    open: 'Os ferrolhos do Cofre Grande cedem!',
    locked: 'Selado. As chaves tinem no cinto do Cobrador...',
  },
  jardim_ines: {
    needs: 'chaveJardim', sets: 'roseiralAberto',
    open: 'O portão do roseiral se abre entre pétalas!',
    locked: 'Trancado. A chave anda com a Sombra do Pretendente...',
  },
};

// o navegador só libera áudio após o primeiro gesto do usuário
window.addEventListener('keydown', initAudio, { once: true });

const world = {
  mapId: null,
  map: null,
  fx: new Fx(),
  player: null,
  enemies: [],
  projectiles: [],
  spells: [],
  groundItems: [],
  altars: [],
  anchors: [],
  beacons: [],
  mirages: [],
  props: [],
  npcs: [],
  portals: [],
  kills: 0,
  total: 0,
  endingT: 0, // contagem para o epílogo, armada pela queda da Serpente (D2)
  flags: {},
  mapStates: {},
  puzzle: null,          // quebra-cabeça da sala atual (puzzles.js)
  rule: null,            // regra do pecado da galeria atual (galerias.js, Fase F4)
  party: new Party(),    // os companheiros de Jorge (party.js, Fase F2)
  pendingDialogue: null, // cena disparada pelo mundo (chefe vencido etc.)
  pendingTravel: null,   // viagem de capítulo com letreiro (Prólogo)
};
// o Anjo da Guarda acompanha Jorge quando concedido (flags.anjo)
const angel = new Angel();

// exposto para depuração e testes automatizados
window.world = world;
window.angel = angel;
window.enterMap = (id, tx, ty) => enterMap(id, tx, ty);
window.MAP_DEFS = MAP_DEFS;
window.talkTo = (id) => {
  const npc = world.npcs.find((n) => n.id === id && n.visible(world.flags));
  if (!npc) return null;
  startDialogue(npc);
  return dlg;
};
window.getDialogue = () => dlg;
window.inTransition = () => !!trans;
window.getEnding = () => ({ page: endPage, pages: endingPages });
// um inimigo novo no mapa atual (glutões da Gula, guarnição da Ira)
// F9: cada descida ao poço gera andares novos; esquece os da descida anterior
world.esquecerMapas = (prefixo) => {
  for (const k of Object.keys(gameMaps)) {
    if (!k.startsWith(prefixo)) continue;
    delete gameMaps[k]; delete mapNpcs[k]; delete galleryRules[k]; delete world.mapStates[k];
    if (world.flags.defeated) delete world.flags.defeated[k];
  }
};
world.spawnEnemy = (type, tx, ty) => {
  const [fx0, fy0] = findFree(world.map, tx, ty);
  const e = new ENEMY_TYPES[type](fx0, fy0);
  world.enemies.push(e);
  world.total++;
  return e;
};
window.openPartyMenu = () => openPartyMenu(true);
window.getShop = () => shop;
window.closeOverlays = () => { dlg = null; shop = null; journalOpen = false; invOpen = false; roads = null; };

// acha o tile livre mais próximo (spawn nunca dentro de parede/água)
function findFree(map, tx, ty) {
  for (let r = 0; r < 6; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (!map.isSolidTile(tx + dx, ty + dy)) return [tx + dx, ty + dy];
      }
    }
  }
  return [tx, ty];
}

function enterMap(id, tx, ty) {
  // guarda o estado do mapa que estamos deixando
  // (um andar do poço esquecido numa subida não guarda estado)
  if (world.mapId && gameMaps[world.mapId]) {
    world.mapStates[world.mapId] = {
      enemies: world.enemies,
      groundItems: world.groundItems,
      kills: world.kills,
    };
  }

  const def = MAP_DEFS[id];
  const map = getMap(id);
  world.mapId = id;
  world.map = map;
  world.portals = def.portals || [];
  world.npcs = mapNpcs[id];
  for (const n of world.npcs) n.place(world.flags);
  world.rule = galleryRules[id] || null;
  world.puzzle = roomPuzzles[id] || null;
  world.puzzle?.restore(world.flags);
  // muros rachados e selos já desfeitos pelo grupo continuam desfeitos
  restoreBroken(world, map);
  def.onEnter?.(world, map);
  world.props = buildProps(map, def);
  world.altars = (def.altars || []).map(([ax, ay]) => {
    const [fx0, fy0] = findFree(map, ax, ay);
    return { x: (fx0 + 0.5) * TILE_PX, y: (fy0 + 0.5) * TILE_PX };
  });
  // estacas onde a Corda de Sebastião pode prender (travessia de fossos)
  world.anchors = (def.anchors || []).map(([ax, ay]) => ({
    x: (ax + 0.5) * TILE_PX, y: (ay + 0.5) * TILE_PX,
  }));
  // piras que o Espelho de Luzia reacende (aceso fica em flags.farois)
  world.beacons = (def.beacons || []).map((b, i) => ({
    x: (b.tx + 0.5) * TILE_PX, y: (b.ty + 0.5) * TILE_PX,
    key: `${id}:${i}`, msg: b.msg, gold: b.gold,
  }));
  // miragens que o Cajado de Antão desfaz (chão falso vira passagem real);
  // as já reveladas são reaplicadas ao tilemap, que é cacheado entre visitas
  world.mirages = (def.mirages || []).map((mir, i) => ({
    ...mir,
    x: (mir.tx + 0.5) * TILE_PX, y: (mir.ty + 0.5) * TILE_PX,
    key: `${id}:${i}`,
  }));
  for (const mir of world.mirages) {
    if (world.flags.miragens?.[mir.key]) {
      for (const [mx, my] of mir.tiles) map.set(mx, my, mir.to);
    }
  }
  world.projectiles = [];
  world.spells = [];
  world.total = (def.spawns || []).length;
  world.peaceText = def.peaceText || (def.interior ? 'Sob um teto, em paz' : 'Em paz... por ora');
  // o menino Jorge do Prólogo é desenhado menor
  world.player.small = !!def.childhood;

  // portões de quest já destrancados permanecem abertos
  if (GATE_QUESTS[id] && world.flags[GATE_QUESTS[id].sets]) map.openGates();
  // o poço da Gula permanece escancarado depois do banquete rompido
  if (id === 'ermo_antao' && world.flags.miragemRompida) map.openGates();
  // alcovas de fossa cujo selo já foi rompido continuam abertas
  if (world.flags.sealsBroken?.[id]) map.openGates();

  const st = world.mapStates[id];
  if (st) {
    world.enemies = st.enemies;
    world.groundItems = st.groundItems;
    world.kills = st.kills;
  } else {
    world.kills = 0;
    world.groundItems = [];
    world.enemies = [];
    for (const [type, sx, sy] of def.spawns || []) {
      const [fx0, fy0] = findFree(map, sx, sy);
      const e = new ENEMY_TYPES[type](fx0, fy0);
      // chefe/mini-chefe já derrotado não renasce (missão cumprida)
      if ((e.isBoss || e.keyCarrier) && world.flags.defeated?.[id]) continue;
      world.enemies.push(e);
    }
    // bonecos de treino (Prólogo): não contam como demônios
    if (!world.flags.prolTreino) {
      for (const [dx, dy] of def.dummies || []) world.enemies.push(new Boneco(dx, dy));
    }
    // tesouros de mapa: aparecem só enquanto não coletados (flag em tesouros)
    (def.treasures || []).forEach((t, i) => {
      const key = `${id}:${i}`;
      if (world.flags.tesouros?.[key]) return;
      world.groundItems.push(new GroundItem(
        (t.tx + 0.5) * TILE_PX, (t.ty + 0.5) * TILE_PX, { ...t.item, tesouro: key }
      ));
    });
  }

  world.total = Math.max(world.total, world.enemies.filter((e) => !e.isDummy).length);
  world.rule?.enter(world);

  const [px, py] = findFree(map, tx, ty);
  world.player.x = (px + 0.5) * TILE_PX;
  world.player.y = (py + 0.5) * TILE_PX;
  world.player.kbX = 0;
  world.player.kbY = 0;
  camera.follow(world.player.x, world.player.y, 0, map, true);
  world.party.onEnterMap(world, def);
  locName = def.name;
  locTime = 3.5;

  // Ato II: editos, o mercador de vinho, a queda de Demétrio, Rafael
  atoIIEnter(world, id);
  // Ato IV: a visão do cárcere, a entrada no templo
  paixaoEnter(world, id);
  // F8: Alvo fica do lado de fora dos abrigos
  montariaAoEntrar(world, def);

  // a emboscada: um Cavaleiro barra a estrada adiante (GDD §2.6)
  const amb = Object.values(AMBUSHES).find((a) => a.to === id);
  if (amb && !world.flags.cavaleiros?.[amb.need]) {
    world.fx.text(world.player.x, world.player.y - 70, amb.warn, '#e88060');
  }
}

// portão trancado: interação e aviso
function gateCenter() {
  const map = world.map;
  let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < map.h; y++) {
    for (let x = 0; x < map.w; x++) {
      if (map.get(x, y) === T.GATE) {
        sx += (x + 0.5) * TILE_PX;
        sy += (y + 0.5) * TILE_PX;
        n++;
      }
    }
  }
  return n ? { x: sx / n, y: sy / n } : null;
}

function fullReset(data) {
  world.mapStates = {};
  world.mapId = null;
  world.fx = new Fx();
  world.player = new Player(13, 20);
  if (data) applyPlayer(world.player, data, false);
  enterMap('capadocia', 13, 20);
  world.party.reviveAll();
  deathTime = 0;
  invOpen = false;
  journalOpen = false;
  dlg = null;
  shop = null;
  roads = null;
  world.endingT = 0;
}

let elapsed = 0;
let deathTime = 0;
let invOpen = false;
let invSel = 0;
let dlg = null;
let shop = null;
let journalOpen = false;
let journalSel = 0;
const quests = new QuestTracker();
let roads = null;
let locName = '';
let locTime = 0;
let gameState = 'title'; // title | play | ending
let endPage = 0;         // página atual do epílogo
let trans = null;        // transição de mapa com fade
const FADE = 0.24;       // duração de cada metade do fade (escurecer / clarear)
const CARD_HOLD = 6;     // tempo do letreiro de capítulo no escuro (E adianta)
let last = performance.now();

const saved = loadSave();
if (saved) {
  world.flags = saved.flags || {};
  world.player = new Player(13, 20);
  applyPlayer(world.player, saved, false);
  enterMap(saved.mapId || 'capadocia', Math.floor(saved.x / TILE_PX), Math.floor(saved.y / TILE_PX));
  world.fx.text(world.player.x, world.player.y - 60, 'Jornada restaurada', '#e8dcb8');
  // saves de antes do Prólogo (e todo save, que só se faz em altar) já passaram dele
  world.flags.prologoFeito = true;
} else {
  // jornada nova: começa na infância de Jorge (Prólogo, Fase F3)
  world.player = new Player(5, 12);
  enterMap('prologo_infancia', 10, 12);
}

// pular o Prólogo na tela de título (Esc): direto para a clareira e o Arcanjo
function skipPrologue() {
  world.flags.prologoFeito = true;
  world.flags.prolSonho = true;
  enterMap('capadocia', 13, 20);
}

function tryInteract() {
  const p = world.player;

  // conversar (ou negociar) com quem estiver perto
  for (const npc of world.npcs) {
    if (npc.visible(world.flags) && npc.isNear(p)) {
      // mercadores sem roteiro próprio abrem a loja direto
      // F8: de noite as bancas fecham
      if (npc.vendor && VENDORS[npc.vendor] && !npc.def.talk && noite(world.flags)) {
        world.pendingDialogue = { scene: 'lojaFechada', name: npc.name, sprite: npc.def.sprite };
        return;
      }
      if (npc.vendor && VENDORS[npc.vendor] && !npc.def.talk) {
        shop = new Shop(VENDORS[npc.vendor], precoEdito(world));
        return;
      }
      startDialogue(npc);
      return;
    }
  }

  // espelhos, cofres, sacos e sinos das galerias
  if (world.rule?.interact(world)) return;

  // alavancas, braseiros e a cruz de recomeçar a sala
  if (world.puzzle?.interact(world)) return;

  // orar num altar
  for (const a of world.altars) {
    if (Math.hypot(p.x - a.x, p.y - a.y) < 60) {
      p.hp = p.hpMax;
      // a prece levanta também os companheiros caídos
      world.party.reviveAll();
      sfx('pray');
      const ok = saveGame(world);
      world.fx.text(a.x, a.y - 70, ok ? '✝ Jornada salva' : '✝ Restaurado', '#f8d860');
      world.fx.burst(a.x, a.y - 30, '#f0c040', 18, 160);
      return;
    }
  }

  // portões de quest: a chave do mini-chefe local destranca (GATE_QUESTS)
  const gq = GATE_QUESTS[world.mapId];
  if (!gq) return;
  const gate = gateCenter();
  if (gate && Math.hypot(p.x - gate.x, p.y - gate.y) < 130) {
    if (world.flags[gq.needs]) {
      world.map.openGates();
      world.flags[gq.sets] = true;
      world.fx.text(gate.x, gate.y - 40, gq.open, '#e8dcb8');
      world.fx.burst(gate.x, gate.y, '#c8c8d0', 16, 140);
      world.fx.addShake(4);
    } else {
      world.fx.text(gate.x, gate.y - 40, gq.locked, '#c0b090');
    }
  }
}

// abre a conversa com um NPC pelo motor de diálogo
function startDialogue(npc) {
  dlg = new Dialogue(npc, npc.getScript(world), world);
  if (dlg.done) finishDialogue(dlg);
}

// o grupo se reúne diante de um altar (tecla P): táticas, formação, conversas
function nearAltar() {
  const p = world.player;
  return world.altars.some((a) => Math.hypot(p.x - a.x, p.y - a.y) < 70);
}
function openPartyMenu(force = false) {
  const p = world.player;
  if (!roster(world.flags).length) {
    world.fx.text(p.x, p.y - 58, 'Jorge caminha sozinho, por ora.', '#c0b090');
    return;
  }
  if (!force && !nearAltar()) {
    world.fx.text(p.x, p.y - 58, 'O grupo só se reúne diante de um altar.', '#c0b090');
    return;
  }
  dlg = new Dialogue(null, partyMenu(world), world, { name: 'O grupo', portrait: null });
  if (dlg.done) finishDialogue(dlg);
}

// cenas que o mundo dispara (o áugure vencido, o dragão domado)
const SCENES = { augure: augureScene, dragaoDomado: dragonTamedScene, sonhoMiguel: sonhoMiguelScene, ...ATOII_SCENES, ...PAIXAO_SCENES, ...CAPITULO_SCENES, ...PROF_SCENES, ...POCO_SCENES };
function startScene(pd) {
  dlg = new Dialogue(null, SCENES[pd.scene](world.flags), world, {
    name: pd.name, portrait: pd.sprite ? undefined : null, backdrop: pd.backdrop,
  });
  if (pd.sprite) {
    dlg.basePortrait = npcSpriteFrame(pd.sprite);
    // a primeira fala já foi montada: ganha o retrato também
    if (dlg.page && dlg.page.ask === undefined && dlg.page.name === dlg.baseName) dlg.page.portrait = dlg.basePortrait;
  }
  if (dlg.done) finishDialogue(dlg);
}

function npcSpriteFrame(name) {
  return new Npc({ tx: 0, ty: 0, name: '', sprite: name }).sprite;
}

// fim da conversa: milagres, dons, forja, consagração e lojas
function finishDialogue(d) {
  const player = world.player;
  dlg = null;
  if (d.openShop && VENDORS[d.openShop] && noite(world.flags)) world.pendingDialogue = { scene: 'lojaFechada', name: d.baseName, sprite: null };
  else if (d.openShop && VENDORS[d.openShop]) shop = new Shop(VENDORS[d.openShop], precoEdito(world));
  // relíquias e espíritos concedem seu milagre ao fim da conversa
  if (d.grant && !world.flags.milagres?.[d.grant]) {
    world.flags.milagres = world.flags.milagres || {};
    world.flags.milagres[d.grant] = true;
    const m = MIRACLES[d.grant];
    world.fx.text(player.x, player.y - 66, `✝ ${m.name} (${m.key})`, '#a8c8f8');
    world.fx.burst(player.x, player.y - 20, '#a8c8f8', 20, 200);
    // cada bênção traz a relíquia física do santo: um fragmento de Ascalon
    const fragId = MIRACLE_FRAGMENT[d.grant];
    if (fragId && grantFragment(world, fragId)) {
      const f = FRAGMENTS.find((x) => x.id === fragId);
      world.fx.text(player.x, player.y - 90, `✦ Fragmento de Ascalon: ${f.relic}`, '#f0d060');
    }
    // ... e o instrumento do santo (posse derivada do próprio milagre)
    const inst = MIRACLE_INSTRUMENT[d.grant];
    if (inst) {
      world.fx.text(player.x, player.y - 114, `⚒ Instrumento: ${inst.name}`, '#c8a060');
    }
    atoIIOnBlessing(world, d.grant);
  }
  // dons que não são milagres (o Anjo da Guarda de São Miguel, etc.)
  if (d.grantFlag && !world.flags[d.grantFlag]) {
    world.flags[d.grantFlag] = true;
    if (d.grantFlag === 'anjo') {
      world.fx.text(player.x, player.y - 66, '✝ Anjo da Guarda!', '#b8d8f8');
      world.fx.burst(player.x, player.y - 40, '#d8e8ff', 24, 220);
    }
    // o banquete do Ermo se desfaz em possessos e escancara o poço
    if (d.grantFlag === 'miragemRompida') {
      world.map.openGates();
      world.fx.addShake(7);
      world.fx.text(player.x, player.y - 66, 'A miragem se desfaz! O poço da Gula se escancara...', '#e88060');
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const m = new Possesso(0, 0);
        m.x = player.x + Math.cos(a) * 90;
        m.y = player.y + Math.sin(a) * 90;
        world.enemies.push(m);
        world.total += 1;
        world.fx.burst(m.x, m.y - 10, '#8ab040', 12, 160);
      }
    }
  }
  // a forja de Ascalon: sete fragmentos + o mosteiro desperto (C6)
  if (d.forge && !player.spear.forged
      && world.flags.farois?.['nursia:0'] && hasAllFragments(world.flags)) {
    player.spear.forge();
    world.flags.ascalonForjada = true;
    sfx('level');
    world.fx.addShake(8);
    world.fx.burst(player.x, player.cy, '#f0c040', 40, 300);
    world.fx.burst(player.x, player.cy, '#fff4c8', 24, 220);
    world.fx.whiteFlash = Math.max(world.fx.whiteFlash, 0.3);
    world.fx.text(player.x, player.y - 96, '⚔ ASCALON, A LANÇA DOS SETE MÁRTIRES!', '#f8d860');
  }
  // a consagração no fogo do próprio Abismo (D1, GDD §2.3)
  if (d.consecrate && player.spear.forged && !player.spear.consecrated) {
    player.spear.consecrate();
    world.flags.ascalonConsagrada = true;
    sfx('level');
    world.fx.addShake(8);
    world.fx.burst(player.x, player.cy, '#f08030', 40, 300);
    world.fx.burst(player.x, player.cy, '#fff4c8', 24, 220);
    world.fx.whiteFlash = Math.max(world.fx.whiteFlash, 0.3);
    world.fx.text(player.x, player.y - 96, '⚔ ASCALON CONSAGRADA — o fogo do Abismo, contra o Abismo!', '#fff4c4');
  }
}

// recua o cavaleiro um passo para dentro do mapa, na direção oposta à saída
function portalPushback(portal, p) {
  if (portal.door) { p.y += TILE_PX * 0.8; return; }
  const side = portal.h >= portal.w
    ? (portal.x <= world.map.w - (portal.x + portal.w) ? -1 : 1)
    : 0;
  const vert = portal.h >= portal.w
    ? 0
    : (portal.y <= world.map.h - (portal.y + portal.h) ? -1 : 1);
  p.x -= side * TILE_PX * 1.6;
  p.y -= vert * TILE_PX * 1.6;
}

function checkPortals() {
  const p = world.player;
  const tx = Math.floor(p.x / TILE_PX);
  const ty = Math.floor(p.y / TILE_PX);
  for (const portal of world.portals) {
    if (tx >= portal.x && tx < portal.x + portal.w && ty >= portal.y && ty < portal.y + portal.h) {
      // passagem barrada pela história (ex.: o Cavaleiro Guerra na estrada)
      if (portal.locked?.(world.flags)) {
        portalPushback(portal, p);
        world.fx.text(p.x, p.y - 64, portal.lockedMsg || 'O caminho está bloqueado.', '#e88060');
        sfx('hurt');
        return;
      }
      if (portal.roads) {
        // encruzilhada: abre a tela de viagem (recuo para que fechar
        // a tela não a reabra no mesmo tile)
        portalPushback(portal, p);
        roads = new RoadsScreen(nodeForMap(world.mapId), world.flags);
        return;
      }
      // não troca na hora: inicia a transição com fade (a troca ocorre no escuro)
      trans = { t: 0, to: portal.to, tx: portal.tx, ty: portal.ty, swapped: false };
      return;
    }
  }
}

function renderMap(cam) {
  const map = world.map;
  const x0 = Math.floor(cam.x / TILE_PX);
  const y0 = Math.floor(cam.y / TILE_PX);
  const x1 = Math.ceil((cam.x + VIEW_W) / TILE_PX);
  const y1 = Math.ceil((cam.y + VIEW_H) / TILE_PX);

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      // interiores: fora das paredes é só escuridão
      if (map.interior && (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h)) continue;
      let type = map.get(tx, ty);
      // cenografia, móveis e casas mostram o piso do mapa por baixo
      if (PROP_TILES[type] !== undefined || type === T.ROOF || type === T.WALL || type === T.DOOR
          || type === T.FURN) {
        type = map.base;
      }
      const frames = tiles[type];
      let frame;
      if (type === T.WATER || type === T.POISON || type === T.LAVA) {
        frame = frames[Math.floor(elapsed * 1.6) % frames.length]; // ondulação
      } else {
        // variação fixa; o módulo fica positivo também à esquerda e acima do mapa
        frame = frames[(((tx * 7 + ty * 13) % frames.length) + frames.length) % frames.length];
      }
      ctx.drawImage(
        frame, 0, 0, TILE, TILE,
        Math.round(tx * TILE_PX - cam.x),
        Math.round(ty * TILE_PX - cam.y),
        TILE_PX, TILE_PX
      );
    }
  }
}

function renderAltars(cam) {
  const sprite = buildAltarSprite();
  const px = 16 * SCALE;
  for (const a of world.altars) {
    const pulse = 0.16 + 0.08 * Math.sin(elapsed * 2.5);
    const g = ctx.createRadialGradient(a.x - cam.x, a.y - cam.y - 10, 4, a.x - cam.x, a.y - cam.y - 10, 46);
    g.addColorStop(0, `rgba(248, 220, 120, ${pulse})`);
    g.addColorStop(1, 'rgba(248, 220, 120, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(a.x - cam.x - 46, a.y - cam.y - 56, 92, 92);
    ctx.drawImage(sprite, Math.round(a.x - cam.x - px / 2), Math.round(a.y - cam.y - px + 8), px, px);

    const p = world.player;
    if (p.alive && Math.hypot(p.x - a.x, p.y - a.y) < 60) {
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f0e0b0';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      const lbl = roster(world.flags).length ? 'E — Orar · P — Grupo' : 'E — Orar';
      ctx.strokeText(lbl, a.x - cam.x, a.y - cam.y - px - 2);
      ctx.fillText(lbl, a.x - cam.x, a.y - cam.y - px - 2);
    }
  }
}

// estacas de amarração: onde a Corda de Sebastião prende para cruzar fossos
function renderAnchors(cam) {
  const p = world.player;
  const temCorda = hasInstrument(world.flags, 'corda');
  for (const a of world.anchors) {
    const x = a.x - cam.x, y = a.y - cam.y;
    // a estaca de madeira
    ctx.fillStyle = '#4a3420';
    ctx.fillRect(x - 4, y - 24, 8, 26);
    ctx.fillStyle = '#6a4e30';
    ctx.fillRect(x - 4, y - 24, 3, 26);
    // o rolo de corda no topo
    ctx.strokeStyle = '#c8a060';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y - 22, 6, 0, Math.PI * 2);
    ctx.stroke();

    if (temCorda && p.alive && Math.hypot(p.x - a.x, p.y - a.y) < 340) {
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText('R — Corda', x, y - 34);
      ctx.fillStyle = '#e8cf9a';
      ctx.fillText('R — Corda', x, y - 34);
    }
  }
}

// piras de farol: apagadas até o Espelho de Luzia refleti-las de volta à vida
function renderBeacons(cam) {
  const p = world.player;
  for (const b of world.beacons) {
    const x = b.x - cam.x, y = b.y - cam.y;
    const lit = !!world.flags.farois?.[b.key];

    if (b.bell) {
      // o sino de bronze na sua armação de madeira
      ctx.fillStyle = '#4a3420';
      ctx.fillRect(x - 14, y - 34, 4, 36);
      ctx.fillRect(x + 10, y - 34, 4, 36);
      ctx.fillRect(x - 16, y - 38, 32, 5);
      const sway = lit ? Math.sin(elapsed * 6) * 0.18 : 0;
      ctx.save();
      ctx.translate(x, y - 32);
      ctx.rotate(sway);
      ctx.fillStyle = lit ? '#c8963c' : '#6a5a3c';
      ctx.beginPath();
      ctx.moveTo(-8, 14);
      ctx.quadraticCurveTo(-8, -2, 0, -2);
      ctx.quadraticCurveTo(8, -2, 8, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2c18';
      ctx.fillRect(-1.5, 12, 3, 6);
      ctx.restore();
      // rung: ondas sonoras douradas irradiando
      if (lit) {
        ctx.save();
        ctx.strokeStyle = '#f0d060';
        for (let i = 0; i < 2; i++) {
          const ph = (elapsed * 0.9 + i * 0.5) % 1;
          ctx.globalAlpha = 0.5 * (1 - ph);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y - 26, 14 + ph * 34, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    } else {
      // o pedestal de pedra com a taça da pira
      ctx.fillStyle = '#6a6a72';
      ctx.fillRect(x - 5, y - 26, 10, 28);
      ctx.fillStyle = '#8a8a92';
      ctx.fillRect(x - 5, y - 26, 4, 28);
      ctx.fillStyle = '#4a4a52';
      ctx.fillRect(x - 9, y - 30, 18, 6);
    }

    if (lit && !b.bell) {
      // a chama e o halo do farol aceso
      const fl = 0.75 + 0.25 * Math.sin(elapsed * 11) + 0.1 * Math.sin(elapsed * 27);
      const g = ctx.createRadialGradient(x, y - 34, 3, x, y - 34, 70);
      g.addColorStop(0, `rgba(248, 216, 120, ${0.5 * fl})`);
      g.addColorStop(1, 'rgba(248, 216, 120, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - 70, y - 104, 140, 140);
      ctx.fillStyle = '#f8d878';
      ctx.beginPath();
      ctx.ellipse(x, y - 36, 5, 8 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff4c8';
      ctx.beginPath();
      ctx.ellipse(x, y - 34, 2.5, 4 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (!lit && hasInstrument(world.flags, b.inst || 'espelho')
        && p.alive && Math.hypot(p.x - b.x, p.y - b.y) < 200) {
      const label = `R — ${b.label || 'Espelho'}`;
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(label, x, y - 44);
      ctx.fillStyle = '#e8cf9a';
      ctx.fillText(label, x, y - 44);
    }
  }
}

// miragens: o ar treme sobre o chão falso até o Cajado de Antão prová-lo
function renderMirages(cam) {
  const p = world.player;
  for (const mir of world.mirages) {
    if (world.flags.miragens?.[mir.key]) continue;
    const x = mir.x - cam.x, y = mir.y - cam.y;

    // ondas de calor tremulando sobre a miragem
    ctx.save();
    ctx.strokeStyle = '#f0e8c0';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ph = elapsed * 3 + i * 2.1;
      ctx.globalAlpha = 0.25 + 0.2 * Math.sin(ph * 1.7);
      ctx.beginPath();
      const oy = y - 18 - i * 10 + Math.sin(ph) * 3;
      ctx.moveTo(x - 10, oy);
      ctx.quadraticCurveTo(x - 5, oy - 4, x, oy);
      ctx.quadraticCurveTo(x + 5, oy + 4, x + 10, oy);
      ctx.stroke();
    }
    ctx.restore();

    if (hasInstrument(world.flags, mir.inst || 'cajado')
        && p.alive && Math.hypot(p.x - mir.x, p.y - mir.y) < 200) {
      const label = `R — ${mir.label || 'Cajado'}`;
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(label, x, y - 48);
      ctx.fillStyle = '#e8cf9a';
      ctx.fillText(label, x, y - 48);
    }
  }
}

// Marca TODO portal com um limiar luminoso + seta de direção, para que toda
// saída seja visível — inclusive as de volta das catacumbas e das fossas, que
// antes eram piso comum colado na parede. Desenhado depois da escuridão para
// brilhar através dela.
function renderPortals(cam) {
  const map = world.map;
  const p = world.player;
  for (const portal of world.portals) {
    const rx = portal.x * TILE_PX - cam.x;
    const ry = portal.y * TILE_PX - cam.y;
    const rw = portal.w * TILE_PX;
    const rh = portal.h * TILE_PX;
    const cx = rx + rw / 2;
    const cy = ry + rh / 2;

    // portas de casa: só um brilho quente na soleira e o nome quando perto
    if (portal.door) {
      const g = ctx.createLinearGradient(0, ry, 0, ry + rh);
      g.addColorStop(0, 'rgba(248, 216, 140, 0)');
      g.addColorStop(1, `rgba(248, 216, 140, ${0.18 + 0.06 * Math.sin(elapsed * 3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(rx + 4, ry, rw - 8, rh);
      const wx = (portal.x + portal.w / 2) * TILE_PX, wy = (portal.y + portal.h / 2) * TILE_PX;
      if (p.alive && Math.hypot(p.x - wx, p.y - wy) < 110) {
        const name = MAP_DEFS[portal.to]?.name || 'Porta';
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
        ctx.lineWidth = 3;
        const label = portal.locked?.(world.flags) ? `${name} (trancada)` : name;
        const ly = portal.y === 0 || ry < 30 ? cy + rh : cy - rh * 0.9;
        ctx.strokeText(label, cx, ly);
        ctx.fillStyle = '#f0e0b0';
        ctx.fillText(label, cx, ly);
      }
      continue;
    }

    // direção da saída pelo FORMATO do portal: faixa vertical (mais alta que
    // larga) é uma porta lateral (◄►); faixa horizontal, uma porta cima/baixo (▲▼).
    // O sentido é dado pela borda do mapa que aquele eixo encosta.
    const dL = portal.x, dR = map.w - (portal.x + portal.w);
    const dT = portal.y, dB = map.h - (portal.y + portal.h);
    let ax = 0, ay = 0, arrow = '▼';
    if (portal.h >= portal.w) {
      if (dL <= dR) { ax = -1; arrow = '◄'; } else { ax = 1; arrow = '►'; }
    } else {
      if (dT <= dB) { ay = -1; arrow = '▲'; } else { ay = 1; arrow = '▼'; }
    }

    const wcx = (portal.x + portal.w / 2) * TILE_PX;
    const wcy = (portal.y + portal.h / 2) * TILE_PX;
    const near = p.alive && Math.hypot(p.x - wcx, p.y - wcy) < 120;
    const pulse = 0.22 + 0.1 * Math.sin(elapsed * 3);

    ctx.save();
    // limiar luminoso sobre os tiles do portal
    ctx.globalAlpha = near ? 0.5 : pulse;
    ctx.fillStyle = '#f0d060';
    ctx.fillRect(rx, ry, rw, rh);
    ctx.globalAlpha = near ? 0.95 : 0.45 + pulse;
    ctx.strokeStyle = '#f8e8a0';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx + 1, ry + 1, rw - 2, rh - 2);

    // setas deslizando para fora, indicando o sentido da passagem
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#fff4c8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const slide = (elapsed * 36) % 18;
    for (let i = 0; i < 2; i++) {
      const off = i * 12 + slide - 18;
      const bx = cx + ax * off;
      const by = cy + ay * off;
      ctx.beginPath();
      if (ax !== 0) {
        ctx.moveTo(bx - ax * 6, by - 8);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx - ax * 6, by + 8);
      } else {
        ctx.moveTo(bx - 8, by - ay * 6);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + 8, by - ay * 6);
      }
      ctx.stroke();
    }

    // rótulo com o destino, posicionado longe da parede que o portal encosta
    const name = portal.roads ? 'Estradas do Império' : (MAP_DEFS[portal.to]?.name || 'Passagem');
    let lx = cx, ly;
    if (ay < 0) ly = ry + rh + 18;      // saída em cima → rótulo abaixo (dentro da sala)
    else if (ay > 0) ly = ry - 8;        // saída embaixo → rótulo acima
    else ly = cy - 14;                   // saída lateral → rótulo acima do centro
    ctx.globalAlpha = near ? 1 : 0.75;
    ctx.textAlign = 'center';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.strokeStyle = 'rgba(10, 6, 2, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(`${arrow} ${name}`, lx, ly);
    ctx.fillStyle = '#f8e8b0';
    ctx.fillText(`${arrow} ${name}`, lx, ly);
    ctx.restore();
  }
}

// Bússola de saídas: quando um portal está fora de quadro, uma seta na borda
// da tela aponta para ele com o nome do destino — o jogador nunca fica perdido
// sobre por onde sair, mesmo num mapa grande ou escuro.
function renderPortalCompass(cam) {
  // topo com folga para não colidir com as barras do HUD / barra de chefe
  const padX = 34, padTop = 88, padBottom = 34;
  const pulse = 0.7 + 0.2 * Math.sin(elapsed * 4);
  for (const portal of world.portals) {
    if (portal.door) continue; // portas de casa não entram na bússola
    const sx = (portal.x + portal.w / 2) * TILE_PX - cam.x;
    const sy = (portal.y + portal.h / 2) * TILE_PX - cam.y;
    // se o portal aparece na tela, o marcador no chão já basta
    if (sx > 40 && sx < VIEW_W - 40 && sy > 40 && sy < VIEW_H - 40) continue;

    const ex = Math.max(padX, Math.min(VIEW_W - padX, sx));
    const ey = Math.max(padTop, Math.min(VIEW_H - padBottom, sy));
    const ang = Math.atan2(sy - ey, sx - ex);

    ctx.save();
    // disco de contraste + seta dourada apontando para a saída
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(14, 9, 5, 0.85)';
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = pulse;
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-6, -7);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fillStyle = '#f0d060';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 6, 2, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}

// escuridão das profundezas: tocha nas catacumbas, brasa avermelhada nas fossas
function renderDarkness(cam, mode) {
  const p = world.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y - 12;
  const flicker = 6 * Math.sin(elapsed * 9) + 4 * Math.sin(elapsed * 23);
  const dark = mode === 'hell' ? '20, 5, 4' : '4, 3, 8';
  const radius = (mode === 'hell' ? 300 : 240) + raioFarol(p);
  const g = ctx.createRadialGradient(x, y, 60, x, y, radius + flicker);
  g.addColorStop(0, `rgba(${dark}, 0)`);
  g.addColorStop(0.55, `rgba(${dark}, 0.4)`);
  g.addColorStop(1, `rgba(${dark}, ${mode === 'hell' ? 0.82 : 0.93})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// ---------- o epílogo das rosas (D2, GDD Ato III) ----------

// substituído por paginasEpilogo(flags) quando o epílogo começa (Ato IV)
let endingPages = [
  {
    title: 'AS PORTAS',
    lines: [
      'Atrás do último suspiro da Serpente, as grandes Portas rangeram uma última vez',
      '— e fecharam-se para sempre. O poço da praça voltou a dar água limpa.',
    ],
  },
  {
    title: 'SILENA',
    lines: [
      'A cidade inteira desceu ao rio, e Sabra entrou na água primeiro —',
      'princesa e catecúmena. Onde se sorteava o tributo, plantou-se um jardim.',
    ],
  },
  {
    title: 'NICOMÉDIA',
    lines: [
      'Jorge partiu sabendo. Diante do imperador recusou o último edito,',
      'e ao ferro respondeu com o nome que a sombra pedira: Geórgios.',
      'Recebeu a coroa que púrpura nenhuma compra.',
    ],
  },
  {
    title: 'A LENDA ÁUREA',
    rose: true,
    lines: ['Onde seu sangue caiu, floresceu uma rosa.'],
    credits: [
      'Jorge e o Dragão — um conto da Legenda Áurea e das hagiografias',
      'arte: Ninja Adventure Pack (CC0) · feito em JavaScript puro',
      'FIM',
    ],
  },
];

// a rosa que floresce onde o sangue cai — desenhada, não carregada
function renderRose(cx, cy, s) {
  // caule e folhas
  ctx.strokeStyle = '#3a6a30';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 70 * s);
  ctx.quadraticCurveTo(cx - 8 * s, cy + 30 * s, cx, cy);
  ctx.stroke();
  ctx.fillStyle = '#3a6a30';
  ctx.beginPath();
  ctx.ellipse(cx - 12 * s, cy + 40 * s, 12 * s, 5 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 11 * s, cy + 52 * s, 11 * s, 5 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // pétalas em rosácea, de fora para dentro
  for (let ring = 2; ring >= 0; ring--) {
    const r = (8 + ring * 7) * s;
    const n = 5 + ring * 2;
    ctx.fillStyle = ['#d83648', '#a81e30', '#7c1424'][ring];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.5;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.62, r * 0.42, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#e84a5c';
  ctx.beginPath();
  ctx.arc(cx, cy, 6 * s, 0, Math.PI * 2);
  ctx.fill();
}

function renderEnding() {
  ctx.fillStyle = '#0c0a08';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pg = endingPages[endPage];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c860';
  ctx.globalAlpha = 0.5;
  ctx.fillRect(VIEW_W / 2 - 160, 96, 320, 1);
  ctx.globalAlpha = 1;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(pg.title, VIEW_W / 2, 138);
  if (pg.rose) renderRose(VIEW_W / 2, 230, 1.4);
  ctx.fillStyle = '#d8ccaa';
  ctx.font = 'italic 17px Georgia, serif';
  const y0 = pg.rose ? 348 : 216;
  pg.lines.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2, y0 + i * 30));
  if (pg.credits) {
    ctx.fillStyle = '#9a8a62';
    ctx.font = '14px Georgia, serif';
    pg.credits.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2, 404 + i * 24));
  }
  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#f0e0b0';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(
    endPage < endingPages.length - 1 ? 'E — continuar' : 'E — voltar a Silena',
    VIEW_W / 2, 486
  );
  ctx.restore();
}

// tela de título
// o letreiro de capítulo: linhas que surgem uma a uma no escuro
function renderCard(lines, t, hold) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'italic 20px Georgia, serif';
  const y0 = VIEW_H / 2 - (lines.length - 1) * 16;
  lines.forEach((ln, i) => {
    const a = Math.max(0, Math.min(1, (t - i * 0.7) / 0.6)) * Math.min(1, (hold - t) / 0.4);
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#e8dcb8';
    ctx.fillText(ln, VIEW_W / 2, y0 + i * 32);
  });
  ctx.globalAlpha = Math.min(1, Math.max(0, t - 1.5)) * 0.6;
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = '#9a8a62';
  ctx.fillText('E — continuar', VIEW_W / 2, VIEW_H - 40);
  ctx.restore();
}

function renderTitleScreen() {
  ctx.fillStyle = '#0c0a08';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.textAlign = 'center';
  // a cruz atrás do título
  ctx.globalAlpha = 0.12 + 0.03 * Math.sin(elapsed * 1.5);
  ctx.fillStyle = '#e8c860';
  ctx.fillRect(VIEW_W / 2 - 22, 60, 44, 300);
  ctx.fillRect(VIEW_W / 2 - 100, 130, 200, 44);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#8a7442';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('Capadócia, século III', VIEW_W / 2, 150);
  ctx.fillStyle = '#e8c860';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('A LENDA ÁUREA', VIEW_W / 2, 205);
  ctx.fillStyle = '#d8ccaa';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('Jorge e o Dragão', VIEW_W / 2, 240);

  const pulse = 0.55 + 0.45 * Math.sin(elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#f0e0b0';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(saved ? 'ENTER — continuar a jornada' : 'ENTER — começar a jornada', VIEW_W / 2, 330);
  ctx.globalAlpha = 1;
  if (!saved) {
    ctx.fillStyle = '#9a8a62';
    ctx.font = 'italic 13px Georgia, serif';
    ctx.fillText('ESC — pular o prólogo', VIEW_W / 2, 356);
  }

  ctx.fillStyle = '#9a8a62';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('WASD mover · J espada · K lança · ESPAÇO esquiva · L fúria · 1-7 milagres', VIEW_W / 2, 400);
  ctx.fillText('E falar/orar · Q poção · R instrumento · T grupo · P no altar · I bolsa · N diário', VIEW_W / 2, 422);
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  elapsed += dt;
  locTime = Math.max(0, locTime - dt);
  window.gameState = gameState; // exposto para testes automatizados

  // o epílogo das rosas: páginas de narração até os créditos
  if (gameState === 'ending') {
    updateMusic();
    setMood('peace');
    if (input.wasPressed('interact') || input.wasPressed('attack')) {
      endPage++;
      if (endPage >= endingPages.length) {
        // pós-jogo: Silena batizada espera o cavaleiro (de novo armado)
        world.flags.desarmado = false;
        gameState = 'play';
        enterMap('silena', 22, 14);
        saveGame(world);
        world.fx.text(world.player.x, world.player.y - 60, 'Silena, livre — e a lenda continua.', '#f8d860');
      }
    }
    if (gameState === 'ending') renderEnding();
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (gameState === 'title') {
    if (input.wasPressed('interact')) {
      gameState = 'play';
      locTime = 3.5;
    } else if (!saved && input.wasPressed('inventory')) {
      skipPrologue();
      gameState = 'play';
      locTime = 3.5;
    }
    renderTitleScreen();
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  const player = world.player;

  // --- trilha sonora: chefe por perto manda na música ---
  updateMusic();
  if (input.wasPressed('mute')) {
    const m = toggleMute();
    world.fx.text(player.x, player.y - 60, m ? 'Silêncio' : 'Música', '#c0b090');
  }
  const bossNear = world.enemies.some(
    (e) => e.isBoss && e.alive && Math.hypot(e.x - player.x, e.y - player.y) < 620
  );
  setMood(bossNear ? 'boss' : (MAP_DEFS[world.mapId].mood || 'peace'));

  // --- update ---
  if (dlg) {
    // falas com máquina de escrever, respostas de Jorge e escolhas (dialogue.js)
    dlg.update(dt, input);
    if (dlg.done) finishDialogue(dlg);
  } else if (journalOpen) {
    // o diário: o mundo congela enquanto Jorge lê
    if (input.wasPressed('journal') || input.wasPressed('inventory')) journalOpen = false;
    if (input.wasPressed('up')) journalSel = Math.max(0, journalSel - 1);
    if (input.wasPressed('down')) journalSel++;
  } else if (trans) {
    // transição de mapa: o jogo congela enquanto escurece e clareia;
    // a troca acontece no ponto mais escuro, então o corte não aparece.
    // Viagem de capítulo: no escuro fica um letreiro (E adianta)
    trans.t += dt;
    const hold = trans.card ? CARD_HOLD : 0;
    if (hold && trans.t > FADE + 0.8 && trans.t < FADE + hold && input.wasPressed('interact')) trans.t = FADE + hold;
    if (!trans.swapped && trans.t >= FADE) {
      enterMap(trans.to, trans.tx, trans.ty);
      trans.swapped = true;
    }
    if (trans.t >= FADE * 2 + hold) trans = null;
  } else if (roads) {
    // tela de viagem aberta: o mundo congela
    if (input.wasPressed('inventory')) roads = null;
    else {
      if (input.wasPressed('left') || input.wasPressed('up')) roads.move(-1);
      if (input.wasPressed('right') || input.wasPressed('down')) roads.move(1);
      if (input.wasPressed('interact')) {
        let dest = roads.confirm(world.flags);
        // um Cavaleiro do Apocalipse embosca a primeira ida a cada destino
        const amb = dest && AMBUSHES[dest.to];
        if (amb && !world.flags.cavaleiros?.[amb.need]) dest = amb;
        if (dest) {
          viajar(world);
          trans = { t: 0, to: dest.to, tx: dest.tx, ty: dest.ty, swapped: false };
          roads = null;
        }
      }
    }
  } else if (shop) {
    // loja aberta: o mundo congela como no inventário
    if (input.wasPressed('inventory')) shop = null;
    else {
      if (input.wasPressed('left')) shop.setTab(shop.tab - 1, player);
      if (input.wasPressed('right')) shop.setTab(shop.tab + 1, player);
      if (input.wasPressed('up')) shop.move(-1, player);
      if (input.wasPressed('down')) shop.move(1, player);
      if (input.wasPressed('interact')) shop.confirm(player, world);
    }
  } else if (invOpen) {
    // inventário aberto: navegação da bolsa
    if (input.wasPressed('inventory')) invOpen = false;
    const n = player.inventory.length;
    if (n > 0) {
      if (input.wasPressed('up')) invSel = (invSel + n - 1) % n;
      if (input.wasPressed('down')) invSel = (invSel + 1) % n;
      if (input.wasPressed('interact')) {
        player.equipItem(invSel, world);
        invSel = Math.min(invSel, Math.max(0, player.inventory.length - 1));
      }
      if (input.wasPressed('heavy')) {
        player.inventory.splice(invSel, 1);
        invSel = Math.min(invSel, Math.max(0, player.inventory.length - 1));
      }
    }
  } else {
    if (input.wasPressed('inventory') && player.alive) {
      invOpen = true;
      invSel = 0;
    }
    if (input.wasPressed('journal') && player.alive) {
      journalOpen = true;
      journalSel = 0;
    }
    player.update(dt, world);
    world.party.update(dt, world);
    world.puzzle?.update(dt, world);
    world.rule?.update(dt, world);
    if (player.alive && player.state === 'normal' && input.wasPressed('interact')) tryInteract();
    if (player.alive && input.wasPressed('party')) openPartyMenu();
    if (player.alive && player.state === 'normal' && input.wasPressed('tool')) world.party.useTool(world);
    // Q com companheiro caído por perto: a poção vai para ele
    if (input.wasPressed('potion') && !world.party.tryPotionRevive(world)) player.usePotion(world);
    angel.update(dt, world);
    // F8: o relógio do dia e a montaria
    avancarRelogio(world, dt, MAP_DEFS[world.mapId]);
    if (input.wasPressed('mount')) alternarMontaria(world, MAP_DEFS[world.mapId]);
    // o torpor da Preguiça congela os possessos; a guarnição da Ira dorme
    const edt = world.rule ? world.rule.enemyDt(dt) : dt;
    for (const e of world.enemies) {
      if (e.dormant && (e.hp < e.hpMax || !e.alive)) e.dormant = false;
      if (e.dormant) continue;
      e.update(edt, world);
    }
    for (const p of world.projectiles) p.update(dt, world);
    world.projectiles = world.projectiles.filter((p) => !p.dead);
    for (const s of world.spells) s.update(dt, world);
    world.spells = world.spells.filter((s) => !s.dead);
    for (const g of world.groundItems) g.update(dt, world);
    world.groundItems = world.groundItems.filter((g) => !g.dead);
    world.fx.update(dt);
    if (player.alive) checkPortals();
    // a viagem de capítulo do Prólogo, armada pelo fim de uma conversa
    if (world.pendingTravel && !trans && !dlg) {
      const pt = world.pendingTravel;
      world.pendingTravel = null;
      trans = { t: 0, to: pt.to, tx: pt.tx, ty: pt.ty, swapped: false, card: pt.card };
    }
    // o treino no pátio de Nicomédia: três bonecos no chão
    const mdef = MAP_DEFS[world.mapId];
    if (mdef.dummies && !world.flags.prolTreino && !world.enemies.some((e) => e.isDummy && e.alive)) {
      world.flags.prolTreino = true;
      world.fx.text(player.x, player.y - 70, 'Demétrio: "Ainda és o melhor. Vamos à fonte, o pregoeiro chegou."', '#e8d8a0');
    }
    // uma cena pendente (chefe vencido, besta domada) abre assim que possível
    if (world.pendingDialogue && !trans && player.alive) {
      const pd = world.pendingDialogue;
      world.pendingDialogue = null;
      startScene(pd);
    }
    camera.follow(player.x, player.y, dt, world.map);

    // a vitória final abre caminho para o epílogo (armada em SerpenteFinal)
    if (world.endingT > 0) {
      world.endingT -= dt;
      if (world.endingT <= 0) {
        world.endingT = 0;
        if (!world.flags.paixaoFeita) {
          // a Serpente caiu, mas a história de Jorge termina em Nicomédia (Ato IV)
          viagemPaixao(world);
        } else {
          endPage = 0;
          endingPages = paginasEpilogo(world.flags);
          gameState = 'ending';
          sfx('level');
        }
      }
    }

    if (!player.alive) {
      deathTime += dt;
      // a morte preserva a jornada (nível, ouro, itens), mas o mal renasce
      // no poço quem devolve Jorge é a regra do andar, com a jornada guardada
      if (input.wasPressed('interact') && !world.flags.pocoGuarda) fullReset(serializeWorld(world));
    }
  }

  // --- render ---
  quests.update(dt, world);
  const shake = invOpen || dlg || shop || roads || journalOpen ? 0 : world.fx.shake;
  const cam = {
    x: camera.x + (Math.random() - 0.5) * shake,
    y: camera.y + (Math.random() - 0.5) * shake,
  };

  ctx.fillStyle = '#12100d';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  renderMap(cam);
  renderAltars(cam);
  renderAnchors(cam);
  renderBeacons(cam);
  renderMirages(cam);
  world.puzzle?.render(ctx, cam, world, elapsed);
  world.rule?.render(ctx, cam, world, elapsed);
  for (const g of world.groundItems) g.render(ctx, cam);

  // entidades e cenografia ordenadas por Y (quem está mais ao sul desenha por cima)
  const entities = [
    ...world.enemies.filter((e) => e.alive), ...world.npcs.filter((n) => n.visible(world.flags)),
    ...world.props, world.player, ...world.party.entities(),
  ];
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) {
    if (e instanceof Npc) e.render(ctx, cam, world, elapsed);
    else e.render(ctx, cam);
  }

  for (const p of world.projectiles) p.render(ctx, cam);
  for (const s of world.spells) s.render(ctx, cam);
  world.fx.render(ctx, cam);
  world.fx.renderTexts(ctx, cam);

  const darkMode = MAP_DEFS[world.mapId].dark;
  if (darkMode) renderDarkness(cam, darkMode);
  else if (aoArLivre(MAP_DEFS[world.mapId], world.mapId)) renderNoite(ctx, cam, world, VIEW_W, VIEW_H);

  // o anjo é uma luz: desenhado por cima da escuridão
  angel.render(ctx, cam, world);

  // marcadores de portal por cima da escuridão: exits sempre visíveis
  renderPortals(cam);
  // bússola de borda para as saídas fora de quadro
  renderPortalCompass(cam);

  // clarão da Luz que Cega
  if (world.fx.whiteFlash > 0) {
    ctx.fillStyle = `rgba(248, 244, 216, ${Math.min(0.85, world.fx.whiteFlash * 2)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  renderHud(ctx, world.player, world, elapsed);
  renderRelogio(ctx, world, VIEW_W, VIEW_H, MAP_DEFS[world.mapId]);
  renderPartyHud(ctx, world.party);
  world.rule?.renderHud(ctx, world);
  renderMiracles(ctx, world.player, world, MIRACLES);
  const boss = world.enemies.find((e) => e.isBoss && e.alive);
  if (boss && Math.hypot(boss.x - world.player.x, boss.y - world.player.y) < 620) {
    renderBossBar(ctx, boss);
  }
  renderLocation(ctx, locName, locTime);
  if (world.total > 0 && world.kills >= world.total) renderVictory(ctx, elapsed);
  if (!world.player.alive) renderDeath(ctx, deathTime);
  if (invOpen) renderInventory(ctx, world.player, invSel, world.flags);
  if (shop) renderShop(ctx, shop, world.player);
  if (roads) renderRoads(ctx, roads, world.flags, elapsed);
  if (journalOpen) {
    const n = renderJournal(ctx, world.flags, journalSel);
    journalSel = Math.min(journalSel, Math.max(0, n - 1));
  }
  if (!dlg && !shop && !invOpen && !journalOpen) renderQuestNotice(ctx, quests);
  if (dlg?.backdrop) renderIcon(ctx, dlg.backdrop, elapsed);
  if (dlg) renderDialogueBox(ctx, dlg);

  // fade da transição de mapa, por cima de tudo (escurece → troca → clareia)
  if (trans) {
    const hold = trans.card ? CARD_HOLD : 0;
    const a = trans.t < FADE ? trans.t / FADE
      : trans.t < FADE + hold ? 1 : 1 - (trans.t - FADE - hold) / FADE;
    ctx.fillStyle = `rgba(8, 6, 4, ${Math.max(0, Math.min(1, a))})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (trans.card && trans.t >= FADE && trans.t < FADE + hold) renderCard(trans.card, trans.t - FADE, hold);
  }

  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
