// Sprites e tiles: recortados do Ninja Adventure Pack (CC0, Pixel-boy).
// O que o pack não cobre (lava, paredes das fossas, escada) é gerado por código.

import { TILE, T } from './constants.js';
import { images } from './assets.js';

// ---------- utilitários ----------

// RNG determinístico para texturas consistentes entre sessões
function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w = TILE, h = TILE) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// recorta uma região do tileset (em coordenadas de tile 16px)
function cut(tx, ty, tw = 1, th = 1) {
  const c = makeCanvas(tw * TILE, th * TILE);
  c.getContext('2d').drawImage(
    images.tileset,
    tx * TILE, ty * TILE, tw * TILE, th * TILE,
    0, 0, tw * TILE, th * TILE
  );
  return c;
}

// Converte um grid de caracteres numa imagem (ainda usado pelos ícones de equipamento)
export function makeSprite(rows, palette) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

// ---------- personagens e monstros (sheets 4 direções) ----------

// sheets do pack: 4 colunas = [baixo, cima, esquerda, direita], linhas = frames
const DIR_COLS = { down: 0, up: 1, left: 2, right: 3 };

function sheetDirs(img, frames = 4) {
  const out = {};
  for (const [dir, col] of Object.entries(DIR_COLS)) {
    out[dir] = [];
    for (let f = 0; f < frames; f++) {
      const c = makeCanvas(TILE, TILE);
      c.getContext('2d').drawImage(img, col * TILE, f * TILE, TILE, TILE, 0, 0, TILE, TILE);
      out[dir].push(c);
    }
  }
  return out;
}

let playerCache = null;
export function buildPlayerSprites() {
  if (!playerCache) playerCache = sheetDirs(images.jorge);
  return playerCache;
}

let enemyCache = null;
export function buildEnemySprites() {
  if (!enemyCache) {
    enemyCache = {
      imundo: sheetDirs(images.imundo),
      serpe: sheetDirs(images.serpe),
      golgor: sheetDirs(images.golgor),
      amon: sheetDirs(images.amon),
      invejoso: sheetDirs(images.invejoso),
      leviata: sheetDirs(images.leviata),
      possesso: sheetDirs(images.possesso),
      belzebu: sheetDirs(images.belzebu),
      mamon: sheetDirs(images.mamon),
      asmodeu: sheetDirs(images.asmodeu),
      belfegor: sheetDirs(images.belfegor),
    };
  }
  return enemyCache;
}

let dragonCache = null;
export function buildDragonSprites() {
  if (!dragonCache) dragonCache = sheetDirs(images.dragao);
  return dragonCache;
}

// ---------- variações de NPC por recoloração ----------
// O pack traz poucos aldeões; para o elenco de Silena cada pessoa ganha uma
// variação de cor própria. Nome no formato 'base:matiz:luz' (ex.: 'mira:140:-8'):
// gira o matiz das roupas e do cabelo em graus e soma luz (-40..40), poupando a
// pele e os contornos para que ninguém fique com o rosto verde.

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}

function isSkin(h, s, l) {
  return h >= 8 && h <= 42 && s >= 0.25 && l >= 0.55 && l <= 0.9;
}

