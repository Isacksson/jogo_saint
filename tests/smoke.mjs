// Teste de fumaça: carrega o jogo de verdade (sem navegador), visita todos os
// mapas e joga as missões de Silena do começo ao fim pela API de teste.
//
// Uso: node tests/smoke.mjs [pasta-das-capturas]
// Sai com código 1 se algo falhar. Ver tests/README.md.

import { boot, step, press, hold, errors, shot } from './harness.mjs';
import path from 'node:path';

const OUT = process.argv[2] || null;
let fails = 0;
let passes = 0;
function ok(cond, msg) {
  if (cond) { passes++; return; }
  fails++;
  console.log('  FALHOU:', msg);
}
function section(t) { console.log(`\n# ${t}`); }
function snap(name) { if (OUT) shot(path.join(OUT, `${name}.png`)); }

const w = await boot();
step(5);
press('enter');
step(30);
ok(w.gameState === 'play', `jogo começa em 'play' (está em ${w.gameState})`);

const W = w.world;
const P = () => W.player;
const F = W.flags;
const immortal = () => { P().hp = P().hpMax; };
const go = (id, tx, ty) => { w.closeOverlays(); w.enterMap(id, tx, ty); step(3); immortal(); };

// conversa inteira pelo id do NPC; `picks` são rótulos de escolha em ordem
function talk(id, ...picks) {
  w.closeOverlays();
  const d = w.talkTo(id);
  if (!d) { ok(false, `NPC '${id}' não está visível em ${W.mapId}`); return null; }
  for (const pick of picks) {
    d.skipToChoice();
    ok(d.choose(pick), `'${id}': escolha "${pick}" disponível`);
  }
  d.skipToChoice();
  // fala final: avança até fechar e deixa o laço do jogo aplicar o fim
  while (!d.done) d.advance();
  step(2);
  return d;
}

// ---------- 0. o Prólogo (Fase F3) ----------
section('Prólogo');
{
  ok(W.mapId === 'prologo_infancia', `jornada nova começa na infância (${W.mapId})`);
  ok(P().small, 'o menino Jorge é desenhado menor');
  snap('prologo_aldeia');
  talk('geroncio');
  ok(F.infConheceu, 'o pai dá o trabalho do dia');
  talk('nivea');
  ok(F.infCordeiro, 'Nívea volta do riacho');
  talk('teodulo', '"O Senhor é o meu pastor, e eu sou a ovelha fugida."');
  ok(F.infSalmo, 'Teódulo ensina o salmo');
  talk('geroncio');
  ok(F.infSoldados, 'os soldados chegam quando o trabalho termina');
  step(3);
  ok(W.npcs.some((n) => n.id === 'centuriao' && n.visible(F)), 'o centurião está na aldeia');
  snap('prologo_soldados');
  talk('policronia_fora', 'Eu levo o saco do pão.');
  ok(F.infFim && F.infEscolha === 'mae', 'a mãe foge com Jorge para Lida');
  for (let i = 0; i < 60 && W.mapId !== 'nicomedia_prologo'; i++) step(5);
  ok(W.mapId === 'nicomedia_prologo', `letreiro leva a Nicomédia (${W.mapId})`);
  step(60); snap('prologo_letreiro');
  press('interact'); step(30);
  ok(!P().small, 'em Nicomédia Jorge é adulto');
  ok(W.enemies.filter((e) => e.isDummy).length === 3, 'três bonecos de treino no pátio');
  ok(W.total === 0, 'bonecos não contam como demônios');
  const portaPal = w.MAP_DEFS.nicomedia_prologo.portals.find((p) => p.to === 'nicomedia_palacio');
  ok(portaPal.locked(F), 'palácio fechado antes do edito');
  for (const e of W.enemies) if (e.isDummy) e.takeDamage(999, 0, 0, W);
  step(3);
  ok(F.prolTreino, 'treino com Demétrio concluído');
  talk('fausto_prol');
  ok(F.prologoEdito, 'Fausto lê o primeiro edito');
  ok(!portaPal.locked(F), 'palácio aberto depois do edito');
  go('nicomedia_palacio', 8, 8);
  talk('daciano', 'Diante do meu Deus, como sempre.');
  ok(F.prolDaciano === 'franco', 'Daciano manda Jorge à Líbia');
  talk('dama');
  ok(F.prolLenco && P().inventory.some((it) => it.name === 'Lenço de Púrpura'), 'a dama de véu entrega o lenço');
  go('nicomedia_quartel', 6, 6);
  talk('cama');
  step(3);
  const sonho = w.getDialogue();
  ok(sonho && sonho.backdrop === 'miguel', 'o sonho abre sobre o ícone de Miguel');
  snap('prologo_sonho');
  if (sonho) { while (!sonho.done) sonho.advance(); }
  for (let i = 0; i < 60 && W.mapId !== 'capadocia'; i++) step(5);
  step(60); press('interact'); step(30);
  ok(W.mapId === 'capadocia' && F.prologoFeito, `o Prólogo termina na clareira (${W.mapId})`);
  ok(W.npcs.some((n) => n.name === 'São Miguel Arcanjo' && n.visible(F)), 'Miguel espera na clareira');
}

