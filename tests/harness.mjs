// Harness headless: roda o jogo de verdade no Node, sem navegador.
//
// Simula o mínimo do DOM (canvas, Image, window, localStorage,
// requestAnimationFrame) sobre o @napi-rs/canvas, importa src/main.js e deixa
// o teste dirigir os quadros e as teclas. Os quadros são desenhados num canvas
// real, então dá para salvar capturas em PNG para conferir a arte.
//
// Uso: node tests/smoke.mjs   (precisa de `npm i @napi-rs/canvas` em algum
// node_modules acessível; ver tests/README.md)

import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..');

// procura o @napi-rs/canvas no projeto ou no caminho dado por CANVAS_MODULE_DIR
const req = createRequire(process.env.CANVAS_MODULE_DIR
  ? path.join(process.env.CANVAS_MODULE_DIR, 'x.js')
  : path.join(ROOT, 'x.js'));
const { createCanvas, loadImage } = req('@napi-rs/canvas');

const listeners = {};
const fakeWindow = {
  addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  removeEventListener(type, fn) {
    listeners[type] = (listeners[type] || []).filter((f) => f !== fn);
  },
};

const errors = [];
let rafQueue = [];
let now = 0;

class FakeImage {
  constructor() { this.onload = null; this.onerror = null; this._img = null; }
  set src(rel) {
    this._src = rel;
    loadImage(path.join(ROOT, rel))
      .then((img) => { this._img = img; this.width = img.width; this.height = img.height; this.onload?.(); })
      .catch((e) => this.onerror?.(e));
  }
  get src() { return this._src; }
}

// drawImage do napi não aceita o FakeImage: desembrulha
const canvasProto = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d'));
const origDraw = canvasProto.drawImage;
canvasProto.drawImage = function (img, ...args) {
  return origDraw.call(this, img && img._img ? img._img : img, ...args);
};

const mainCanvas = createCanvas(960, 540);
const store = new Map();

Object.assign(globalThis, {
  window: Object.assign(fakeWindow, globalThis),
  document: {
    getElementById: () => mainCanvas,
    createElement: (tag) => (tag === 'canvas' ? createCanvas(1, 1) : {}),
  },
  Image: FakeImage,
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
  performance: { now: () => now },
});
globalThis.window.window = globalThis.window;

process.on('unhandledRejection', (e) => errors.push(e));

// canvas criado por createElement começa 1×1; o jogo ajusta width/height depois

export async function boot() {
  await import(pathToFileURL(path.join(ROOT, 'src/main.js')).href);
  return globalThis.window;
}

// avança n quadros de ~16 ms; erros de quadro são coletados
export function step(n = 1, dtMs = 16.7) {
  for (let i = 0; i < n; i++) {
    const q = rafQueue;
    rafQueue = [];
    now += dtMs;
    for (const fn of q) {
      try { fn(now); } catch (e) { errors.push(e); }
    }
  }
}

const KEYS = {
  up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD',
  interact: 'KeyE', attack: 'KeyJ', inventory: 'KeyI', corda: 'KeyR',
  journal: 'KeyN', enter: 'Enter', escape: 'Escape',
  party: 'KeyP', tool: 'KeyT', potion: 'KeyQ', fury: 'KeyL', mount: 'KeyH',
};

function fire(type, code) {
  for (const fn of listeners[type] || []) fn({ code, preventDefault() {} });
}

export function press(key, frames = 2) {
  const code = KEYS[key] || key;
  fire('keydown', code);
  step(frames);
  fire('keyup', code);
  step(1);
}

export function hold(key, frames) {
  const code = KEYS[key] || key;
  fire('keydown', code);
  step(frames);
  fire('keyup', code);
}

export function shot(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, mainCanvas.toBuffer('image/png'));
}

export { errors, store };