function recolor(img, hue, light) {
  const c = makeCanvas(img.width, img.height);
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    if (l < 0.16 || isSkin(h, s, l)) continue; // contorno e pele ficam
    const nl = Math.max(0, Math.min(1, l + light / 100));
    const [r, g, b] = s < 0.08 ? [nl * 255, nl * 255, nl * 255] : hslToRgb(h + hue, s, nl);
    px[i] = r; px[i + 1] = g; px[i + 2] = b;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

const npcCache = {};
export function npcSprite(name) {
  if (!npcCache[name]) {
    const [base, hue, light] = name.split(':');
    const img = hue === undefined ? images[base] : recolor(images[base], +hue || 0, +light || 0);
    npcCache[name] = sheetDirs(img);
  }
  return npcCache[name];
}

// ---------- objetos do cenário (recortes com transparência) ----------

let objectCache = null;
export function buildObjects() {
  if (!objectCache) {
    objectCache = {
      tree: cut(11, 8, 2, 2),        // árvore frondosa
      morta: cut(0, 28, 2, 2),       // árvore queimada do pântano
      boulder: cut(12, 10, 2, 2),    // rochedo
      houseThatch: cut(0, 0, 4, 3),  // casa de sapê
      houseCream: cut(4, 0, 4, 3),   // casa caiada
      cross: cut(8, 7, 1, 1),        // cruz de madeira (altar)
      grave: cut(9, 7, 1, 1),        // lápide
      lantern: cut(11, 27, 1, 2),    // lanterna de pedra
      // Fase 1: a casa de telha vermelha (palácio) e a mobília dos interiores
      houseRed: cut(12, 0, 4, 3),
      urn: cut(3, 4),                // a urna de barro do sorteio
      column: cut(4, 4, 1, 2),       // coluna do templo
      bed: cut(8, 6),
      barrel: cut(2, 6),
      pot: cut(1, 6),
      crate: cut(11, 3),
      chest: cut(11, 4),
      shelf: cut(16, 7),
      rack: cut(14, 5, 2, 1),        // armeiro com espada
      bucket: cut(13, 3),
      bookcase: cut(10, 37, 1, 2),
      bookcase2: cut(12, 37, 1, 2),
      drawers: cut(4, 38, 2, 1),
      table: cut(18, 38, 2, 1),
      stool: cut(16, 38),
      jar: cut(2, 38),
      planter: cut(1, 38),
    };
  }
  return objectCache;
}

export function buildAltarSprite() {
  return buildObjects().cross;
}

// ---------- FX em sprite (5 frames de 32px) ----------

let fxCache = null;
export function buildFxFrames() {
  if (!fxCache) {
    const slice = (img) => {
      const frames = [];
      for (let i = 0; i < 5; i++) {
        const c = makeCanvas(32, 32);
        c.getContext('2d').drawImage(img, i * 32, 0, 32, 32, 0, 0, 32, 32);
        frames.push(c);
      }
      return frames;
    };
    fxCache = {
      slash: slice(images.fxSlash),
      heavy: slice(images.fxHeavy),
      hit: slice(images.fxHit),
    };
  }
  return fxCache;
}

// ---------- tiles ----------

// tiles vindos do tileset (variações escolhidas por posição no mapa)
const SHEET_TILES = {
  [T.GRASS]: [[19, 17], [14, 16]],
  [T.PATH]: [[9, 32]],
  [T.SAND]: [[23, 12]],
  [T.MUD]: [[21, 16], [26, 16]],
  [T.STONE]: [[17, 33], [16, 31]],
  [T.HELLFLOOR]: [[3, 33], [2, 31]],
  [T.ENVYFLOOR]: [[24, 33], [23, 31]],
  [T.FEASTFLOOR]: [[20, 11]],
  [T.GATE]: [[16, 37]],
};

// flores brancas compostas sobre a grama
function flowerTile() {
  const c = cut(19, 17);
  c.getContext('2d').drawImage(cut(1, 8), 0, 0);
  return c;
}

function tintedWater(green) {
  // água do lago; para o veneno, tinge de verde
  const frames = [];
  for (const [tx, ty] of [[23, 6], [23, 7]]) {
    const c = cut(tx, ty);
    if (green) {
      const ctx = c.getContext('2d');
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(70, 130, 30, 0.55)';
      ctx.fillRect(0, 0, TILE, TILE);
    }
    frames.push(c);
  }
  return frames;
}

// o Cordeiro Guardião: o cão do pack alvejado como um cordeiro (2 frames)
let cordeiroCache = null;
export function buildCordeiro() {
  if (!cordeiroCache) {
    cordeiroCache = [0, 1].map((i) => {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      ctx.filter = 'saturate(0.15) brightness(1.75)';
      ctx.drawImage(images.cordeiro, i * TILE, 0, TILE, TILE, 0, 0, TILE, TILE);
      return c;
    });
  }
  return cordeiroCache;
}

// piso da Luxúria: pedra clara coberta de pétalas
function roseTiles() {
  return [[3, 5, 11, 9], [8, 12, 2, 4]].map((pts) => {
    const c = cut(16, 31);
    const ctx = c.getContext('2d');
    for (let i = 0; i < pts.length; i += 2) {
      ctx.fillStyle = '#e06880';
      ctx.fillRect(pts[i], pts[i + 1], 2, 1);
      ctx.fillStyle = '#f0a0b0';
      ctx.fillRect(pts[i] + 1, pts[i + 1] + 1, 1, 1);
    }
    return c;
  });
}

// piso da Preguiça: pedra tomada de musgo e poeira
function slothTiles() {
  return [[2, 4, 10, 11, 6, 13], [12, 3, 4, 9]].map((pts) => {
    const c = cut(17, 33);
    const ctx = c.getContext('2d');
    for (let i = 0; i < pts.length; i += 2) {
      ctx.fillStyle = '#6a7458';
      ctx.fillRect(pts[i], pts[i + 1], 3, 2);
      ctx.fillStyle = '#7e8868';
      ctx.fillRect(pts[i] + 1, pts[i + 1], 1, 1);
    }
    return c;
  });
}

// piso da Avareza: pedra clara com moedas perdidas
function treasureTiles() {
  const plain = cut(16, 31);
  const coined = [[3, 7], [8, 2]].map(([ox, oy]) => {
    const c = cut(17, 33);
    c.getContext('2d').drawImage(images.coin, ox, oy);
    return c;
  });
  return [plain, ...coined];
}

function bonesTiles() {
  // ossadas compostas sobre o piso de pedra
  const skull = cut(2, 17);
  const bone = cut(3, 17);
  return [skull, bone].map((overlay) => {
    const c = cut(17, 33);
    c.getContext('2d').drawImage(overlay, 0, 0);
    return c;
  });
}

// -- procedurais que o pack não cobre --

function tileCatacombWall() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#32323a';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#26262c';
  for (let y = 0; y < TILE; y += 4) {
    ctx.fillRect(0, y, TILE, 1);
    for (let x = (y / 4) % 2 === 0 ? 4 : 8; x < TILE; x += 8) {
      ctx.fillRect(x, y, 1, 4);
    }
  }
  ctx.fillStyle = '#3e3e48';
  ctx.fillRect(2, 2, 2, 1);
  ctx.fillRect(10, 9, 2, 1);
  return c;
}