// ---------- 1. todos os mapas ----------
section('Todos os mapas carregam');
const ids = Object.keys(w.MAP_DEFS);
for (const id of ids) {
  const before = errors.length;
  try {
    const def = w.MAP_DEFS[id];
    const sp = def.spawn || [Math.floor((def.w || 20) / 2), Math.floor((def.h || 20) / 2)];
    go(id, sp[0], sp[1]);
    step(10);
  } catch (e) { errors.push(e); }
  ok(errors.length === before, `mapa ${id} sem erro (${errors.slice(before).map(String).join('; ')})`);
  // NPCs de carne e osso nunca nascem dentro de parede, árvore ou móvel
  for (const n of W.npcs) {
    if (!n.visible(F) || n.kind === 'object' || n.relic || n.kind === 'banner') continue;
    const tx = Math.floor(n.x / 48), ty = Math.floor(n.y / 48);
    ok(!W.map.isSolidTile(tx, ty), `${id}: NPC '${n.id}' em tile sólido (${tx},${ty})`);
  }
}
console.log(`  ${ids.length} mapas visitados`);

// ---------- 2. Silena: o sorteio ----------
section('Silena: o sorteio');
go('silena', 22, 14);
snap('silena_praca');
{
  const praca = W.npcs.filter((n) => n.visible(F) && !n.silent).length;
  const dentro = Object.keys(w.MAP_DEFS).filter((k) => k.startsWith('silena_'))
    .reduce((s, k) => s + (w.MAP_DEFS[k].npcs || []).length, 0);
  ok(praca >= 12 && praca + dentro >= 30, `Silena povoada (${praca} na praça, ${dentro} nas casas)`);
}

// portão sul fechado antes do rei
const sul = W.portals.find((p) => p.to === 'pantano');
ok(sul && sul.locked(F), 'portão sul trancado no começo');

// o diálogo aparece desenhado
w.closeOverlays();
w.talkTo('sabra');
step(40);
snap('dialogo_sabra');
ok(!!w.getDialogue(), 'conversa com Sabra abre a caixa de diálogo');
w.closeOverlays();

talk('sabra', 'Por que justo tu?');
talk('urna');
ok(!F.pistaUrna, 'urna não dá pista com Marcos vigiando');
talk('marcos', 'Sou tribuno');
ok(F.marcosLiberado, 'Marcos libera a urna ao tribuno');
talk('urna');
ok(F.pistaUrna, 'pista da urna');

// pistas opcionais pela cidade
P().gold = 100;
talk('lia', 'Posso ver?');
talk('bartimeu', 'Dar 5 denários');
talk('nicanor', 'Recusar');
ok(F.qNicanor, 'missão de Nicanor começa');

go('silena_taverna', 6, 6);
talk('galo', 'Pagar-lhe um vinho');
ok(F.pistaCorreio, 'Galo conta do correio de Daciano');
snap('taverna');

