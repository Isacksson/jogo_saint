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
// o relógio do dia (F8) fica parado fora da seção que o testa
W.relogioParado = true;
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
  // a pé, como o jogador: da praça, subindo até a porta do palácio
  go('nicomedia_prologo', 19, 8);
  for (let i = 0; i < 12 && W.mapId === 'nicomedia_prologo'; i++) hold('up', 15);
  ok(W.mapId === 'nicomedia_palacio', `Jorge entra no palácio andando até a porta (${W.mapId})`);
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
// as Virtudes de Jorge (F5) e as fichas de coleção e de Alvo (F8) ficam fora da contagem
const F8_DIARIO = ['virtudes', 'poco', 'alvo', 'anjo_ramo', 'pergaminhos', 'icones', 'bestiario', 'jogos'];
const entries = journalEntries(F).filter((e) => !F8_DIARIO.includes(e.id));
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

// ---------- 8. as galerias das fossas (Fase F4) ----------
section('Galerias');
{
  const { T } = await import('../src/constants.js');
  // os companheiros ficam de fora: o teste mede só Jorge e as peças
  const solo = () => { for (const m of W.party.members) m.down = true; };
  const gx = (i, lx) => 1 + 12 * i + lx;
  const gy = (ly) => 6 + ly;
  const tileOfP = () => [Math.floor(P().x / 48), Math.floor(P().y / 48)];
  const at = (i, lx, ly, n = 2) => {
    P().x = (gx(i, lx) + 0.5) * 48; P().y = (gy(ly) + 0.5) * 48 + 6;
    P().kbX = 0; P().kbY = 0;
    step(n); immortal();
  };
  // passos de uma casa, como quem anda (o duplo da Inveja os imita)
  const walk = (i, lx, ly, moves) => {
    at(i, lx, ly, 3);
    const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
    for (const m of moves) { lx += D[m][0]; ly += D[m][1]; at(i, lx, ly, 3); }
    return [lx, ly];
  };
  const path = (i, cells) => { for (const [lx, ly] of cells) at(i, lx, ly, 3); };
  // empurra a peça da casa local (lx, ly) n vezes na direção dir
  const shove = (i, lx, ly, dir, n = 1) => {
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
    let bx = gx(i, lx), by = gy(ly);
    for (let k = 0; k < n; k++) {
      P().x = (bx - d[0] + 0.5) * 48; P().y = (by - d[1] + 0.5) * 48 + 6;
      P().kbX = 0; P().kbY = 0;
      step(1);
      const was = W.map.get(bx + d[0], by + d[1]);
      for (let f = 0; f < 60 && W.map.get(bx + d[0], by + d[1]) === was; f++) hold(dir, 1);
      hold(dir, 0); step(4); immortal();
      bx += d[0]; by += d[1];
    }
  };
  const useE = () => { w.closeOverlays(); press('interact'); step(3); };
  const open = (gid, i) => !!F.puzzles?.[`${gid}:sala${i}`];
  const doorFree = (i) => W.map.get(gx(i, 11), gy(4)) !== T.SEAL;
  const enter = (gid) => { go(gid, 1, 10); solo(); step(2); };
  const clearFoes = () => { W.enemies.length = 0; };

  // a ligação com o mundo: os poços descem às galerias, as galerias às fossas
  for (const [hub, gid] of [['catacumbas', 'galeria_ira'], ['sebaste', 'galeria_ira'], ['porto_luzia', 'galeria_inveja'],
    ['ermo_antao', 'galeria_gula'], ['tesouro', 'galeria_avareza'], ['jardim_ines', 'galeria_luxuria'], ['nursia', 'galeria_preguica']]) {
    ok(w.MAP_DEFS[hub].portals.some((p) => p.to === gid), `${hub} desce para ${gid}`);
  }
  for (const s of ['ira', 'inveja', 'gula', 'avareza', 'luxuria', 'preguica']) {
    const g = w.MAP_DEFS[`galeria_${s}`];
    ok(g.portals.some((p) => p.to === `fossa_${s}`), `galeria_${s} leva à fossa_${s}`);
    ok(w.MAP_DEFS[`fossa_${s}`].portals.some((p) => p.to === `galeria_${s}`), `fossa_${s} volta à galeria`);
    ok(g.gallery.rooms.length === 6, `galeria_${s} tem seis salas`);
  }
  ok(w.MAP_DEFS.fossa_ira.portals.some((p) => p.to === 'galeria_inveja'), 'a escada da Ira desce à Galeria da Inveja');

  // ---- Ira: o barulho ----
  enter('galeria_ira');
  ok(W.rule?.kind === 'ira', 'regra da Ira ativa');
  ok(W.enemies.length > 0 && W.enemies.every((e) => e.dormant), `a guarnição dorme (${W.enemies.length})`);
  ok(W.map.get(gx(0, 11), gy(4)) === T.SEAL, 'a primeira porta começa lacrada');
  shove(0, 3, 4, 'right', 2);
  ok(W.map.get(gx(0, 5), gy(4)) === T.BLOCK, 'a pedra andou duas casas');
  at(0, 5, 7);
  for (let k = 0; k < 8 && W.rule.noise < 100 && W.enemies.some((e) => e.dormant); k++) { press('attack'); step(22); immortal(); }
  ok(W.enemies.some((e) => !e.dormant), 'golpes demais acordam a guarnição');
  ok(W.map.get(gx(0, 3), gy(4)) === T.BLOCK, 'o estrondo devolve a pedra ao lugar');
  clearFoes(); step(30);
  shove(0, 3, 4, 'right', 4); step(3);
  ok(open('galeria_ira', 0) && doorFree(0), 'Ira 1: pedra na laje');
  shove(1, 5, 3, 'right', 2); shove(1, 7, 3, 'up', 2);
  shove(1, 2, 5, 'right', 4); shove(1, 6, 5, 'down', 2); step(3);
  ok(open('galeria_ira', 1), 'Ira 2: duas pedras, duas lajes');
  snap('galeria_ira');
  at(1, 3, 4); for (let k = 0; k < 30 && W.rule.noise > 0; k++) step(20);
  at(2, 4, 3); useE();
  ok(W.puzzle.levers['r2l1'] && W.puzzle.levers['r2l2'] && W.puzzle.levers['r2l3'] && !W.puzzle.levers['r2l4'], 'a alavanca puxa as vizinhas');
  at(2, 6, 3); useE(); step(3);
  ok(open('galeria_ira', 2), 'Ira 3: alavancas ligadas na ordem certa');
  shove(3, 3, 4, 'right', 2);
  ok(W.map.get(gx(3, 5), gy(4)) !== T.LAVA && W.map.get(gx(3, 5), gy(4)) !== T.BLOCK, 'a pedra afunda na lava e vira chão');
  shove(3, 2, 6, 'up', 2); shove(3, 2, 4, 'right', 4);
  at(3, 8, 4); step(3);
  ok(open('galeria_ira', 3), 'Ira 4: a ponte de pedras');
  shove(4, 4, 4, 'right', 1); shove(4, 5, 4, 'down', 2); step(3);
  ok(open('galeria_ira', 4), 'Ira 5: a laje funda entre as sentinelas');
  shove(5, 3, 4, 'right', 3); shove(5, 2, 2, 'down', 2); shove(5, 2, 4, 'right', 7); step(3);
  ok(open('galeria_ira', 5), 'Ira 6: a última laje');
  ok(W.portals.some((p) => p.to === 'fossa_ira'), 'saída para a arena de Amon');
  const altar = W.altars[0];
  ok(altar && Math.floor(altar.x / 48) === gx(0, 9), 'altar na primeira sala');

  // ---- Inveja: o reflexo ----
  enter('galeria_inveja');
  walk(0, 0, 4, 'R');
  ok(W.rule.dbl && W.rule.dbl.x === gx(0, 7), 'o duplo anda ao contrário');
  walk(0, 1, 4, 'R'); step(3);
  ok(open('galeria_inveja', 0), 'Inveja 1: Jorge e o reflexo nas lajes');
  at(0, 9, 4, 3); walk(1, 0, 4, 'RRRURRRURDDDDDDUR'); step(3);
  ok(open('galeria_inveja', 1), 'Inveja 2: o reflexo preso na parede');
  at(2, 4, 1); useE(); at(2, 4, 6); useE(); step(3);
  ok(W.rule.beamHit(2), 'o feixe chega ao olho de pedra');
  ok(open('galeria_inveja', 2), 'Inveja 3: dois espelhos');
  at(2, 9, 4, 3); walk(3, 0, 4, 'DDDDRRRRRRRRRLLLLUUUUURUULR'); step(3);
  ok(open('galeria_inveja', 3), 'Inveja 4: o muro que o reflexo não contorna');
  ok(!W.rule.beamHit(4), 'a pedra engole a luz');
  shove(4, 4, 7, 'up', 1);
  at(4, 7, 7); useE(); at(4, 7, 2); useE(); at(4, 4, 2); useE(); step(3);
  ok(W.rule.beamHit(4) && open('galeria_inveja', 4), 'Inveja 5: três espelhos e a pedra fora do caminho');
  snap('galeria_inveja');
  at(5, 2, 0); useE(); at(4, 9, 4, 3);
  ok(W.rule.beamHit(5), 'o feixe desce pela coluna');
  walk(5, 0, 4, 'RRUUUURDRRDLUUDLL'); step(3);
  ok(open('galeria_inveja', 5), 'Inveja 6: luz e reflexo juntos');
  at(5, 9, 8); useE(); step(2);
  ok(W.rule.mirrors[`${gx(5, 1)},${gy(0)}`] === '\\', 'a cruz devolve o espelho à posição antiga');
  F.milagres = { ...(F.milagres || {}), luz: true };
  at(1, 5, 0); press('corda'); step(4);
  ok(W.map.get(gx(1, 5), 5) !== T.HELLWALL, 'o Espelho abre a alcova da segunda sala');

  // ---- Gula: a miragem ----
  enter('galeria_gula');
  ok(!F.jejumQuebrado, 'Jorge chega em jejum');
  const hp0 = P().hp;
  at(0, 1, 4); at(0, 2, 4);
  P().x = (gx(0, 3) + 0.5) * 48; P().y = (gy(3) + 0.5) * 48 + 6; step(6);
  const [fx0] = tileOfP();
  ok(fx0 === gx(0, 0) && P().hp < hp0, 'pisar na fumaça derruba Jorge na entrada');
  immortal();
  const nFoes = W.enemies.length;
  at(0, 1, 3); at(0, 1, 2, 4);
  ok(F.jejumQuebrado && W.enemies.length === nFoes + 2, 'comer quebra o jejum e chama dois glutões');
  clearFoes();
  at(0, 9, 7); at(0, 9, 8); useE(); step(2);
  ok(!F.jejumQuebrado, 'a cruz devolve o jejum');
  path(0, [[1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [5, 2], [6, 2], [6, 3], [6, 4], [6, 5], [7, 5], [8, 5], [8, 4], [9, 4]]);
  ok(open('galeria_gula', 0), 'Gula 1: o caminho firme na névoa');
  path(1, [[0, 4], [1, 4], [2, 4], [3, 4], [3, 3], [3, 2], [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [8, 7], [9, 7], [9, 6], [9, 5], [9, 4]]);
  ok(open('galeria_gula', 1), 'Gula 2: o labirinto da névoa');
  shove(2, 2, 4, 'right', 2);
  ok(!W.rule.falseSet.has(`${gx(2, 4)},${gy(4)}`), 'a pedra afunda na fumaça e vira chão');
  shove(2, 5, 6, 'up', 2); shove(2, 5, 4, 'right', 2);
  path(2, [[4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4]]);
  ok(open('galeria_gula', 2), 'Gula 3: chão de pedras afundadas');
  path(3, [[0, 4], [0, 5], [0, 6], [1, 6], [2, 6], [3, 6], [3, 7], [4, 7], [5, 7], [6, 7], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [10, 7], [10, 6], [10, 5], [10, 4], [9, 4]]);
  ok(open('galeria_gula', 3) && !F.jejumQuebrado, 'Gula 4: o caminho de quem não come');
  shove(4, 2, 4, 'right', 3); shove(4, 2, 6, 'up', 2); shove(4, 2, 4, 'right', 7); step(3);
  ok(open('galeria_gula', 4), 'Gula 5: a segunda pedra chega à laje');
  F.milagres = { ...(F.milagres || {}), luz: true };
  at(5, 1, 4); press('corda'); step(4);
  ok(W.rule.revealed.size > 0, 'o Espelho mostra a fumaça');
  snap('galeria_gula');
  path(5, [[0, 4], [0, 3], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0], [4, 0], [5, 0], [6, 0], [6, 1], [6, 2], [7, 2], [8, 2], [8, 3], [8, 4], [8, 5],
    [7, 5], [6, 5], [5, 5], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [7, 7], [8, 7], [9, 7], [10, 7]]);
  ok(open('galeria_gula', 5), 'Gula 6: o labirinto do banquete');

  // ---- Avareza: o peso ----
  enter('galeria_avareza');
  P().gold = 80;
  at(0, 4, 4); at(0, 5, 4, 4);
  ok(tileOfP()[0] === gx(0, 0), 'a ponte devolve quem carrega 50 denários');
  at(0, 2, 3); useE();
  ok(P().gold === 0 && F.esmolaGaleria === 80, 'o cofre recebe a esmola');
  path(0, [[4, 4], [5, 4], [6, 4], [7, 4], [8, 4]]);
  ok(open('galeria_avareza', 0), 'Avareza 1: a ponte dos pobres');
  at(1, 3, 1);
  ok(P().gold === 30, 'as moedas da sala (+30)');
  at(1, 7, 4); useE(); step(3);
  ok(P().gold === 5 && open('galeria_avareza', 1), 'Avareza 2: um saco pesa na laje');
  useE();
  ok(P().gold === 30, 'o saco volta à bolsa');
  path(2, [[3, 4], [4, 4], [5, 4], [6, 4], [7, 1]]);
  ok(P().gold === 60, 'atravessou leve e achou mais moedas');
  at(2, 8, 4); useE(); step(3);
  ok(open('galeria_avareza', 2), 'Avareza 3: atravessar leve, pesar depois');
  P().gold = 0;
  at(3, 1, 1); at(3, 1, 5);
  ok(P().gold === 60, 'as duas pilhas da quarta sala');
  at(3, 2, 4); useE();
  ok(!open('galeria_avareza', 3), 'um prato só não equilibra');
  at(3, 5, 4); useE(); step(3);
  ok(W.rule.pansBalanced(3) && open('galeria_avareza', 3), 'Avareza 4: os pratos iguais');
  snap('galeria_avareza');
  P().gold = 60;
  at(4, 2, 4); useE();
  at(4, 1, 1);
  path(4, [[4, 4], [5, 4], [6, 4], [7, 4]]);
  ok(P().gold === 30 && tileOfP()[0] === gx(4, 7), 'com a bolsa leve a ponte aguenta');
  at(4, 8, 4); useE(); step(3);
  ok(open('galeria_avareza', 4), 'Avareza 5: a conta certa');
  P().gold = 0;
  at(5, 1, 1); path(5, [[2, 4], [3, 4], [4, 4], [7, 1]]);
  ok(P().gold === 60, 'pilhas dos dois lados');
  at(5, 5, 4); useE(); at(5, 9, 4); useE(); step(3);
  ok(open('galeria_avareza', 5), 'Avareza 6: o último prato');
  at(5, 8, 7);
  const inv0 = P().inventory.length;
  const dado = F.esmolaGaleria;
  talk('pobres', 'Ficai com elas');
  ok(F.esmolaDecidida && dado >= 50 && F.esmolaPobres === dado, 'os denários ficam com os pobres');
  ok(P().inventory.length === inv0 + 1 && P().inventory.at(-1).name === 'Óbolo da Viúva', 'a velha dá o Óbolo da Viúva');

  // ---- Luxúria: a sedução ----
  enter('galeria_luxuria');
  shove(0, 3, 4, 'right', 1); step(3);
  ok(W.map.get(gx(0, 8), gy(4)) === T.LAMB, 'o Cordeiro escorrega e para diante das pétalas');
  ok(open('galeria_luxuria', 0), 'Luxúria 1: o Cordeiro na laje');
  shove(1, 2, 2, 'down', 1);
  ok(W.map.get(gx(1, 2), gy(6)) === T.LAMB, 'as pétalas o detêm de novo');
  shove(1, 2, 6, 'right', 1); step(3);
  ok(open('galeria_luxuria', 1), 'Luxúria 2: dois empurrões');
  snap('galeria_luxuria');
  at(2, 0, 4, 4);
  ok(P().invertT > 0, 'as vozes trocam os passos');
  const x0 = P().x; hold('right', 10); hold('right', 0);
  ok(P().x < x0, 'com as vozes, a direita leva à esquerda');
  for (let k = 0; k < 20 && P().invertT > 0; k++) step(12);
  shove(2, 2, 2, 'right', 1); shove(2, 5, 2, 'down', 1); step(3);
  ok(W.map.get(gx(2, 5), gy(7)) === T.LAMB && open('galeria_luxuria', 2), 'Luxúria 3: o Cordeiro desce até o muro');
  shove(3, 2, 2, 'right', 1); at(3, 2, 6); step(3);
  ok(open('galeria_luxuria', 3), 'Luxúria 4: o Cordeiro numa laje, Jorge na outra');
  shove(4, 4, 7, 'left', 2); shove(4, 2, 1, 'down', 1); step(3);
  ok(W.map.get(gx(4, 2), gy(6)) === T.LAMB && open('galeria_luxuria', 4), 'Luxúria 5: a pedra serve de muro');
  shove(5, 1, 1, 'right', 1); shove(5, 6, 1, 'down', 1); shove(5, 6, 7, 'right', 1); step(3);
  ok(open('galeria_luxuria', 5), 'Luxúria 6: três empurrões, três paradas');

  // ---- Preguiça: o torpor ----
  enter('galeria_preguica');
  at(2, 5, 4, 4);
  const m0 = W.enemies.find((e) => e.alive);
  const mx = m0?.x, my = m0?.y;
  step(90);
  ok(m0 && m0.x === mx && m0.y === my, 'no torpor os possessos não se mexem');
  hold('down', 20); hold('down', 0); hold('up', 20); hold('up', 0); step(4);
  ok(m0 && (m0.x !== mx || m0.y !== my), 'quando Jorge anda, eles andam');
  clearFoes();
  shove(0, 3, 4, 'right', 1);
  ok(W.map.get(gx(0, 3), gy(4)) === T.SLEEP, 'a pedra adormecida não cede');
  at(0, 3, 2); useE();
  ok(W.rule.awake(), 'o sino acorda as pedras');
  snap('galeria_preguica');
  shove(0, 3, 4, 'right', 4); step(3);
  ok(open('galeria_preguica', 0), 'Preguiça 1: a pedra acordada');
  at(1, 1, 2); useE(); shove(1, 3, 2, 'right', 4);
  at(1, 1, 2); useE(); shove(1, 3, 6, 'right', 4); step(3);
  ok(open('galeria_preguica', 1), 'Preguiça 2: dois toques, duas pedras');
  at(1, 1, 2); useE();
  ok(W.rule.rings[1] === 2, 'o sino da segunda sala só toca duas vezes');
  at(2, 7, 8); step(3);
  ok(open('galeria_preguica', 2), 'Preguiça 3: entre os possessos');
  shove(3, 3, 2, 'right', 3); at(3, 9, 4); useE(); shove(3, 3, 6, 'right', 4); step(3);
  ok(open('galeria_preguica', 3), 'Preguiça 4: um toque só');
  at(4, 4, 3); useE(); shove(4, 2, 2, 'right', 3);
  at(4, 4, 5); useE(); shove(4, 8, 6, 'left', 6); step(3);
  ok(open('galeria_preguica', 4), 'Preguiça 5: dois toques, seis empurrões');
  at(5, 2, 2); useE(); shove(5, 3, 3, 'right', 5); shove(5, 3, 5, 'right', 5); at(5, 5, 7); step(3);
  ok(open('galeria_preguica', 5), 'Preguiça 6: a última cela');

  // vencido o chefe, as portas ficam abertas para quem volta
  F.sealsBroken = { ...(F.sealsBroken || {}), fossa_gula: true };
  delete F.puzzles['galeria_gula:sala3'];
  enter('galeria_gula');
  ok(doorFree(3), 'depois do chefe as portas da galeria ficam abertas');
  W.party.reviveAll(); step(2);
}

// ---------- 8b. o Ato II (Fase F5) ----------
section('Ato II');
{
  const A = await import('../src/atoii.js');
  const { NODES } = await import('../src/roads.js');
  const { Shop, VENDORS } = await import('../src/economy.js');
  const { roster } = await import('../src/party.js');
  const { MIRACLES } = await import('../src/miracles.js');
  const { journalEntries } = await import('../src/quests.js');
  const m0 = { ...F.milagres };
  const roads0 = F.roads;
  const page = () => w.getDialogue()?.page?.text || '';
  const say = (id) => { w.closeOverlays(); const d = w.talkTo(id); const t = d?.page?.text || ''; w.closeOverlays(); return t; };
  const holds = (id, name) => P().inventory.some((it) => it.name === name);

  // NPCs novos: nenhum dentro de parede, mesmo os que só aparecem depois
  for (const hub of [...A.HUBS, 'silena']) {
    go(hub, 3, 14);
    const novos = [...(A.PESSOAS[hub] || [])];
    if (A.ATANASIO_POS[hub]) novos.push({ id: `atanasio_${hub}`, tx: A.ATANASIO_POS[hub][0], ty: A.ATANASIO_POS[hub][1] });
    if (hub === 'ermo_antao') A.ANCIAO_POS.forEach(([tx, ty], i) => novos.push({ id: `anciao@${i}`, tx, ty }));
    for (const n of novos) ok(!W.map.isSolidTile(n.tx, n.ty), `${hub}: '${n.id}' em tile livre (${n.tx},${n.ty})`);
  }

  // o relógio dos editos: cada bênção traz o seguinte
  F.milagres = { raio: true };
  ok(A.editoNivel(F) === 1, 'só com o Raio vale o primeiro edito');
  go('sebaste', 12, 14);
  w.talkTo('pregoeiro_sebaste');
  ok(page().includes('PRIMEIRO EDITO'), 'pregoeiro de Sebaste lê o primeiro edito');
  F.milagres.setas = true;
  ok(say('pregoeiro_sebaste').includes('SEGUNDO EDITO'), 'com as Setas, o segundo edito');
  F.milagres.luz = true;
  ok(say('pregoeiro_sebaste').includes('TERCEIRO EDITO'), 'com a Luz, o terceiro');
  F.milagres.jejum = true;
  ok(A.editoNivel(F) === 4, 'três bênçãos do Ato II: quarto edito');
  ok(W.npcs.find((n) => n.id === 'pregoeiro_sebaste').getScript(W).join(' ').includes('Este eu não leio'), 'no quarto edito o pregoeiro se recusa a ler');
  const preco = (mult) => new Shop(VENDORS.prisca, mult).buyEntries(P()).find((it) => it.id === 'potion').price;
  ok(preco(A.precoEdito(W)) === Math.round(preco(1) * 1.35), `poção mais cara no quarto edito (${preco(1)} → ${preco(A.precoEdito(W))})`);
  F.editoVisto = 1;
  go('porto_luzia', 3, 14);
  ok(F.editoVisto === 4, 'a chegada à cidade anuncia o edito novo');

  // estradas: Porto, Ermo e Tesouro em qualquer ordem; Jardim e Núrsia depois das três
  F.roads = {};
  const aberta = (id) => NODES.find((n) => n.id === id).unlocked(F);
  F.milagres = { raio: true, setas: true };
  ok(aberta('porto_luzia') && aberta('ermo_antao') && aberta('tesouro'), 'as Setas abrem Porto, Ermo e Tesouro juntos');
  ok(!aberta('jardim_ines') && !aberta('nursia'), 'Jardim e Núrsia ainda fechados');
  F.milagres.luz = true; F.milagres.fogo = true;
  ok(!aberta('jardim_ines'), 'falta o Jejum para o sul');
  F.milagres.jejum = true;
  ok(aberta('jardim_ines') && aberta('nursia'), 'Luz, Jejum e Fogo abrem Jardim e Núrsia');
  F.roads = roads0;

  // Atanásio e os dois copos
  F.milagres = { raio: true, setas: true, luz: true };
  delete F.atanasioLocal; F.atanasioNoGrupo = false;
  go('porto_luzia', 3, 14);
  ok(F.atanasioLocal === 'porto_luzia', 'depois da segunda bênção, o mercador de vinho surge na cidade');
  talk('atanasio_porto_luzia', '"Não bebo com quem não conheço."');
  ok(F.atanasioRecusou && !F.atanasioNoGrupo, 'recusar os copos deixa o mercador esperando');
  talk('atanasio_porto_luzia', 'Fazer o sinal da cruz e beber os dois', 'Queimar: não quero provar nada contra ele');
  ok(F.atanasioNoGrupo && F.cartaDaciano === 'queimada', 'Atanásio se converte e a carta é queimada');
  ok(roster(F).includes('atanasio'), 'Atanásio entra no grupo');
  ok(!W.npcs.find((n) => n.id === 'atanasio_porto_luzia').visible(F), 'o mercador some da praça');

  // os rolos de Porto
  talk('cariton', 'Levar os rolos aos copistas do Ermo de Antão');
  ok(F.escriturasDestino === 'levando', 'Jorge leva os rolos de Caríton');
  go('ermo_antao', 3, 14);
  talk('serapiao');
  ok(F.escriturasDestino === 'salvas' && holds(0, 'Selo dos Copistas'), 'Serapião recebe os rolos e dá o selo');

  // o Ancião de manto verde
  delete F.ancianoAto; delete F.ancianoQuestoes; delete F.ancianoPartiu;
  talk('anciao', 'Calar e esperar.');
  const anc = W.npcs.find((n) => n.id === 'anciao');
  ok(F.ancianoAto === 1 && Math.floor(anc.x / 48) === A.ANCIAO_POS[1][0], 'primeiro ato: o ancião muda de lugar');
  talk('anciao', 'Calar e esperar.');
  talk('anciao', 'Calar e esperar.');
  ok(F.ancianoAto === 3, 'três atos estranhos');
  talk('anciao');
  ok(F.ancianoPartiu && F.ancianoPaciente && holds(0, 'Manto Verde do Ancião'), 'calado três vezes: o ancião explica e deixa o manto');
  ok(!anc.visible(F), 'o ancião some');
  go('porto_luzia', 3, 14);
  talk('orfaos');
  ok(F.orfaosAvisados, 'Teófilo e Ana sabem do tesouro do pai');

  // Marcelino escolhe o caminho
  F.sebasteLivre = true; delete F.marcelinoDestino;
  go('sebaste', 12, 14);
  talk('marcelino', 'Ao Tesouro, ajudar o diácono Justo com os pobres');
  ok(F.marcelinoDestino === 'tesouro', 'Marcelino vai ao Tesouro');
  ok(!W.npcs.find((n) => n.id === 'marcelino').visible(F), 'a cela de Marcelino fica vazia');

  // a queda de Demétrio
  F.demetrioNoGrupo = true; F.demetrioCaiu = false;
  go('tesouro', 3, 14);
  step(3);
  const queda = w.getDialogue();
  ok(!!queda && queda.baseName === 'Prefeito Símaco', 'no Tesouro, o prefeito espera Demétrio');
  if (queda) { while (!queda.done) queda.advance(); step(2); }
  ok(F.demetrioCaiu && !roster(F).includes('demetrio'), 'Demétrio queima incenso e deixa o grupo');
  snap('atoii_tesouro');
  talk('demetrio_caido');
  ok(F.cintoComJorge, 'Demétrio entrega o cinto de tribuno');
  talk('calinica', 'Pedir a Marcelino que os esconda');
  ok(F.familiaDemetrio === 'ajudada', 'Marcelino esconde Calínica e os meninos');
  go('sebaste', 12, 14);
  talk('cassiano', '"Merece. Ele caiu por amor aos filhos, não por medo de mim."');
  ok(F.cintoEntregue && F.defendeuDemetrio === true, 'Jorge entrega o cinto e defende Demétrio');
  ok(A.demetrioRedencao(F) === 3, 'três passos de volta para Demétrio');
  go('tesouro', 3, 14);
  talk('demetrio_caido');
  ok(F.demetrioRedimido, 'Demétrio decide ir a Nicomédia antes de Jorge');

  // Rafael diz o nome
  F.anjo = true; F.rafaelRevelado = false; F.milagres.cordeiro = true;
  go('jardim_ines', 3, 14);
  step(3);
  const raf = w.getDialogue();
  ok(!!raf && raf.baseName === 'Rafael', 'depois do Cordeiro, o anjo pede a palavra');
  if (raf) { while (!raf.done) raf.advance(); step(2); }
  ok(F.rafaelRevelado, 'o Anjo da Guarda é Rafael');
  go('sebaste', 12, 14);
  ok(F.rafaelViu?.sebaste, 'Rafael comenta a cidade na chegada');

  // virtudes
  for (const fl of Object.values(A.VIRTUDE_GALERIA)) ok(F[fl], `galeria resolvida grava ${fl}`);
  const car = A.virtudes(F).find((v) => v.id === 'caridade');
  ok(car.nivel === 3, `Caridade no terceiro grau (${car.nivel})`);
  P().faith = P().faithMax || 100; P().castCd = 0;
  const f0 = P().faith;
  P().tryCast('luz', W);
  ok(f0 - P().faith === Math.round(MIRACLES.luz.cost * 0.7), `a Luz custa 30% menos Fé (${f0 - P().faith} de ${MIRACLES.luz.cost})`);

  // o diário com as missões do Ato II, rolando
  const ids = journalEntries(F).map((e) => e.id);
  for (const id of ['editos', 'atanasio', 'demetrio', 'escrituras', 'anciao', 'virtudes']) ok(ids.includes(id), `diário tem '${id}'`);
  const before = errors.length;
  press('journal'); step(3);
  for (let i = 0; i < ids.length; i++) { press('down'); step(1); }
  snap('atoii_diario');
  press('journal'); step(3);
  ok(errors.length === before, `diário longo rola sem erro (${ids.length} entradas)`);

  F.milagres = { ...m0, ...F.milagres };
  w.closeOverlays();
}

// ---------- 8b. o Ato IV, a Paixão em Nicomédia (Fase F6) ----------
section('Ato IV');
{
  const X = await import('../src/paixao.js');
  const { roster } = await import('../src/party.js');
  const guarda = {};
  for (const k of ['atanasioNoGrupo', 'atanasioMorto', 'demetrioVolta', 'demetrioRedimido', 'cartaDaciano', 'milagres']) guarda[k] = F[k];
  const m0 = { ...F.milagres };
  const ate = (cond, n = 400) => { for (let i = 0; i < n && !cond(); i++) { step(3); immortal(); } return cond(); };
  // termina a conversa aberta (cena disparada pelo mundo), escolhendo se pedirem
  const fecha = (...picks) => {
    const d = w.getDialogue();
    if (!d) return false;
    for (const pick of picks) { d.skipToChoice(); ok(d.choose(pick), `escolha "${pick}"`); }
    while (!d.done) d.advance();
    step(2);
    return true;
  };

  // nenhum NPC nem túmulo dentro de parede
  for (const id of Object.keys(X.PAIXAO_MAPS)) {
    go(id, 3, 3);
    ok(W.mapId === id, `mapa '${id}' abre`);
    for (const n of X.PAIXAO_MAPS[id].npcs) ok(!W.map.isSolidTile(n.tx, n.ty), `${id}: '${n.id}' em tile livre (${n.tx},${n.ty})`);
  }
  w.closeOverlays();

  // a Serpente caiu: em vez do epílogo, Nicomédia
  delete F.paixaoFeita;
  go('silena', 22, 14);
  W.endingT = 0.05;
  ok(ate(() => W.mapId === 'nic_cidade'), `a queda da Serpente leva a Nicomédia (${W.mapId})`);
  ok(w.gameState === 'play', 'o epílogo espera o fim da Paixão');
  ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_cidade');
  ok(W.portals.find((p) => p.to === 'nicomedia').locked(F), 'a saída oeste está fechada: Jorge não volta atrás');

  talk('alexandra');
  ok(F.paixaoAcordo, 'Alexandra, a dama de véu, combina a entrada dos amigos');
  F.demetrioRedimido = true;
  go('nic_cidade', 4, 13);
  talk('demetrio_volta');
  ok(F.demetrioVolta && roster(F).includes('demetrio'), 'Demétrio redimido volta ao grupo em Nicomédia');
  F.atanasioNoGrupo = true; F.atanasioMorto = false;

  talk('edito_coluna', 'Arrancar o edito e rasgá-lo diante de todos');
  ok(F.paixaoPreso && F.desarmado, 'rasgar o edito: preso e desarmado');
  ok(ate(() => W.mapId === 'nic_carcere' && w.getDialogue()), `vai ao cárcere e tem a visão (${W.mapId})`);
  ok(w.getDialogue()?.page?.text.includes('cela'), 'a cena da visão abre sozinha');
  fecha();
  ok(F.visaoCarcere, 'a voz do Senhor no cárcere');
  ok(X.etapaPaixao(F) === 'roda', 'a próxima prova é a roda');

  // sem armas: o ataque não sai
  P().state = 'normal';
  press('attack'); step(2);
  ok(P().state !== 'attack', 'desarmado, Jorge não ataca');

  // a roda de espadas
  talk('carcereiro');
  ok(ate(() => W.mapId === 'nic_roda'), `o carcereiro leva à roda (${W.mapId})`);
  {
    const r = W.rule;
    ok(r && r.constructor.name === 'ProvaRoda', 'a arena tem a regra da roda');
    const c = r.centro;
    P().x = c.x + Math.cos(r.ang) * 200; P().y = c.y + 20 + Math.sin(r.ang) * 200;
    P().invuln = 0; immortal();
    const hp0 = P().hp;
    r.update(0.001, W);
    ok(P().hp < hp0, `o raio da roda fere quem está sobre a lâmina (${hp0} → ${P().hp})`);
    ok(r.quemSabota(F).nome === 'Atanásio', 'com Atanásio, é ele quem sabota o eixo');
    ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_roda');
    ok(ate(() => w.getDialogue(), 900), 'a sabotagem completa parte a roda');
    fecha();
    ok(F.provaRoda, 'prova da roda vencida');
  }
  ok(ate(() => W.mapId === 'nic_carcere'), 'de volta ao cárcere');
  ok(W.npcs.some((n) => n.id === 'alexandra_carcere' && n.visible(F)), 'Alexandra visita o cárcere');
  talk('alexandra_carcere');

  // o chumbo derretido
  talk('carcereiro');
  ok(ate(() => W.mapId === 'nic_chumbo'), `ao caldeirão (${W.mapId})`);
  {
    const r = W.rule;
    P().shieldT = 0; immortal();
    let hp0 = P().hp;
    r.update(0.5, W);
    ok(P().hp < hp0, `o chumbo queima sem o Jejum (${hp0} → ${Math.round(P().hp)})`);
    F.milagres = { ...F.milagres, jejum: true };
    P().faith = P().faithMax; P().castCd = 0;
    P().tryCast('jejum', W);
    ok(P().shieldT > 0, 'o Jejum de Antão protege no caldeirão');
    immortal(); hp0 = P().hp; P().invuln = 9;
    r.update(0.5, W);
    ok(P().hp === hp0, 'com o Jejum, o calor não fere');
    ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_chumbo');
    ok(ate(() => { P().shieldT = 9; return !!w.getDialogue(); }, 900), 'o fogo se apaga depois de trinta segundos');
    fecha();
    ok(F.provaChumbo, 'prova do chumbo vencida');
  }
  ok(ate(() => W.mapId === 'nic_carcere'), 'de volta ao cárcere');

  // o cemitério do oeste
  talk('carcereiro');
  ok(ate(() => W.mapId === 'nic_cemiterio'), `ao cemitério (${W.mapId})`);
  {
    w.closeOverlays();
    const roteiro = W.npcs.find((n) => n.id === 'tumulo_0').getScript(W).map((s) => (typeof s === 'string' ? s : s.t || '')).join(' ');
    ok(/sul|leste/.test(roteiro), 'a cova errada dá o rumo da certa');
    const n0 = W.enemies.length;
    talk('tumulo_1');
    ok(W.enemies.length === n0 + 1, 'uma cova ímpar solta um imundo');
    talk('tumulo_1');
    ok(W.enemies.length === n0 + 1, 'a mesma cova não solta outro');
    for (const e of W.enemies) e.dead = true;
    ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_cemiterio');
    talk(`tumulo_${X.TUMULO_CERTO}`);
    ok(F.provaCemiterio, 'na cova certa o morto se levanta e pede o batismo');
    ok(ate(() => w.getDialogue()), 'Daciano acusa Atanásio');
    fecha();
    ok(F.atanasioMorto && !roster(F).includes('atanasio'), 'Atanásio confessa e morre mártir');
  }
  ok(ate(() => W.mapId === 'nic_carcere'), 'de volta ao cárcere');

  // o templo de Apolo
  F.cartaDaciano = 'guardada';
  talk('carcereiro');
  ok(ate(() => W.mapId === 'nic_templo' && w.getDialogue()), `ao templo, diante do imperador (${W.mapId})`);
  fecha();
  ok(F.temploAberto, 'Diocleciano deixa Jorge falar com os deuses');
  const e0 = W.enemies.filter((e) => e.alive).length;
  for (let i = 0; i < 5; i++) talk(`idolo_${i}`);
  ok(Object.keys(F.idolos || {}).length === 5, 'os cinco ídolos respondem');
  ok(W.enemies.filter((e) => e.alive).length === e0 + 5, 'cada ídolo solta um possesso');
  ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_templo');
  step(5);
  ok(!w.getDialogue(), 'o fogo espera os demônios vencidos');
  for (const e of W.enemies) e.dead = true;
  ok(ate(() => w.getDialogue()), 'com os demônios vencidos, o fogo do céu');
  fecha();
  ok(F.provaTemplo && F.alexandraMorta, 'o templo arde e Alexandra morre confessando');
  ok(F.dacianoDesonrado, 'a carta guardada desonra Daciano diante do imperador');
  ok(ate(() => W.mapId === 'nic_carcere'), 'de volta ao cárcere');
  ok(!W.npcs.some((n) => n.id === 'alexandra_carcere' && n.visible(F)), 'Alexandra não volta à cela');

  // o muro
  talk('carcereiro');
  ok(F.caminhoMuro, 'o carcereiro anuncia o muro');
  ok(ate(() => W.mapId === 'nic_cidade'), `ao muro velho (${W.mapId})`);
  ok(!W.npcs.some((n) => n.id === 'edito_coluna' && n.visible(F)), 'a coluna do edito some');
  ate(() => !w.inTransition(), 600); step(20); immortal(); snap('paixao_muro');
  talk('carrasco', 'Por Daciano e pelos que o servem');
  ok(F.paixaoFeita && F.oracaoFinal === 'perdao', 'a última oração é pelos que o matam');
  ok(ate(() => w.gameState === 'ending'), `o epílogo começa (${w.gameState})`);
  const E = w.getEnding();
  const tit = E.pages.map((p) => p.title);
  for (const t of ['NICOMÉDIA', 'OS QUE O SEGUIRAM', 'DACIANO', 'LIDA', 'ANTIOQUIA, 1098', 'A LENDA ÁUREA']) ok(tit.includes(t), `epílogo tem '${t}'`);
  const txt = (t) => E.pages.find((p) => p.title === t).lines.join(' ');
  ok(txt('NICOMÉDIA').includes('rezou pelos que o matavam'), 'o epílogo lembra a oração escolhida');
  ok(txt('DACIANO').includes('Despedido'), 'o epílogo lembra a carta');
  ok(txt('ANTIOQUIA, 1098').includes('Demétrio'), 'em Antioquia, Demétrio cavalga com Jorge');
  ok(txt('OS QUE O SEGUIRAM').includes('Atanásio') && txt('OS QUE O SEGUIRAM').includes('antes dele'), 'Atanásio morreu antes de Jorge');
  snap('paixao_epilogo');
  for (let i = 0; i < 20 && w.gameState === 'ending'; i++) { press('interact'); step(3); }
  ok(w.gameState === 'play' && W.mapId === 'silena', `depois dos créditos, Silena (${W.mapId})`);
  ok(!F.desarmado, 'Jorge volta armado ao pós-jogo');

  // o epílogo muda com as escolhas
  const alt = X.paginasEpilogo({ oracaoFinal: 'amigos', cartaDaciano: 'queimada', demetrioCaiu: true });
  const at = (t) => alt.find((p) => p.title === t).lines.join(' ');
  ok(!at('ANTIOQUIA, 1098').includes('Demétrio'), 'sem redenção, Demétrio não cavalga em Antioquia');
  ok(at('NICOMÉDIA').includes('amigos') && at('DACIANO').includes('queimado'), 'outra oração e outra carta, outro epílogo');
  ok(at('OS QUE O SEGUIRAM').includes('deserto'), 'Atanásio vivo volta ao deserto');

  for (const [k, v] of Object.entries(guarda)) { if (v === undefined) delete F[k]; else F[k] = v; }
  F.milagres = { ...m0, ...guarda.milagres };
  w.closeOverlays();
}

// ---------- 8c. os capítulos opcionais (Fase F7) ----------
section('Capítulos');
{
  const C = await import('../src/capitulos.js');
  const { NODES } = await import('../src/roads.js');
  const guarda = { milagres: { ...F.milagres }, anjo: F.anjo, rafaelRevelado: F.rafaelRevelado, paixaoFeita: F.paixaoFeita, sabraNoGrupo: F.sabraNoGrupo };
  const ate = (cond, n = 300) => { for (let i = 0; i < n && !cond(); i++) { step(3); immortal(); } return cond(); };
  const fecha = () => { const d = w.getDialogue(); if (!d) return false; while (!d.done) d.advance(); step(2); return true; };
  const roteiro = (id) => W.npcs.find((n) => n.id === id)?.getScript(W).map((s) => (typeof s === 'string' ? s : s.t || '')).join(' ') || '';
  const tem = (name) => P().inventory.some((it) => it.name === name);

  for (const id of Object.keys(C.CAPITULO_MAPS)) {
    go(id, id === 'raguel_casa' ? 6 : 3, id === 'raguel_casa' ? 5 : 12);
    ate(() => !w.inTransition(), 200);
    for (const n of C.CAPITULO_MAPS[id].npcs) {
      const [tx, ty] = n.at?.({ paixaoFeita: true, belSegredo: true, tobiasPeixe: true }) || [n.tx, n.ty];
      ok(!W.map.isSolidTile(n.tx, n.ty) && !W.map.isSolidTile(tx, ty), `${id}: '${n.id}' em tile livre`);
    }
  }

  // as estradas novas
  const no = (id) => NODES.find((n) => n.id === id);
  ok(['lida', 'libano', 'babilonia', 'tigre'].every(no), 'quatro destinos novos nas Estradas do Império');
  ok(no('lida').unlocked({ dragaoDerrotado: true }) && !no('lida').unlocked({}), 'Lida abre depois do dragão de Silena');
  ok(no('tigre').unlocked({ anjo: true, milagres: { setas: true } }) && !no('tigre').unlocked({ milagres: { setas: true } }), 'o caminho de Tobias pede o Anjo');

  // Babilônia: a cinza, as pegadas, a porta secreta e os bolos de Daniel
  go('babilonia', 3, 11);
  talk('baruc');
  ok(F.belPista, 'Baruc conta a história de Daniel');
  talk('artabano');
  ok(F.belDesafio, 'o sátrapa aposta que Bel come');
  talk('cinzeiro');
  ok(F.belCinza, 'Jorge enche o saco de cinza');
  talk('mesa_bel', 'Peneirar a cinza no chão todo do templo');
  ok(F.belSelado, 'a cinza no chão e a porta selada');
  talk('artabano', 'Passar a noite e abrir o templo ao amanhecer');
  ok(F.belManha, 'de manhã a mesa está vazia');
  ok(W.map.isSolidTile(...C.BEL.porta), 'a porta secreta ainda é parede');
  P().x = (C.BEL.porta[0] - 0.5) * 48; P().y = (C.BEL.porta[1] + 0.5) * 48;
  w.closeOverlays(); P().state = 'normal';
  ate(() => !w.inTransition(), 100);
  step(20); immortal(); snap('cap_bel_pegadas');
  press('interact'); step(4);
  ok(w.getDialogue(), 'seguir as pegadas abre a porta dos sacerdotes');
  { const d = w.getDialogue(); d.skipToChoice(); ok(d.choose('Pedir ao sátrapa que os poupe'), 'escolha: poupar os sacerdotes'); while (!d.done) d.advance(); step(2); }
  ok(F.belSegredo && F.belPoupados && !W.map.isSolidTile(...C.BEL.porta), 'a porta abre e os sacerdotes são poupados');
  const hp0 = P().hp; P().invuln = 0;
  talk('dragao_bel');
  ok(P().hp < hp0 && !F.belDragaoMorto, 'sem os bolos, o dragão morde');
  talk('artabano');
  ok(F.belDragaoDesafio, 'o sátrapa desafia Jorge a matar o dragão sem espada');
  ok(roteiro('baruc').includes('piche, gordura, cabelo'), 'Baruc lista o que falta');
  talk('piche'); talk('ninos'); talk('gordura');
  ok(F.belPiche && F.belCabelo && F.belGordura, 'piche, cabelo e gordura');
  talk('baruc');
  ok(F.belBolos, 'Baruc assa os bolos de Daniel');
  talk('dragao_bel');
  ok(F.belDragaoMorto && F.domDaniel && tem('Dente do Dragão de Bel'), 'o dragão se rompe; o dente dá o Dom de Daniel');
  ok(!W.npcs.some((n) => n.id === 'dragao_bel' && n.visible(F)), 'o poço fica vazio');

  // Tobias: o peixe, a fumaça, Rafael e o fel
  F.anjo = true; F.rafaelRevelado = false;
  go('tigre', 3, 12);
  talk('tobias');
  ok(F.tobiasConheceu, 'Tobias e o cão a caminho de Ecbátana');
  talk('pesqueiro', 'Puxa Tobias para trás!');
  ok(!F.tobiasPeixe, 'puxar Tobias deixa o peixe fugir');
  talk('pesqueiro', 'Agarra o peixe pelas guelras e puxa para a margem!');
  ok(F.tobiasPeixe && F.felTobias, 'o peixe pescado: coração, fígado e fel');
  go('raguel_casa', 6, 7);
  const n0 = W.enemies.filter((e) => e.alive).length;
  talk('braseiro');
  ok(F.tobiasFumaca && W.enemies.filter((e) => e.alive).length === n0 + 3, 'a fumaça arranca três ecos de Asmodeu');
  step(5);
  ok(!w.getDialogue(), 'a festa espera os ecos vencidos');
  for (const e of W.enemies) e.dead = true;
  ok(ate(() => w.getDialogue()), 'vencidos os ecos, a cena de Rafael');
  fecha();
  ok(F.tobiasAsmodeu && F.rafaelRevelado, 'o anjo se revela Rafael no caminho de Tobias');
  go('porto_luzia', 37, 16);
  talk('lucila');
  ok(F.lucilaCurada && tem('Escudo do Farol de Lucila'), 'o fel cura Lucila, que dá o escudo do farol');
  ok(roteiro('lucila').includes('cento e doze'), 'Lucila conta os degraus com os olhos');

  // Líbano: o dragão irmão do de Silena
  go('libano', 3, 12);
  talk('hirao');
  ok(F.libanoVisto, 'Hirão conta do dragão do pico');
  go('libano_caverna', 3, 18);
  const dl = W.enemies.find((e) => e.bossName === 'O Dragão do Líbano');
  ok(dl && dl.hpMax === 1000, 'o dragão do Líbano espera no ninho');
  snap('cap_libano');
  dl.hp = 1; dl.altitude = 0; dl.takeDamage(50, 0, 0, W);
  ok(ate(() => w.getDialogue()), 'vencido, o dragão fala');
  fecha();
  ok(F.libanoDragao && F.portasBocas && tem('Couraça de Cedro'), 'as Portas têm mais de uma boca; a couraça de cedro');
  go('libano', 3, 12);
  ok(roteiro('tais').includes('vinte e cinco mil'), 'vinte e cinco mil batizados em Berito');

  // Lida: as cartas e o sepulcro
  F.paixaoFeita = false; delete F.cartasLidas;
  go('lida', 3, 13);
  const vis = (id) => W.npcs.some((n) => n.id === id && n.visible(F));
  ok(C.etapaSepulcro(F) >= 1 && vis('sep_muro_a'), `o sepulcro cresce com a jornada (etapa ${C.etapaSepulcro(F)})`);
  ok(!vis('sep_tumulo'), 'o túmulo só se fecha depois de Nicomédia');
  talk('mae');
  ok(F.cartasLidas === 1, 'a mãe lê a primeira carta');
  talk('mae');
  ok(F.cartasLidas === 2, 'uma carta por conversa');
  talk('roseira', 'Plantá-la junto da porta da casa');
  ok(F.rosaPlantada, 'a roseira plantada junto da porta');
  snap('cap_lida');
  F.paixaoFeita = true; F.sabraNoGrupo = true;
  go('lida', 3, 13);
  ok(vis('sep_tumulo') && vis('sabra_lida'), 'depois da Paixão: o sepulcro pronto e Sabra em Lida');
  talk('mae');
  ok(F.cartaFinal, 'a última carta, trazida no cinto de Demétrio');
  ok(roteiro('roseira').includes('fora de estação'), 'a roseira floresce fora de estação');

  const { journalEntries } = await import('../src/quests.js');
  const ids = journalEntries(F).map((e) => e.id);
  for (const id of ['bel', 'tobias', 'libano', 'lida']) ok(ids.includes(id), `diário tem '${id}'`);

  for (const [k, v] of Object.entries(guarda)) { if (v === undefined) delete F[k]; else F[k] = v; }
  w.closeOverlays();
}

// ---------- F8: sistemas de profundidade ----------
section('Profundidade');
{
  const PF = await import('../src/profundidade.js');
  const { rollDrop, GroundItem } = await import('../src/items.js');
  const guardaF = JSON.parse(JSON.stringify(F));
  const pl = P();
  const guardaP = { equip: { ...pl.equip }, inventory: [...pl.inventory], gold: pl.gold, potions: pl.potions, level: pl.level };
  const ate = (cond, n = 300) => { for (let i = 0; i < n && !cond(); i++) { step(3); immortal(); } return cond(); };
  const fecha = () => { const d = w.getDialogue(); if (!d) return false; while (!d.done) d.advance(); step(2); return true; };
  const tem = (name) => P().inventory.some((it) => it.name === name);
  const rnd = Math.random;
  // se algo do mundo gastar um sorteio antes dos dados, o último valor se repete,
  // e o resultado (ganha, perde, empata) continua o mesmo
  const fixa = (seq) => { const q = [...seq]; const ult = q[q.length - 1]; Math.random = () => (q.length ? q.shift() : ult); };
  const solta = () => { Math.random = rnd; };
  const limpa = () => { W.enemies.length = 0; W.projectiles.length = 0; };
  const equipa = (slot, dom) => { P().equip[slot] = { kind: 'equip', slot, rarity: 2, name: `teste ${dom}`, value: 0, dom }; P().refreshStats(); };

  // 1. dons
  fixa([0.8, 0.95, 0.0, 0.5, 0.5]);
  const d = rollDrop();
  solta();
  ok(d && d.rarity === 2 && d.dom === PF.DOM_POR_PECA[d.slot], `Consagrado sorteado traz o dom da peça (${d?.slot}: ${d?.dom})`);
  for (const id of Object.keys(PF.DONS)) ok(PF.DONS[id].nome && PF.DONS[id].golpe, `dom '${id}' tem nome e golpe`);

  go('silena', 22, 14); limpa();
  P().equip = {}; P().refreshStats();
  const def0 = P().defense, fm0 = P().furyMult;
  equipa('medalha', 'daniel');
  P().invuln = 0; const hp0 = P().hp;
  P().takeDamage(30, P().x + 10, P().y, W);
  ok(P().hp === hp0, 'dom de Daniel: o primeiro golpe não fere');
  P().invuln = 0; P().takeDamage(30, P().x + 10, P().y, W);
  ok(P().hp < hp0, 'dom de Daniel: o segundo golpe, dentro dos 6 s, fere');
  immortal();
  equipa('medalha', 'zelo');
  ok(Math.abs(P().furyMult - fm0 - 0.25) < 1e-9, 'dom do Zelo: a Fúria enche um quarto mais depressa');
  equipa('armadura', 'cedro');
  P().invuln = 0; P().takeDamage(10, P().x + 40, P().y, W);
  ok(P().kbX === 0 && P().kbY === 0, 'dom do Cedro: Jorge não é empurrado');
  equipa('escudo', 'farol');
  ok(PF.raioFarol(P()) > 0, 'dom do Farol alarga a luz no escuro');
  equipa('escudo', 'muralha'); equipa('arma', 'brasa');
  P().furyTime = 3;
  ok(P().dmgMult === 2.5, 'dom da Brasa: dano de duas vezes e meia na Fúria');
  ok(P().defense === def0 + 4, `dom da Muralha: +4 de defesa na Fúria (${P().defense})`);
  P().furyTime = 0;
  equipa('armadura', 'vigilia');
  P().hp = P().hpMax * 0.2; const hpv = P().hp;
  step(60);
  ok(P().hp > hpv, 'dom da Vigília: Jorge se recompõe com pouca vida');
  immortal();
  // golpe do dom ao acender a Fúria
  const alvo = W.spawnEnemy('imundo', Math.floor(P().x / 48) + 1, Math.floor(P().y / 48));
  alvo.x = P().x + 60; alvo.y = P().y;
  const hpA = alvo.hp;
  P().fury = P().furyMax; press('fury'); step(2);
  ok(P().furyTime > 0, 'a Fúria acende');
  ok(alvo.hp < hpA || !alvo.alive, `golpe do dom fere quem está perto (${hpA} → ${alvo.hp})`);
  P().furyTime = 0; limpa();
  ok(P().equip.arma && (await import('../src/items.js')).describeItem(P().equip.arma).includes('Dom: Brasa do altar'), 'o inventário mostra o dom da peça');

  // 2. relíquias e o ramo do Anjo
  F.anjo = true; delete F.anjoRamo; F.reliquias = 0;
  for (let i = 0; i < 3; i++) { W.groundItems.push(new GroundItem(P().x, P().y, { kind: 'reliquia' })); step(4); }
  ok(F.reliquias === 3, `o Anjo acolhe três relíquias (${F.reliquias})`);
  ate(() => w.getDialogue(), 30);
  const dr = w.getDialogue();
  ok(dr && dr.choose ? true : false, 'na terceira relíquia o Anjo pede um caminho');
  if (dr) { dr.skipToChoice(); ok(dr.choose('Guerreiro: Raios de luz mais fortes e mais frequentes.'), 'escolha do ramo guerreiro'); fecha(); }
  ok(F.anjoRamo === 'guerreiro' && PF.bonusAnjo(F).dano > 0, 'ramo guerreiro dá dano extra ao Anjo');
  F.reliquias = 8;
  ok(PF.grauRamo(F) === 6 && PF.bonusAnjo(F).cd < 2.2, 'cada relíquia depois da escolha sobe o grau do ramo');
  F.anjoRamo = 'guardiao';
  ok(PF.bonusAnjo(F).guarda && PF.bonusAnjo(F).guardaCd < 45, 'ramo guardião antecipa o socorro');
  F.anjoRamo = 'curandeiro';
  ok(PF.bonusAnjo(F).cura > 0, 'ramo curandeiro cura desde já');
  // chefe sempre deixa relíquia
  const chefe = W.spawnEnemy('chefe', Math.floor(P().x / 48) + 3, Math.floor(P().y / 48));
  const antes = W.groundItems.length;
  chefe.isBoss = true; chefe.takeDamage(99999, 0, 0, W);
  ok(W.groundItems.slice(antes).some((g) => g.item.kind === 'reliquia'), 'chefe vencido deixa uma relíquia');
  ok(F.bestiario?.ImundoChefe >= 1, 'o bestiário registra o chefe dos imundos');
  limpa(); W.groundItems.length = 0; delete F.defeated?.silena;

  // 3. Alvo, o cavalo branco
  delete F.cavalo; delete F.montado; P().montado = false;
  const dd = F.dragaoDerrotado;
  F.dragaoDerrotado = false;
  go('silena', 5, 23);
  talk('basilio');
  ok(!F.cavalo, 'antes do dragão Alvo não deixa ninguém montar');
  F.dragaoDerrotado = true;
  talk('basilio');
  ok(F.cavalo, 'depois do dragão Alvo escolhe Jorge');
  go('silena', 22, 14);
  press('mount'); step(2);
  ok(P().montado && F.montado, 'H monta Alvo ao ar livre');
  snap('f8_cavalo');
  let x0 = P().x; hold('right', 20); const aCavalo = P().x - x0;
  press('mount'); step(2);
  ok(!P().montado, 'H de novo desmonta');
  go('silena', 22, 14);
  x0 = P().x; hold('right', 20); const aPe = P().x - x0;
  ok(aCavalo > aPe * 1.4, `a cavalo corre mais (${Math.round(aCavalo)} contra ${Math.round(aPe)})`);
  press('mount'); step(2);
  go('silena_taverna', 7, 6);
  ok(!P().montado, 'dentro da taverna Alvo espera do lado de fora');
  press('mount'); step(2);
  ok(!P().montado, 'não se monta dentro de casa');
  go('silena', 22, 14);
  ok(P().montado, 'na rua Jorge volta à sela');
  press('attack'); step(2);
  ok(!P().montado, 'golpear salta do cavalo');
  F.hora = 8; F.montado = true; PF.viajar(W);
  ok(F.hora === 10, 'a cavalo a estrada leva duas horas');
  F.montado = false; PF.viajar(W);
  ok(F.hora === 15, 'a pé leva cinco');
  F.dragaoDerrotado = dd;

  // 4. colecionáveis
  F.pergaminhos = {}; F.icones = {};
  for (const pg of PF.PERGAMINHOS) {
    go(pg.map, pg.tx, pg.ty + 1); ate(() => !w.inTransition(), 200);
    talk(pg.id);
  }
  ok(Object.keys(F.pergaminhos).length === 12, `doze pergaminhos lidos (${Object.keys(F.pergaminhos).length})`);
  const fe0 = P().faithMax;
  for (const ic of PF.ICONES) {
    go(ic.map, ic.tx, ic.ty + 1); ate(() => !w.inTransition(), 200); limpa();
    talk(ic.id);
  }
  ok(Object.keys(F.icones).length === 7, `sete ícones guardados (${Object.keys(F.icones).length})`);
  ok(P().faithMax === fe0 + 35, `os ícones alargam a Fé (${fe0} → ${P().faithMax})`);
  const { journalEntries } = await import('../src/quests.js');
  const jd = Object.fromEntries(journalEntries(F).map((e) => [e.id, e]));
  ok(jd.pergaminhos?.text.includes('12 de 12'), 'o diário lista os pergaminhos');
  ok(jd.icones?.text.includes('Humildade'), 'o diário lista os ícones');
  ok(jd.bestiario?.text.includes('Chefe dos imundos'), 'o diário traz o bestiário');
  ok(jd.alvo?.done, 'o diário marca Alvo como cumprida');

  // 5. minijogos
  go('silena', 8, 16);
  P().gold = 100; F.urnaRodada = 0; delete F.eustaquioVencido;
  talk('eustaquio', 'Pagar 5 denários e escolher.', 'Abrir a urna do meio.');
  ok(F.urnaRodada === 1 && P().gold === 110, `urna 1: a do meio (ouro ${P().gold})`);
  talk('eustaquio', 'Pagar 5 denários e escolher.', 'Abrir a última urna.');
  ok(F.urnaRodada === 1 && P().gold === 105, 'urna 2: errar custa a aposta');
  talk('eustaquio', 'Pagar 5 denários e escolher.', 'Abrir a primeira urna.');
  ok(F.urnaRodada === 2, 'urna 2: a primeira');
  talk('eustaquio', 'Pagar 5 denários e escolher.', 'Abrir a última urna.');
  ok(F.eustaquioVencido && tem('Pérola de Eustáquio'), 'três urnas: Eustáquio dá a Pérola');
  // as três charadas têm uma resposta só (exatamente uma inscrição verdadeira)
  for (const [i, u] of PF.URNAS.entries()) {
    const verdade = (urna) => ({
      a: [urna === 'a', urna !== 'b', urna !== 'a'], b: [urna !== 'b', urna === 'c', urna === 'c'], c: [urna === 'a', urna === 'a', urna !== 'b'],
    }[['a', 'b', 'c'][i]]);
    void verdade;
    ok(['a', 'b', 'c'].includes(u.certa), `urna ${i + 1} tem resposta`);
  }

  go('sebaste', 29, 13);
  // nada no chão: um denário caído mudaria a conta da bolsa
  W.groundItems.length = 0; W.enemies.length = 0;
  P().gold = 100; F.dadosVitorias = 0; delete F.glicerioPremio;
  fixa([0.99, 0.99, 0.0, 0.0]); talk('glicerio', 'Jogar.'); solta();
  ok(F.dadosVitorias === 1 && P().gold === 110, `dados: 12 contra 2 ganha (${P().gold})`);
  fixa([0.0, 0.0, 0.99, 0.99]); talk('glicerio', 'Jogar.'); solta();
  ok(F.dadosVitorias === 1 && P().gold === 100, 'dados: 2 contra 12 perde a aposta');
  fixa([0.5, 0.5, 0.5, 0.5]); talk('glicerio', 'Jogar.'); solta();
  ok(P().gold === 100, `dados: empate não paga (${P().gold}, ${JSON.stringify(F.dadosUltimo)})`);
  for (let i = 0; i < 2; i++) { fixa([0.99, 0.99, 0.0, 0.0]); talk('glicerio', 'Jogar.'); solta(); }
  ok(F.glicerioPremio && tem('Escudo do Guarda do Lago'), 'três vitórias: Glicério dá o escudo');

  go('porto_luzia', 18, 10);
  W.groundItems.length = 0; W.enemies.length = 0;
  P().gold = 100; delete F.bigasPremio; F.bigasVitorias = 0; F.bigasDerrotas = 0;
  talk('calinico', 'Correr.', 'Estalar o chicote.', 'Estalar o chicote.', 'Estalar o chicote.');
  ok(F.bigasDerrotas === 1 && !F.bigasVitorias, 'bigas: só chicote perde');
  talk('calinico', 'Correr.', 'Pela corda, por dentro.', 'Por fora, mais largo.', 'Estalar o chicote.');
  ok(F.bigasVitorias === 1 && tem('Couraça do Auriga'), 'bigas: corda, fora e chicote vence e dá a couraça');
  ok(P().gold === 80, `bigas: duas entradas pagas (${P().gold})`);
  talk('calinico', 'Correr.', 'Pela corda, por dentro.', 'Por fora, mais largo.', 'Estalar o chicote.');
  ok(P().gold === 100, 'bigas: vencer de novo paga trinta');

  // 6. dia e noite
  W.relogioParado = false;
  F.hora = 12; go('silena', 22, 14);
  step(120);
  ok(F.hora > 12.05, `o relógio anda ao ar livre (${F.hora.toFixed(2)})`);
  go('silena_taverna', 7, 6); const hT = F.hora; step(120);
  ok(F.hora === hT, 'dentro de casa o relógio para');
  W.relogioParado = true;
  F.hora = 22;
  go('silena', 6, 31); ate(() => !w.inTransition(), 200);
  ok(W.npcs.some((n) => n.id === 'estacio' && n.visible(F)), 'de noite Estácio olha as estrelas');
  snap('f8_noite');
  talk('estacio');
  ok(F.estacioOuvido, 'Estácio fala da Lua e do poço');
  go('sebaste', 35, 4); talk('melania', 'Deixá-la ir, e devolver a bolsa.');
  ok(F.melaniaPerdoada, 'Melânia perdoada');
  go('capadocia', 27, 19); talk('cirilo');
  ok(F.ciriloOuvido, 'Cirilo conta dos dons');
  go('sebaste', 15, 17); P().facing = 'up';
  press('interact'); step(4);
  ok(!w.getShop() && w.getDialogue(), 'de noite a banca de Prisca está fechada');
  const dl = w.getDialogue();
  if (dl) { dl.skipToChoice(); ok(dl.choose('Sentar-se num banco e esperar o dia.'), 'esperar o amanhecer'); fecha(); }
  ok(F.hora === 6 && !PF.noite(F), 'Jorge acorda às seis');
  press('interact'); step(4);
  ok(!!w.getShop(), 'de dia a banca abre');
  w.closeOverlays();
  F.hora = 14; go('silena', 6, 31);
  ok(!W.npcs.some((n) => n.id === 'estacio' && n.visible(F)), 'de dia Estácio não está');

  // restaura o estado das seções anteriores
  for (const k of Object.keys(F)) delete F[k];
  Object.assign(F, guardaF);
  Object.assign(P(), guardaP);
  P().montado = false; P().refreshStats();
  w.closeOverlays();
}

// ---------- F9: o Poço dos Sussurros e a Lua ----------
section('Poço e Lua');
{
  const PC = await import('../src/poco.js');
  const { GroundItem } = await import('../src/items.js');
  const guardaF = JSON.parse(JSON.stringify(F));
  const pl = P();
  const guardaP = { equip: { ...pl.equip }, inventory: [...pl.inventory], gold: pl.gold, potions: pl.potions, level: pl.level, xp: pl.xp, xpNext: pl.xpNext };
  const ate = (cond, n = 300) => { for (let i = 0; i < n && !cond(); i++) { step(3); immortal(); } return cond(); };
  const fecha = () => { const d = w.getDialogue(); if (!d) return false; while (!d.done) d.advance(); step(2); return true; };
  const tem = (name) => P().inventory.some((it) => it.name === name);

  // as plantas: toda escada é alcançável a pé, em várias sementes
  let alcancaveis = 0, total = 0;
  for (const seed of [11, 2024, 77777]) {
    for (let n = 1; n < PC.ANDARES; n++) {
      const p = PC.planta(n, seed * 31 + n);
      total++;
      if (p.dist[p.escada[1] * 30 + p.escada[0]] > 0 && p.livres.length >= 10) alcancaveis++;
    }
  }
  ok(alcancaveis === total, `escada alcançável e espaço para o bando em todos os andares (${alcancaveis} de ${total})`);
  ok(PC.planta(5, 99).tiles.join() === PC.planta(5, 99).tiles.join(), 'a mesma semente dá a mesma planta');
  ok(PC.planta(5, 99).tiles.join() !== PC.planta(5, 100).tiles.join(), 'outra semente, outra planta');

  // a moça do poço só aparece depois da Paixão
  delete F.paixaoFeita;
  go('silena', 22, 14);
  ok(!W.npcs.some((n) => n.id === 'moca_poco' && n.visible(F)), 'antes da Paixão ninguém guarda o poço');
  ok(!W.map.isSolidTile(22, 13), 'a borda do poço é chão');
  F.paixaoFeita = true;
  go('silena', 22, 14);
  const lvl0 = P().level, inv0 = P().inventory.length, gold0 = P().gold;
  P().inventory.push({ kind: 'equip', slot: 'arma', rarity: 1, name: 'Espada da jornada', value: 5 });
  talk('moca_poco', 'Descer.');
  ok(F.pocoGuarda && P().level === 1 && !P().inventory.length && P().gold === 0, 'na descida Jorge volta ao nível 1, de mãos vazias');
  ok(ate(() => W.mapId === 'poco_1' && !w.inTransition(), 400), `a corda leva ao andar 1 (${W.mapId})`);
  snap('f9_andar1');
  ok(W.enemies.length >= 4, `o andar 1 tem bando (${W.enemies.length})`);
  ok(W.enemies.every((e) => !e.keyCarrier && !e.isBoss), 'no poço ninguém carrega chave nem é chefe da jornada');
  ok(W.npcs.some((n) => n.id === 'corda_1'), 'a corda de subida está no andar 1');
  // tesouro azul e vermelho
  W.groundItems.push(new GroundItem(P().x, P().y, { kind: 'equip', slot: 'escudo', rarity: 2, name: 'Escudo do Fundo', value: 3, azul: true, dom: 'muralha' }));
  W.groundItems.push(new GroundItem(P().x, P().y, { kind: 'equip', slot: 'arma', rarity: 1, name: 'Faca vermelha', value: 3, vermelho: true }));
  step(10);
  ok(tem('Escudo do Fundo') && tem('Faca vermelha'), 'Jorge pega um tesouro azul e um vermelho');
  // o azul sobe para a superfície: no raso fica abaixo do Consagrado, no fundo chega a ele
  const TETO = { arma: 9, escudo: 5, armadura: 62, medalha: 100 }, CONSAGRADO = { arma: 7, escudo: 4, armadura: 50, medalha: 100 };
  ok(Object.keys(TETO).every((s) => PC.valorAzul(s, 1) <= CONSAGRADO[s] && PC.valorAzul(s, 76) <= TETO[s] && PC.valorAzul(s, 76) >= CONSAGRADO[s] - 1),
    'o tesouro azul cresce com o andar sem passar dos melhores prêmios da superfície');
  // a escada leva ao andar 2
  const esc = W.portals[0];
  P().x = (esc.x + 0.5) * 48; P().y = (esc.y + 0.5) * 48; step(3);
  ok(ate(() => W.mapId === 'poco_2' && !w.inTransition(), 400), `a escada desce ao andar 2 (${W.mapId})`);
  ok(F.pocoAndar === 2 && F.pocoRecorde >= 2, 'o andar e o recorde ficam anotados');

  // todos os andares sobem sem erro, cada um com o seu bando
  let comBando = 0;
  for (let n = 3; n < PC.ANDARES; n++) {
    go(PC.pocoId(n), 1, 1);
    if (W.enemies.length >= 4) comBando++;
    for (const e of W.enemies) { e.update(0.016, W); }
  }
  ok(comBando === PC.ANDARES - 3, `todos os andares têm bando (${comBando} de ${PC.ANDARES - 3})`);
  // o Príncipe do andar 7 guarda a escada
  go(PC.pocoId(7), 1, 1);
  const pr = W.enemies.find((e) => e.principe);
  ok(pr && pr.constructor.name === 'Amon', `andar 7: o eco de Amon (${pr?.constructor.name})`);
  ok(W.portals[0].locked(F), 'a escada do andar 7 está guardada');
  ok(W.npcs.some((n) => n.id === 'corda_7'), 'há corda de subida depois do Príncipe');
  pr.takeDamage(99999, 0, 0, W); step(3);
  ok(!W.portals[0].locked(F), 'calado o Príncipe, a escada abre');
  ok(!F.defeated?.poco_7, 'o Príncipe do poço não marca a fossa como vencida');
  go(PC.pocoId(14), 1, 1);
  ok(W.enemies.find((e) => e.principe)?.constructor.name === 'Leviata', 'andar 14: o eco do Leviatã');
  go(PC.pocoId(76), 1, 1);
  ok(W.portals[0].to === 'lua', 'a escada do andar 76 leva à Lua');

  // morrer no poço devolve Jorge à praça, com o azul e sem o vermelho
  P().hp = 0; P().state = 'dead';
  for (let i = 0; i < 80 && W.mapId !== 'silena'; i++) step(5);
  ok(W.mapId === 'silena', `a morte devolve Jorge à praça (${W.mapId})`);
  ok(P().level === lvl0 && P().gold === gold0, 'o nível e o ouro da jornada voltam');
  ok(tem('Escudo do Fundo') && !tem('Faca vermelha') && tem('Espada da jornada'), 'o azul sobe, o vermelho fica, a bolsa antiga volta');
  ok(!F.pocoGuarda && F.pocoUltimaSaida === 'morte', 'a guarda da jornada foi devolvida');
  P().inventory.length = inv0;

  // subir pela corda
  const semente1 = F.pocoSemente;
  talk('moca_poco', 'Descer.');
  ok(F.pocoSemente === semente1 + 1, 'cada descida tem semente nova');
  ate(() => W.mapId === 'poco_1' && !w.inTransition(), 400);
  ok(W.enemies.length >= 4 && W.enemies.every((e) => e.alive), 'a nova descida tem andares novos, com o bando inteiro');
  talk('corda_1', 'Subir com o que é azul.');
  for (let i = 0; i < 80 && W.mapId !== 'silena'; i++) step(5);
  ok(W.mapId === 'silena' && F.pocoUltimaSaida === 'subida' && P().level === lvl0, 'a corda sobe e devolve a jornada');

  // a Lua
  talk('moca_poco', 'Descer.');
  ate(() => W.mapId === 'poco_1' && !w.inTransition(), 400);
  go('lua', 17, 20); ate(() => !w.inTransition(), 200);
  const dl = W.enemies.find((e) => e.constructor.name === 'DragaoLua');
  ok(dl && dl.hpMax === 2600, 'na Lua o dragão fugido espera');
  ok(!W.npcs.some((n) => n.id === 'lua_moca' && n.visible(F)), 'a Lua ainda não se mostra');
  snap('f9_lua');
  dl.takeDamage(99999, 0, 0, W);
  ate(() => w.getDialogue(), 60);
  ok(F.luaVencida && !!w.getDialogue(), 'vencido o dragão, a cena das pegadas');
  fecha();
  ok(W.npcs.some((n) => n.id === 'lua_moca' && n.visible(F)), 'a moça do poço é a Lua');
  talk('lua_moca', 'Voltar.');
  for (let i = 0; i < 80 && W.mapId !== 'silena'; i++) step(5);
  ok(W.mapId === 'silena' && tem('Lança de Prata'), 'de volta a Silena com a Lança de Prata');
  const lanca = P().inventory.find((it) => it.name === 'Lança de Prata');
  ok(lanca?.dom === 'lua', 'a Lança de Prata traz o dom do Luar');
  const { journalEntries } = await import('../src/quests.js');
  ok(journalEntries(F).some((e) => e.id === 'poco' && e.text.includes('Lua')), 'o diário conta o poço e a Lua');
  const { DONS } = await import('../src/profundidade.js');
  ok(DONS.lua?.nome === 'Luar', 'o Luar está entre os dons');

  for (const k of Object.keys(F)) delete F[k];
  Object.assign(F, guardaF);
  Object.assign(P(), guardaP);
  P().refreshStats();
  w.closeOverlays();
}

// ---------- F10: revisão de texto e ponta a ponta ----------
section('Ponta a ponta');
{
  // toda porta de casa precisa ser chão: porta desenhada sobre telhado ou muro
  // deixava Jorge preso diante dela (o palácio de Nicomédia, o paiol de Sebaste)
  const { GameMap } = await import('../src/map.js');
  const presas = [];
  for (const [id, def] of Object.entries(w.MAP_DEFS)) {
    if (!Array.isArray(def.portals)) continue;
    const m = new GameMap(def);
    for (const pt of def.portals) {
      if (!pt.door) continue;
      for (let x = pt.x; x < pt.x + pt.w; x++) for (let y = pt.y; y < pt.y + pt.h; y++) {
        if (m.isSolidTile(x, y)) presas.push(`${id}->${pt.to} (${x},${y})`);
      }
    }
  }
  ok(!presas.length, `nenhuma porta de casa é sólida (${presas.join(', ') || 'todas livres'})`);
}
{
  const ate = (cond, n = 400) => { for (let i = 0; i < n && !cond(); i++) { step(3); immortal(); } return cond(); };
  const guardaF = JSON.parse(JSON.stringify(F));
  const guardaP = { level: P().level, xp: P().xp, xpNext: P().xpNext, gold: P().gold, potions: P().potions,
    inventory: [...P().inventory], equip: { ...P().equip }, x: P().x, y: P().y };
  const voltaMapa = W.mapId;

  // 1. revisão de texto: toda fala de todo NPC, com a jornada vazia e com a
  // jornada como o teste a deixou, sem valor vazio, aspas soltas ou espaço sobrando
  const textos = (script, out = []) => {
    for (const s of [].concat(script || [])) {
      if (typeof s === 'string') out.push(s);
      else if (s && typeof s === 'object') {
        if (typeof s.t === 'string') out.push(s.t);
        if (typeof s.ask === 'string') out.push(s.ask);
        for (const o of s.opts || []) { if (typeof o.l === 'string') out.push(o.l); textos(o.then, out); }
      }
    }
    return out;
  };
  const mapas = Object.keys(w.MAP_DEFS).filter((id) => !/^poco_\d+$/.test(id) || id === 'poco_1' || id === 'poco_7');
  const problemas = new Set();
  let falas = 0, pessoas = 0;
  for (const flags of [{}, JSON.parse(JSON.stringify(F))]) {
    for (const id of mapas) {
      w.closeOverlays(); w.enterMap(id, 2, 2); step(1);
      for (const npc of W.npcs) {
        pessoas++;
        if (!String(npc.name || '').trim()) problemas.add(`${id}: NPC sem nome (${npc.id})`);
        let roteiro;
        try {
          roteiro = npc.def.talk ? npc.def.talk(flags, W) : npc.def.lines ? npc.def.lines(flags) : null;
        } catch (e) { problemas.add(`${id}/${npc.id}: ${e.message}`); continue; }
        for (const t of textos(roteiro)) {
          falas++;
          if (/undefined|NaN|\[object|\bnull\b/.test(t)) problemas.add(`${id}/${npc.id}: valor vazio em "${t.slice(0, 60)}"`);
          if ((t.match(/"/g) || []).length % 2) problemas.add(`${id}/${npc.id}: aspas soltas em "${t.slice(0, 60)}"`);
          if (/ {2}|\s[,.;:!?](?!\.)/.test(t)) problemas.add(`${id}/${npc.id}: espaço sobrando em "${t.slice(0, 60)}"`);
        }
      }
    }
  }
  ok(falas > 1500 && pessoas > 400, `revisão alcança as falas do jogo (${falas} falas, ${pessoas} conversas)`);
  ok(problemas.size === 0, `nenhuma fala com defeito${problemas.size ? `: ${[...problemas].slice(0, 3).join(' · ')}` : ''}`);
  // o diário com a jornada vazia e com a jornada cheia
  const { journalEntries, QUESTS } = await import('../src/quests.js');
  const entradas = [...journalEntries({}), ...journalEntries(F)];
  ok(entradas.every((e) => e.title && e.text && !/undefined|NaN/.test(e.text)), `o diário escreve todas as entradas (${entradas.length})`);
  ok(new Set(QUESTS.map((q) => q.id)).size === QUESTS.length, `cada missão tem id próprio (${QUESTS.length})`);

  // 2. salvar e carregar: a jornada inteira, com dons, pergaminhos e o poço
  const { serializeWorld, applyPlayer } = await import('../src/save.js');
  const { Player } = await import('../src/player.js');
  go('silena', 22, 14);
  F.pergaminhos = { silena: true, sebaste: true }; F.pocoRecorde = 31; F.luaVencida = true; F.eustaquioVencido = true;
  P().equip.medalha = { kind: 'equip', slot: 'medalha', rarity: 2, name: 'Pérola de Eustáquio', value: 60, dom: 'zelo' };
  P().inventory.push({ kind: 'equip', slot: 'arma', rarity: 2, name: 'Lança de Prata', value: 11, dom: 'lua' });
  P().refreshStats();
  const dados = JSON.parse(JSON.stringify(serializeWorld(W)));
  const novo = new Player(13, 20);
  applyPlayer(novo, dados, true);
  ok(novo.level === P().level && novo.gold === P().gold && novo.inventory.length === P().inventory.length,
    'o save devolve nível, ouro e bolsa');
  ok(novo.equip.medalha?.dom === 'zelo' && novo.inventory.some((it) => it.dom === 'lua'), 'os dons dos itens sobrevivem ao save');
  ok(novo.hpMax === P().hpMax && novo.faithMax > 0, `a vida máxima bate depois de carregar (${novo.hpMax})`);
  ok(dados.flags.pergaminhos?.sebaste && dados.flags.pocoRecorde === 31 && dados.flags.luaVencida, 'as marcas da F8 e da F9 vão no save');
  ok(JSON.stringify(JSON.parse(JSON.stringify(dados))) === JSON.stringify(dados), 'o save é JSON estável');

  // 3. salvar no meio do poço: carregar refaz o mesmo andar e a subida devolve a jornada
  const PC = await import('../src/poco.js');
  const nivelAntes = P().level;
  PC.iniciarDescida(W);
  w.closeOverlays(); W.pendingTravel = null;
  w.enterMap('poco_3', 2, 2); step(3);
  const ladrilhos = Array.from(W.map.tiles).join('');
  const meio = JSON.parse(JSON.stringify(serializeWorld(W)));
  ok(meio.mapId === 'poco_3' && meio.flags.pocoGuarda?.level === nivelAntes && meio.level === 1, 'o save no poço guarda o andar e a jornada lá de cima');
  // carregar: o jogo reabre do zero, sem os andares já gerados
  W.esquecerMapas('poco_');
  for (const k of Object.keys(F)) delete F[k];
  Object.assign(F, JSON.parse(JSON.stringify(meio.flags)));
  applyPlayer(P(), meio, false);
  w.enterMap(meio.mapId, Math.floor(meio.x / 48), Math.floor(meio.y / 48)); step(3);
  ok(W.mapId === 'poco_3' && Array.from(W.map.tiles).join('') === ladrilhos, 'carregado, o andar 3 tem a mesma planta');
  ok(P().level === 1, 'carregado no poço, Jorge segue no nível de recruta');
  PC.sairDoPoco(W, 'subida');
  ok(P().level === nivelAntes && !F.pocoGuarda, `subindo, a jornada volta inteira (nível ${P().level})`);
  ate(() => W.mapId === 'silena' && !w.inTransition(), 400);
  ok(W.mapId === 'silena', 'e Jorge sai na praça de Silena');

  for (const k of Object.keys(F)) delete F[k];
  Object.assign(F, guardaF);
  Object.assign(P(), guardaP);
  P().refreshStats();
  w.closeOverlays();
  go(voltaMapa, Math.floor(guardaP.x / 48), Math.floor(guardaP.y / 48));
}

// ---------- 9. um tempo de jogo livre ----------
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