function tileHellWall() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#42262a';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#301a1e';
  for (let y = 0; y < TILE; y += 4) {
    ctx.fillRect(0, y, TILE, 1);
    for (let x = (y / 4) % 2 === 0 ? 4 : 8; x < TILE; x += 8) {
      ctx.fillRect(x, y, 1, 4);
    }
  }
  ctx.fillStyle = '#582e30';
  ctx.fillRect(3, 6, 2, 1);
  ctx.fillRect(11, 13, 2, 1);
  return c;
}

function tileLava(phase) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a83c10';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#d86018';
  const off = phase === 0 ? 0 : 3;
  for (let y = 1; y < TILE; y += 4) {
    ctx.fillRect((2 + off) % TILE, y, 4, 2);
    ctx.fillRect((10 + off) % TILE, y + 2, 3, 1);
  }
  ctx.fillStyle = '#f8a838';
  ctx.fillRect((5 + off) % TILE, 5, 2, 1);
  ctx.fillRect((12 + off) % TILE, 11, 2, 1);
  return c;
}

function tileStairs() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1a1214';
  ctx.fillRect(0, 0, TILE, TILE);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = ['#5a5a58', '#4a4a48', '#3a3a38', '#2a2a28'][i];
    ctx.fillRect(2, 2 + i * 3, 12, 3);
  }
  return c;
}

// parede caiada dos interiores: reboco claro com rodapé de madeira
function tileInteriorWall() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d8c8a4';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#c4b28a';
  ctx.fillRect(0, 4, TILE, 1);
  ctx.fillRect(0, 9, TILE, 1);
  ctx.fillStyle = '#7a5434';
  ctx.fillRect(0, 12, TILE, 4);
  ctx.fillStyle = '#5a3c24';
  ctx.fillRect(0, 15, TILE, 1);
  return c;
}

// assoalho de tábuas: três tábuas por tile, juntas desencontradas
function tileWood(v) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  const tones = v ? ['#a8743e', '#9c6a38', '#b07a42'] : ['#9c6a38', '#b07a42', '#a8743e'];
  for (let i = 0; i < 3; i++) {
    const y = i * 5 + (i === 2 ? 1 : 0);
    const h = i === 2 ? 5 : 5;
    ctx.fillStyle = tones[i];
    ctx.fillRect(0, y, TILE, h);
    ctx.fillStyle = '#c48c50';
    ctx.fillRect(0, y, TILE, 1);
    ctx.fillStyle = '#6e4626';
    ctx.fillRect(0, y + h - 1, TILE, 1);
    const jx = (i * 6 + v * 5) % 14 + 1;
    ctx.fillRect(jx, y, 1, h);
  }
  ctx.fillStyle = '#6e4626';
  ctx.fillRect(0, 10, TILE, 1);
  return c;
}