go('silena_templo', 7, 6);
talk('registro');
ok(!F.pistaRegistro, 'registro trancado sem Hermógenes');
talk('hermogenes', 'Mostrar a tabuinha');
ok(F.registroLiberado, 'Hermógenes libera o registro');
talk('registro');
ok(F.pistaRegistro, 'pista do registro');

go('silena_palacio', 7, 6);
const gold0 = P().gold;
talk('rei', 'Apresentar as provas', 'Denunciar Nicanor');
ok(F.reiConvencido && F.chaveAugure, 'rei convencido e chave do áugure');
ok(F.nicanorDestino === 'denunciado', 'Nicanor denunciado');
ok(P().gold - gold0 >= 50, `recompensa do rei (${P().gold - gold0} denários)`);
snap('palacio');

go('silena', 22, 14);
ok(!sul.locked(F), 'portão sul aberto depois do rei');
const portaAugure = W.portals.find((p) => p.to === 'silena_augure');
ok(portaAugure && !portaAugure.locked?.(F), 'porta do áugure destrancada');

// entrar de verdade pela porta, andando
const pal = W.portals.find((p) => p.to === 'silena_palacio');
go('silena', pal.x, pal.y + 1);
hold('up', 40);
step(60);
ok(W.mapId === 'silena_palacio', `andar pela porta do palácio entra nele (está em ${W.mapId})`);

// a casa do áugure: alavancas
go('silena_augure', 6, 6);
const pz = W.puzzle;
ok(!!pz, 'casa do áugure tem quebra-cabeça');
const pull = (id) => {
  const lv = pz.def.levers.find((l) => l.id === id);
  P().x = (lv.tx + 1.5) * 48; P().y = (lv.ty + 0.5) * 48;
  pz.interact(W); step(2);
};
pull('gralha'); pull('corvo'); pull('coruja');
ok(!F.alcapaoAberto, 'alçapão continua fechado com a gralha baixada');
pull('gralha');
ok(F.alcapaoAberto, 'corvo + coruja sem gralha abre o alçapão');
ok(W.map.get(9, 5) !== undefined && !W.map.isSolidTile(9, 5), 'alçapão virou escada');
snap('casa_augure');

go('silena_porao', 8, 3);
const boss = W.enemies.find((e) => e.isBoss);
ok(boss && boss.bossName === 'Tarquício, o Áugure', 'chefe Tarquício no porão');
step(90); immortal();
snap('porao_chefe');
ok(errors.length === 0, 'combate com o áugure sem erro');
boss.takeDamage(9999, 0, 0, W);
step(5);
ok(F.augureVencido, 'áugure vencido');
step(3);
const cena = w.getDialogue();
ok(!!cena, 'cena do destino do áugure abre sozinha');
if (cena) {
  cena.skipToChoice();
  ok(cena.choose('Entregá-lo ao rei'), 'escolha do destino');
  while (!cena.done) cena.advance();
  step(2);
}
ok(F.augureDestino === 'rei', 'Tarquício entregue ao rei');
go('silena_palacio', 7, 6);
ok(W.npcs.some((n) => n.id === 'tarquicio_preso' && n.visible(F)), 'Tarquício aparece preso no palácio');

// ---------- 3. missões paralelas ----------
section('Missões paralelas');
go('silena', 22, 14);
talk('zenao', 'Eu a trago de volta');
ok(F.qOvelha, 'Zenão pede a ovelha');
go('pantano', 17, 7);
talk('branca_pantano');
ok(F.ovelhaAchada, 'Branca achada no pântano');
go('silena', 22, 14);
talk('domna', 'Dar Branca a Domna');
ok(F.ovelhaDestino === 'domna', 'Branca fica com Domna');
go('capadocia', 30, 26);
ok(!W.npcs.some((n) => n.id === 'zenao_capadocia' && n.visible(F)), 'Zenão não vai à Capadócia se a ovelha ficou com Domna');

go('silena_forja', 6, 6);
talk('julia', 'Eu o trarei de volta');
ok(F.qQuinto, 'Júlia pede o filho');