// lajota clara de palácio e templo: quatro placas por tile
function tilePlaster(v) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = v ? '#e2d4b2' : '#ddceaa';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#f0e6cc';
  ctx.fillRect(0, 0, TILE, 1);
  ctx.fillRect(0, 0, 1, TILE);
  ctx.fillRect(8, 0, 1, TILE);
  ctx.fillRect(0, 8, TILE, 1);
  ctx.fillStyle = '#b8a682';
  ctx.fillRect(7, 0, 1, TILE);
  ctx.fillRect(15, 0, 1, TILE);
  ctx.fillRect(0, 7, TILE, 1);
  ctx.fillRect(0, 15, TILE, 1);
  if (v) { ctx.fillStyle = '#cbbb96'; ctx.fillRect(3, 11, 2, 1); ctx.fillRect(11, 3, 1, 2); }
  return c;
}

// bloco de pedra que se empurra: faces chanfradas e uma cruz gravada
function tileBlock() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3a3634';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#8a847a';
  ctx.fillRect(1, 1, 14, 13);
  ctx.fillStyle = '#a8a294';
  ctx.fillRect(1, 1, 14, 2);
  ctx.fillRect(1, 1, 2, 13);
  ctx.fillStyle = '#5e5a52';
  ctx.fillRect(1, 12, 14, 2);
  ctx.fillStyle = '#4a463e';
  ctx.fillRect(7, 4, 2, 7);
  ctx.fillRect(5, 6, 6, 2);
  return c;
}

// porta lacrada: lajes escuras com um selo dourado no centro
function tileSeal() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2a2420';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#5a4c3e';
  ctx.fillRect(1, 0, 6, TILE);
  ctx.fillRect(9, 0, 6, TILE);
  ctx.fillStyle = '#c89a3c';
  ctx.fillRect(6, 6, 4, 4);
  ctx.fillStyle = '#f0d060';
  ctx.fillRect(7, 7, 2, 2);
  return c;
}

// muro rachado: pedra de catacumba com uma fenda em raio
function tileCrack() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4a4038';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#6e6254';
  ctx.fillRect(0, 0, 7, 7); ctx.fillRect(9, 0, 7, 7);
  ctx.fillRect(0, 9, 4, 7); ctx.fillRect(6, 9, 10, 7);
  ctx.fillStyle = '#1a1410';
  for (const [x, y] of [[8, 0], [8, 1], [7, 2], [7, 3], [8, 4], [9, 5], [8, 6], [7, 7], [6, 8], [7, 9], [8, 10], [8, 11], [9, 12], [10, 13], [9, 14], [9, 15], [5, 8], [4, 9]]) ctx.fillRect(x, y, 1, 1);
  return c;
}

// bloco pesado: granito escuro preso com cintas de ferro
function tileHeavy() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#26221e';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#5a544a';
  ctx.fillRect(1, 1, 14, 13);
  ctx.fillStyle = '#3e3a34';
  ctx.fillRect(1, 4, 14, 2); ctx.fillRect(1, 10, 14, 2);
  ctx.fillStyle = '#8a7a60';
  ctx.fillRect(2, 4, 1, 2); ctx.fillRect(13, 4, 1, 2);
  ctx.fillRect(2, 10, 1, 2); ctx.fillRect(13, 10, 1, 2);
  return c;
}

// selo escrito: laje violeta coberta de letras que brilham
function tileRune() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#241c2e';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#3e3050';
  ctx.fillRect(1, 1, 14, 14);
  ctx.fillStyle = '#b898f0';
  for (const [x, y, w, h] of [[3, 3, 3, 1], [4, 3, 1, 4], [9, 3, 4, 1], [11, 3, 1, 3], [3, 9, 1, 4], [3, 11, 3, 1], [9, 9, 3, 3], [10, 10, 1, 1]]) ctx.fillRect(x, y, w, h);
  return c;
}

// abismo: negro com bordas de rocha que somem no fundo
function tileChasm() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#050304';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#140c0a';
  ctx.fillRect(0, 0, TILE, 2);
  ctx.fillStyle = '#0c0706';
  ctx.fillRect(0, 2, TILE, 2);
  ctx.fillStyle = '#2a1a10';
  for (const [x, y] of [[3, 7], [11, 10], [6, 13]]) ctx.fillRect(x, y, 1, 1);
  return c;
}

// ponte de tábuas sobre o abismo, presa por cordas
function tileBridge() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#050304';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#7a5630';
  for (let y = 1; y < TILE; y += 4) ctx.fillRect(2, y, 12, 3);
  ctx.fillStyle = '#4e3418';
  for (let y = 1; y < TILE; y += 4) ctx.fillRect(2, y + 2, 12, 1);
  ctx.fillStyle = '#c8b080';
  ctx.fillRect(1, 0, 1, TILE);
  ctx.fillRect(14, 0, 1, TILE);
  return c;
}

// pétalas de rosa caídas sobre a pedra rosada
function tilePetals(v) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = v ? '#6a3a44' : '#6e3c48';
  ctx.fillRect(0, 0, TILE, TILE);
  const pts = v ? [[2, 3], [9, 2], [5, 8], [12, 7], [3, 12], [10, 13], [7, 5]]
    : [[4, 2], [11, 4], [2, 9], [8, 10], [13, 12], [6, 14], [9, 6]];
  for (const [x, y] of pts) {
    ctx.fillStyle = '#e06a8a';
    ctx.fillRect(x, y, 2, 1);
    ctx.fillStyle = '#f8a0b8';
    ctx.fillRect(x, y + 1, 1, 1);
  }
  return c;
}

// pedra adormecida: granito musgoso com um olho fechado gravado
function tileSleep() {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24302a';
  ctx.fillRect(0, 0, TILE, TILE);
  ctx.fillStyle = '#5e6e5e';
  ctx.fillRect(1, 1, 14, 13);
  ctx.fillStyle = '#7a8a6a';
  ctx.fillRect(1, 1, 14, 2);
  ctx.fillStyle = '#3e5a3a';
  ctx.fillRect(1, 11, 5, 3); ctx.fillRect(10, 2, 4, 2);
  ctx.fillStyle = '#2a3428';
  ctx.fillRect(4, 7, 8, 1);
  ctx.fillRect(5, 8, 1, 1); ctx.fillRect(10, 8, 1, 1);
  return c;
}

// Retorna { [tipoDeTile]: [frames...] } — a maioria tem 1+ variações, líquidos têm 2 fases.
export function buildTiles() {
  const tiles = {};
  for (const [type, coords] of Object.entries(SHEET_TILES)) {
    tiles[type] = coords.map(([tx, ty]) => cut(tx, ty));
  }
  tiles[T.FLOWER] = [flowerTile()];
  tiles[T.TREASURE] = treasureTiles();
  tiles[T.ROSEFLOOR] = roseTiles();
  tiles[T.SLOTHFLOOR] = slothTiles();
  tiles[T.WATER] = tintedWater(false);
  tiles[T.POISON] = tintedWater(true);
  tiles[T.BONES] = bonesTiles();
  tiles[T.CWALL] = [tileCatacombWall()];
  tiles[T.HELLWALL] = [tileHellWall()];
  tiles[T.LAVA] = [tileLava(0), tileLava(1)];
  tiles[T.STAIRS] = [tileStairs()];
  tiles[T.WOOD] = [tileWood(0), tileWood(1)];
  tiles[T.PLASTER] = [tilePlaster(0), tilePlaster(1)];
  tiles[T.IWALL] = [tileInteriorWall()];
  tiles[T.BLOCK] = [tileBlock()];
  tiles[T.SEAL] = [tileSeal()];
  tiles[T.CRACK] = [tileCrack()];
  tiles[T.HEAVY] = [tileHeavy()];
  tiles[T.RUNE] = [tileRune()];
  tiles[T.CHASM] = [tileChasm()];
  tiles[T.BRIDGE] = [tileBridge()];
  tiles[T.PETALS] = [tilePetals(0), tilePetals(1)];
  tiles[T.SLEEP] = [tileSleep()];
  tiles[T.LAMB] = [roseTiles()[0]]; // o Cordeiro é desenhado por cima, pela galeria
  tiles[T.FURN] = [cut(2, 32)]; // nunca desenhado: o móvel cobre o piso base
  // nunca desenhados diretamente (viram objetos sobre um piso base),
  // mas mantidos aqui como reserva
  tiles[T.TREE] = [cut(19, 17)];
  tiles[T.DEADTREE] = [cut(21, 16)];
  tiles[T.ROCK] = [cut(19, 17)];
  tiles[T.ROOF] = [cut(19, 17)];
  tiles[T.WALL] = [cut(19, 17)];
  tiles[T.DOOR] = [cut(19, 17)];
  return tiles;
}