// ---------- 4. catacumbas ----------
section('Catacumbas');
go('catacumbas', 17, 10);
const cz = W.puzzle;
ok(!!cz, 'catacumbas têm quebra-cabeça');
const light = (id) => {
  const b = cz.def.braziers.find((x) => x.id === id);
  P().x = (b.tx + 0.5) * 48; P().y = (b.ty + 1.5) * 48;
  cz.interact(W); step(2);
};
light('aguia');
ok(cz.lit.length === 0, 'ordem errada apaga os braseiros');
for (const id of ['leao', 'novilho', 'homem', 'aguia']) light(id);
ok(F.puzzles?.['catacumbas:santuario'], 'quatro viventes em ordem abrem o santuário');
ok(!W.map.isSolidTile(17, 17), 'laje do santuário aberta');

// blocos nas placas pesadas, empurrando de verdade (sala limpa de imundos)
for (const e of W.enemies) if (e.alive) e.takeDamage(9999, 0, 0, W);
step(2);
const push = (bx, by, dir, n) => {
  const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  for (let i = 0; i < n; i++) {
    const cx = bx - d[0], cy = by - d[1];
    P().x = (cx + 0.5) * 48; P().y = (cy + 0.5) * 48 + 6;
    // segura a direção só até o bloco andar uma casa, como um jogador faria
    const was = W.map.get(bx + d[0], by + d[1]);
    for (let f = 0; f < 60 && W.map.get(bx + d[0], by + d[1]) === was; f++) hold(dir, 1);
    hold(dir, 0); step(4);
    bx += d[0]; by += d[1];
  }
  return [bx, by];
};
// bloco (7,12) → (6,15): esquerda 1, baixo 3
let b1 = push(7, 12, 'left', 1);
b1 = push(b1[0], b1[1], 'down', 3);
// bloco (10,13) → (12,11): direita 2, cima 2
let b2 = push(10, 13, 'right', 2);
b2 = push(b2[0], b2[1], 'up', 2);
step(5);
ok(W.map.get(6, 15) === W.map.get(12, 11) && cz.blocks.length === 2,
  `blocos sobre as placas (blocos em ${JSON.stringify(cz.blocks)})`);
ok(F.puzzles?.['catacumbas:ossario'], 'placas abrem o ossário');
snap('catacumbas');

// o menino atrás da parede falsa
F.milagres = { ...(F.milagres || {}), raio: true };
talk('quinto');
ok(F.quintoAchado, 'Quinto achado nas catacumbas');
go('silena_forja', 6, 6);
const inv0 = P().inventory.length;
talk('rufo');
ok(F.quintoPago && P().inventory.length === inv0 + 1, 'Rufo paga com o gládio');

// ---------- 5. dragão e batismo ----------
section('Dragão e batismo');
F.dragaoDerrotado = true;
go('silena', 22, 14);
ok(W.npcs.some((n) => n.id === 'dragao_domado' && n.visible(F)), 'dragão domado na praça');
snap('dragao_praca');
talk('dragao_domado', 'Erguer a lança', 'Recusar e dar aos pobres');
ok(F.silenaBatizada && F.ouroAosPobres, 'Silena batizada, ouro aos pobres');
go('silena', 22, 14);
ok(W.npcs.some((n) => n.id === 'anastacio_praca' && n.visible(F)), 'padre Anastácio na praça depois do batismo');
step(20);
snap('silena_batizada');

// ---------- 6. diário ----------
section('Diário');
w.closeOverlays();
press('journal'); step(5);
snap('diario');
press('journal'); step(5);
const { journalEntries } = await import('../src/quests.js');
const entries = journalEntries(F);
ok(entries.length === 6, `diário com 6 missões, o Prólogo incluído (tem ${entries.length})`);
ok(entries.every((e) => e.done), `todas cumpridas: ${entries.filter((e) => !e.done).map((e) => e.id).join(', ') || 'sim'}`);

// ---------- 7. o grupo (Fase F2) ----------
section('Grupo');
{
  // Sabra entra depois do batismo
  go('silena', 22, 12);
  talk('sabra', 'Vem comigo, Sabra.');
  ok(F.sabraNoGrupo, 'Sabra entra no grupo');
  step(3);
  ok(!W.npcs.some((n) => n.id === 'sabra' && n.visible(F)), 'Sabra deixa a praça quando entra no grupo');
  ok(W.party.members.length === 1 && W.party.members[0].id === 'sabra', 'Sabra segue Jorge');

  // Demétrio, em Forte Sebaste
  go('sebaste', 20, 13);
  for (const e of W.enemies) if (e.alive) e.takeDamage(9999, 0, 0, W);
  step(2);
  const m0 = W.party.members[0];
  ok(Math.hypot(m0.x - P().x, m0.y - P().y) < 90, 'companheiro surge junto de Jorge ao trocar de mapa');
  talk('demetrio', 'Larga a coorte e vem comigo.');
  ok(F.demetrioNoGrupo, 'Demétrio entra no grupo');
  step(3);
  ok(W.party.members.map((m) => m.id).join(',') === 'sabra,demetrio', `formação Sabra e Demétrio (${W.party.members.map((m) => m.id)})`);
  snap('grupo_sebaste');

  // a IA luta sozinha: um possesso perto de Jorge apanha sem Jorge atacar
  const { Possesso } = await import('../src/enemies.js');
  const alvo = new Possesso(Math.floor(P().x / 48) + 3, Math.floor(P().y / 48));
  W.enemies.push(alvo);
  const hp0 = alvo.hp;
  for (let i = 0; i < 240 && alvo.alive; i++) { step(1); immortal(); }
  ok(!alvo.alive || alvo.hp < hp0, `companheiros atacam sozinhos (possesso ${hp0} → ${alvo.hp})`);
  ok(W.party.members.some((m) => m.fury > 0), 'companheiros enchem a própria fúria');
  for (const e of W.enemies) if (e.alive) e.takeDamage(9999, 0, 0, W);
  step(2);

  // caído: a poção levanta, a prece no altar também
  const sab = W.party.members[0];
  sab.takeHit(9999, W);
  ok(sab.down, 'Sabra cai quando a vida acaba');
  P().potions = 2;
  sab.x = P().x + 30; sab.y = P().y;
  w.closeOverlays(); press('potion'); step(2);
  ok(!sab.down && P().potions === 1, 'Q perto de companheiro caído gasta a poção nele');
  sab.takeHit(9999, W);
  go('sebaste', 13, 18);
  const alt = W.altars[0];
  P().x = alt.x; P().y = alt.y + 30;
  w.closeOverlays(); press('interact'); step(2);
  ok(!sab.down && sab.hp === sab.hpMax, 'orar no altar levanta os companheiros');

  // o menu do grupo: táticas e conversa
  w.closeOverlays(); press('party'); step(2);
  let d = w.getDialogue();
  ok(d && d.baseName === 'O grupo', 'P no altar abre o menu do grupo');
  if (d) {
    d.skipToChoice();
    ok(d.choose('Tática de Sabra (Atacar)'), 'menu oferece a tática de Sabra');
    d.skipToChoice();
    ok(d.choose('Proteger Jorge'), 'tática "Proteger Jorge" disponível');
    d.skipToChoice();
    ok(F.taticas?.sabra === 'proteger', 'tática de Sabra gravada');
    ok(d.choose('Conversar com Sabra'), 'conversa com Sabra no menu');
    d.skipToChoice();
    ok(F.sabraDemetrio, 'Sabra e Demétrio trocam farpas na estrada');
    ok(d.choose('Seguir viagem'), 'menu se fecha');
    while (!d.done) d.advance();
    step(2);
  }
  P().x = 20 * 48; P().y = 13 * 48;
  w.closeOverlays(); press('party'); step(2);
  ok(!w.getDialogue(), 'longe do altar o menu do grupo não abre');

  // o paiol: o granito, o muro rachado e a mula
  go('sebaste_paiol', 7, 9);
  const pz = W.puzzle;
  ok(pz && W.map.get(4, 6) === 33 && W.map.get(9, 6) === 32, 'paiol tem granito e muro rachado');
  ok(W.party.beasts.length === 1 && W.party.beasts[0].name === 'Teimosa', 'a mula Teimosa está no paiol');
  // sem Demétrio, o granito não se move
  F.demetrioCaiu = true; step(3);
  P().x = 4.5 * 48; P().y = 7.5 * 48 + 6;
  hold('up', 50); step(3);
  ok(W.map.get(4, 6) === 33, 'sem Demétrio o granito não se move');
  delete F.demetrioCaiu; step(3);
  ok(W.party.has('demetrio'), 'Demétrio volta à formação');
  const g = push(4, 6, 'up', 3);
  ok(g[0] === 4 && g[1] === 3 && W.map.get(4, 3) === 33, `Demétrio empurra o granito até a placa (${W.map.get(4, 3)})`);
  // o Aríete derruba o muro rachado
  P().x = 8.5 * 48; P().y = 6.5 * 48;
  w.closeOverlays(); press('tool'); step(2);
  ok(!W.map.isSolidTile(9, 6) && !W.map.isSolidTile(9, 7), 'o Aríete derruba o muro rachado');
  ok(F.rachas?.['sebaste_paiol:9,6'], 'muro derrubado fica registrado');
  // o Cinto laça Teimosa, que empaca sobre a placa pesada
  const mula = W.party.beasts[0];
  P().x = mula.x + 30; P().y = mula.y;
  w.closeOverlays(); press('tool'); step(2);
  ok(mula.led, 'o Cinto de Sabra laça Teimosa');
  P().x = 13.5 * 48; P().y = 6.5 * 48;
  for (let i = 0; i < 300 && mula.led; i++) { step(1); immortal(); }
  ok(!mula.led && Math.floor(mula.x / 48) === 12 && Math.floor(mula.y / 48) === 7, `Teimosa empaca na placa (${Math.floor(mula.x / 48)},${Math.floor(mula.y / 48)})`);
  step(3);
  ok(F.puzzles?.['sebaste_paiol:selo'] && F.paiolAberto, 'granito e mula abrem o selo do paiol');
  ok(!W.map.isSolidTile(11, 4), 'alcova do escudo aberta');
  P().x = 11.5 * 48; P().y = 2.5 * 48;
  step(30);
  ok(P().inventory.some((it) => it.name === 'Escudo de Marcelino'), 'o escudo de Marcelino vai para a bolsa');
  snap('paiol');

  // de volta ao paiol: o muro continua no chão
  go('sebaste', 15, 10);
  go('sebaste_paiol', 7, 9);
  ok(!W.map.isSolidTile(9, 6), 'muro derrubado continua derrubado');

  // ferramenta sem nada por perto
  go('sebaste', 20, 13);
  ok(W.party.useTool(W) === 'nada', 'T sem alvo não faz nada');

  // o diário ganha o paiol, cumprido
  const ents = journalEntries(F);
  ok(ents.some((e) => e.id === 'paiol' && e.done), 'diário registra o paiol cumprido');

  // a formação sobrevive ao save
  const { serializeWorld } = await import('../src/save.js');
  const sv = JSON.parse(JSON.stringify(serializeWorld(W)));
  ok(sv.flags.sabraNoGrupo && sv.flags.demetrioNoGrupo && sv.flags.taticas?.sabra === 'proteger', 'grupo e táticas vão no save');
}

// ---------- 8. um tempo de jogo livre ----------
section('Laço do jogo');
go('silena', 22, 14);
for (let i = 0; i < 4; i++) { hold(['right', 'down', 'left', 'up'][i], 30); immortal(); }
step(120);

section('Resultado');
if (errors.length) {
  console.log(`  ${errors.length} erro(s) em execução:`);
  for (const e of errors.slice(0, 5)) console.log('   ', e?.stack || e);
}
console.log(`  ${passes} ok, ${fails} falha(s), ${errors.length} erro(s)`);
process.exit(fails || errors.length ? 1 : 0);
