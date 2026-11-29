// Missões e o Diário de Jorge (tecla N).
//
// O estágio de cada missão é DERIVADO das flags do mundo, não guardado à parte:
// assim o diário nunca contradiz o que aconteceu, e saves antigos já abrem com
// as missões do Ato I no ponto certo. Cada missão lista seus estágios em ordem;
// vale o último cujo `when` for verdadeiro. O estágio com `done` encerra.

import { VIEW_W, VIEW_H } from './constants.js';
import { PROF_QUESTS } from './profundidade.js';
import { POCO_QUESTS } from './poco.js';
import { EDITOS, editoNivel, bencaosII, virtudes, demetrioRedencao } from './atoii.js';

export const QUESTS = [
  {
    id: 'prologo', title: 'Filho de Gerôncio', main: true,
    stages: [
      { when: (f) => f.infConheceu,
        text: 'A ovelha Nívea fugiu para o riacho, a leste da aldeia. O presbítero Teódulo espera o menino Jorge na igreja para ensinar o salmo do pastor.' },
      { when: (f) => f.infSoldados,
        text: 'Os soldados do governador vieram buscar Gerôncio, que se recusou a sacrificar. Policrônia arruma o pão para a fuga.' },
      { when: (f) => f.infFim,
        text: 'Anos depois, em Nicomédia, Jorge é tribuno da guarda. Demétrio o espera no pátio de treino, a sudoeste da praça.' },
      { when: (f) => f.prolTreino,
        text: 'O pregoeiro Fausto vai ler um edito na fonte da praça.' },
      { when: (f) => f.prologoEdito,
        text: 'O primeiro edito foi lido: igrejas derrubadas, livros queimados. O governador Daciano chama Jorge ao palácio, ao norte da praça.' },
      { when: (f) => f.prolDaciano,
        text: 'Daciano manda Jorge à Líbia, a uma cidade chamada Silena, que tem um problema com uma besta. Antes da estrada, uma noite no quartel, a noroeste.' },
      { when: (f) => f.prologoFeito, done: true,
        text: 'Miguel apareceu em sonho. Jorge partiu de Nicomédia rumo à Líbia, levando o lenço de púrpura da dama de véu.' },
    ],
  },
  {
    id: 'sorteio', title: 'O sorteio de Silena', main: true,
    stages: [
      { when: () => true,
        text: 'Sabra foi sorteada para o dragão pela terceira vez seguida. A urna fica na praça, guardada pelo soldado Marcos. Ninguém tira o mesmo nome três vezes por acaso.' },
      { when: (f) => f.pistaUrna,
        text: 'As tabuinhas da urna têm um entalhe quase invisível no canto. Alguém sabe quais nomes vai tirar. O escriba Hermógenes guarda no templo o registro de todos os sorteios.' },
      { when: (f) => f.pistaRegistro,
        text: 'O registro do templo não deixa dúvida: cada família sorteada tinha contrariado Tarquício, o áugure que preside o sorteio. Leve as provas ao rei, no palácio ao norte da praça.' },
      { when: (f) => f.reiConvencido,
        text: 'O rei mandou prender o áugure. O mordomo Calisto entregou a chave da casa dele, a leste da praça. Tarquício não está lá: procure por onde ele saiu.' },
      { when: (f) => f.alcapaoAberto,
        text: 'As duas alavancas do escritório abriram um alçapão. Tarquício desceu ao porão.' },
      { when: (f) => f.augureVencido,
        text: 'Tarquício caiu de joelhos no porão. O destino dele está nas tuas mãos.' },
      { when: (f) => f.augureDestino, done: true,
        text: (f) => f.augureDestino === 'rei'
          ? 'A fraude foi exposta e Tarquício está preso no palácio. Silena sabe agora que o sorteio era obra de um homem. Mas o dragão continua no pântano.'
          : 'A fraude foi exposta. Jorge deixou Tarquício ir embora a pé pela estrada do oeste, sem nada. Mas o dragão continua no pântano.' },
    ],
  },
  {
    id: 'dragao', title: 'A besta do pântano', main: true,
    stages: [
      { when: () => true,
        text: 'O dragão vive num covil a leste do pântano, ao sul de Silena. Sob a cidade dormem as catacumbas dos mártires, mas os imundos levaram a chave do portão.' },
      { when: (f) => f.temChave,
        text: 'Gólgor caiu e a chave das catacumbas é tua. O portão fica no extremo sul do pântano.' },
      { when: (f) => f.catacumbasAbertas,
        text: 'As catacumbas estão abertas. O fresco da entrada fala de quatro viventes e de uma ordem. No santuário repousa a relíquia de Santa Bárbara.' },
      { when: (f) => f.milagres?.raio,
        text: 'O Círio de Bárbara arde na tua mão. O covil do dragão fica a leste do pântano.' },
      { when: (f) => f.dragaoDerrotado,
        text: 'O dragão está vencido e manso, preso pelo cinto de Sabra. Fala com ele na praça de Silena: a cidade inteira espera para ver.' },
      { when: (f) => f.silenaBatizada, done: true,
        text: 'Silena creu e foi batizada. Onde a besta morreu brotou uma fonte. Os batedores dizem que a estrada a leste reabriu, rumo a Forte Sebaste.' },
    ],
  },
  {
    id: 'ferreiro', title: 'O filho do ferreiro',
    stages: [
      { when: (f) => f.qQuinto,
        text: 'Quinto, filho de Rufo e Júlia, sumiu na lua passada. Todos dizem que o dragão o levou. Júlia não acredita: o menino brincava de explorar as catacumbas.' },
      { when: (f) => f.quintoAchado,
        text: 'Quinto estava vivo, escondido num ossário das catacumbas, atrás de uma parede que só o Círio revelou. Ele já subiu para casa. Fala com Rufo.' },
      { when: (f) => f.quintoPago, done: true,
        text: 'Quinto voltou para a forja. Rufo pagou com o que tinha de melhor e Júlia reza por ti todas as noites.' },
    ],
  },
  {
    id: 'ovelha', title: 'A última ovelha',
    stages: [
      { when: (f) => f.qOvelha,
        text: 'O pastor Zenão já deu ao dragão quase todo o rebanho. A última ovelha, Branca, fugiu para o pântano. Ele pede que Jorge a traga de volta.' },
      { when: (f) => f.ovelhaAchada,
        text: 'Branca vem atrás de Jorge. A viúva Domna, com três filhos e nenhum leite, também pediu uma ovelha. A quem entregar?' },
      { when: (f) => f.ovelhaDestino, done: true,
        text: (f) => f.ovelhaDestino === 'zenao'
          ? 'Branca voltou para Zenão. Ele diz que vai recomeçar o rebanho nos campos da Capadócia.'
          : 'Branca ficou com a viúva Domna. Os filhos dela terão leite. Zenão ficou sem nada, mas não disse uma palavra contra.' },
    ],
  },
  {
    id: 'nicanor', title: 'O preço de Nicanor',
    stages: [
      { when: (f) => f.qNicanor,
        text: 'O cambista Nicanor vende aos ricos de Silena a promessa de que os nomes deles nunca sairão na urna. Ele ofereceu a Jorge uma parte do lucro para ficar calado.' },
      { when: (f) => f.nicanorDestino, done: true,
        text: (f) => f.nicanorDestino === 'denunciado'
          ? 'Nicanor foi denunciado ao rei e devolveu o dinheiro aos que enganou. A praça inteira soube.'
          : 'Jorge aceitou as moedas de Nicanor. O cambista sorri cada vez que o vê.' },
    ],
  },
  {
    id: 'paiol', title: 'O paiol de Sebaste',
    stages: [
      { when: (f) => f.demetrioNoGrupo,
        text: 'Demétrio, tribuno da coorte do edito, marcha agora com Jorge. A caserna do meio de Forte Sebaste desabou por dentro: lá ficaram o escudo de Marcelino, um bloco de granito que nem quatro homens movem e a mula Teimosa.' },
      { when: (f) => f.demetrioNoGrupo && f.sabraNoGrupo,
        text: 'Com Sabra e Demétrio no grupo, o paiol tem solução: o Aríete de Demétrio (T) derruba muro rachado e empurra granito; o Cinto de Sabra (T) laça a mula. Duas placas pesadas seguram o selo.' },
      { when: (f) => f.paiolAberto, done: true,
        text: 'O selo do paiol se abriu sob o granito e a mula. O escudo de Marcelino saiu do entulho.' },
    ],
  },

  // ---------- Ato II (Fase F5) ----------
  {
    id: 'editos', title: 'Os editos de Diocleciano', main: true,
    stages: [
      { when: (f) => bencaosII(f) >= 1,
        text: (f) => `Cada bênção das fossas traz o edito seguinte às cidades. Já são ${editoNivel(f)} de quatro. O último: ${EDITOS[editoNivel(f)]} Os pregoeiros leem, os preços sobem, e as pessoas mudam de conversa.` },
      { when: (f) => editoNivel(f) >= 4, done: true,
        text: 'O quarto edito chegou a todas as cidades: todos sacrificarão, sob pena de morte. Não há mais para onde fugir. O caminho agora é Nicomédia.' },
    ],
  },
  {
    id: 'atanasio', title: 'O mercador de vinho',
    stages: [
      { when: (f) => !!f.atanasioLocal,
        text: (f) => `Um mercador de vinho de barba tingida oferece dois copos de graça a Jorge, na praça de ${CIDADE[f.atanasioLocal] || 'uma cidade'}. Um vinho é mais escuro que o outro.` },
      { when: (f) => f.atanasioNoGrupo, done: true,
        text: (f) => `O mercador era Atanásio, o mago de Daciano, e os copos tinham veneno. Jorge bebeu os dois e nada sofreu. Atanásio converteu-se e caminha com o grupo. A carta de Daciano foi ${f.cartaDaciano === 'queimada' ? 'queimada' : 'guardada como prova'}.` },
    ],
  },
  {
    id: 'demetrio', title: 'O incenso de Demétrio', main: true,
    stages: [
      { when: (f) => f.demetrioCaiu,
        text: 'No Tesouro, diante da família presa, Demétrio queimou incenso ao imperador e deixou o grupo. Está sentado junto ao muro, a oeste da praça. Calínica e os meninos perderam a casa.' },
      { when: (f) => f.demetrioCaiu && (f.cintoComJorge || f.cintoEntregue),
        text: (f) => `Demétrio entregou a Jorge o cinto de tribuno, para levar a Cassiano em Sebaste. ${f.familiaDemetrio === 'ajudada' ? 'A família dele já tem um teto.' : 'Calínica e os meninos ainda precisam de ajuda.'} Ele ainda pode voltar: ${demetrioRedencao(f)} de 3 passos dados.` },
      { when: (f) => f.demetrioRedimido, done: true,
        text: 'Demétrio decidiu ir a Nicomédia antes de Jorge, para dar diante dos irmãos de armas a resposta que não deu no Tesouro.' },
    ],
  },
  {
    id: 'escrituras', title: 'Os rolos de Porto',
    stages: [
      { when: (f) => f.caritonConheceu,
        text: 'Caríton, o cambista de Porto, esconde debaixo da mesa os rolos do bispo. O segundo edito paga oitenta denários a quem os entregar.' },
      { when: (f) => f.escriturasDestino === 'levando',
        text: 'Jorge leva os rolos de Porto ao Ermo de Antão. O irmão Serapião, copista, vive nas celas ao sul do poço.' },
      { when: (f) => ['salvas', 'denunciadas', 'queimadas'].includes(f.escriturasDestino), done: true,
        text: (f) => ({
          salvas: 'Os rolos chegaram aos copistas do Ermo. Serão três cópias de cada um, em três esconderijos.',
          denunciadas: 'Jorge denunciou Caríton. Os rolos foram ao fogo, e o selo do prefeito abre preço de amigo no Tesouro.',
          queimadas: 'O quarto edito chegou antes de uma decisão. Os guardas acharam o baú de Caríton e queimaram tudo no cais.',
        })[f.escriturasDestino] },
    ],
  },
  {
    id: 'anciao', title: 'O Ancião de manto verde',
    stages: [
      { when: (f) => (f.ancianoAto || 0) >= 1,
        text: 'No Ermo, um velho de manto verde aceitou que Jorge andasse com ele, desde que não perguntasse nada. Ele faz coisas estranhas. Procura-o de novo pelo deserto.' },
      { when: (f) => f.ancianoPartiu && !f.orfaosAvisados,
        text: 'O ancião explicou os três atos e sumiu. Sob o muro reerguido no Ermo estão as moedas de Teófilo e Ana, os órfãos que pedem esmola no cais de Porto.' },
      { when: (f) => f.ancianoPartiu && f.orfaosAvisados, done: true,
        text: 'Teófilo e Ana sabem do tesouro do pai. Compraram uma rede.' },
    ],
  },
  {
    id: 'bel', title: 'As ruínas de Bel',
    stages: [
      { when: (f) => f.belDesafio,
        text: 'Na Babilônia, o sátrapa Artabano apostou que Bel come as oferendas. Baruc lembra o que Daniel fez: cinza no chão do templo, antes de o selarem.' },
      { when: (f) => f.belManha,
        text: 'De manhã a mesa estava vazia e o chão cheio de pegadas. Elas vão até a parede leste do templo.' },
      { when: (f) => f.belDragaoDesafio,
        text: (f) => `Bel era bronze, mas o dragão do poço come e morde. Baruc faz os bolos de Daniel com piche, gordura e cabelo${f.belBolos ? ', e os bolos estão prontos' : ''}.` },
      { when: (f) => f.belDragaoMorto, done: true,
        text: (f) => `O dragão de Bel engoliu os bolos e se rompeu. O sátrapa fechou o templo${f.belPoupados ? ', e os sacerdotes poupados plantam cevada' : ''}. O Dente do Dragão ensina o Dom de Daniel.` },
    ],
  },
  {
    id: 'tobias', title: 'O caminho de Tobias',
    stages: [
      { when: (f) => f.tobiasConheceu,
        text: 'Junto ao Tigre, Tobias, descendente do antigo, vai casar com Sara em Ecbátana. Os noivos daquela casa morrem. Desce à margem do rio com ele.' },
      { when: (f) => f.tobiasPeixe,
        text: 'O peixe do Tigre foi pescado. O coração e o fígado, queimados na casa de Raguel, expulsam o demônio. O fel ficou com Jorge.' },
      { when: (f) => f.tobiasAsmodeu,
        text: (f) => (f.lucilaCurada ? 'A casa de Raguel tem festa. O fel abriu os olhos de Lucila, no Porto.' : 'A casa de Raguel tem festa. Resta o fel: alguém no Porto de Luzia não enxerga há muitos anos.') },
      { when: (f) => f.tobiasAsmodeu && f.lucilaCurada, done: true,
        text: 'A casa de Raguel tem festa, e Lucila, no Porto, vê o mar outra vez. Deu a Jorge o escudo do marido.' },
    ],
  },
  {
    id: 'libano', title: 'O dragão do Líbano',
    stages: [
      { when: (f) => f.roads?.libano || f.libanoVisto,
        text: 'Nos montes do Líbano, perto de Berito, um dragão desceu à caverna do pico e come os rebanhos.' },
      { when: (f) => f.libanoDragao, done: true,
        text: 'O dragão do Líbano morreu dizendo que as Portas têm mais de uma boca. Vinte e cinco mil desceram ao rio de Berito para o batismo.' },
    ],
  },
  {
    id: 'lida', title: 'A casa em Lida',
    stages: [
      { when: (f) => f.maeVisitada || (f.cartasLidas || 0) > 0,
        text: (f) => `Policrônia, mãe de Jorge, guarda as cartas dele numa caixa de cedro. Já leu ${f.cartasLidas || 0}. No fundo do quintal, um canteiro levanta um sepulcro.` },
      { when: (f) => f.paixaoFeita, done: true,
        text: 'O sepulcro de Lida está pronto, sem nome. A roseira junto da porta floresceu fora de estação.' },
    ],
  },
  ...PROF_QUESTS,
  ...POCO_QUESTS,
  {
    id: 'virtudes', title: 'Virtudes de Jorge',
    stages: [
      { when: (f) => virtudes(f).some((v) => v.nivel > 0),
        text: (f) => virtudes(f).filter((v) => v.nivel > 0)
          .map((v) => `${v.nome} ${'✦'.repeat(v.nivel)}`).join('; ')
          + '. Cada grau de uma virtude barateia em um décimo a Fé do milagre que lhe corresponde.' },
    ],
  },
];

const CIDADE = {
  sebaste: 'Forte Sebaste', porto_luzia: 'Porto de Luzia', ermo_antao: 'Ermo de Antão',
  tesouro: 'Distrito do Tesouro', jardim_ines: 'Jardim de Inês', nursia: 'Núrsia',
};

export function questStage(q, flags) {
  let idx = -1;
  q.stages.forEach((s, i) => { if (s.when(flags)) idx = i; });
  return idx;
}

function stageText(s, flags) {
  return typeof s.text === 'function' ? s.text(flags) : s.text;
}

// lista para o diário: missões abertas primeiro, as cumpridas no fim
export function journalEntries(flags) {
  const out = [];
  for (const q of QUESTS) {
    const i = questStage(q, flags);
    if (i < 0) continue;
    const s = q.stages[i];
    out.push({ id: q.id, title: q.title, main: !!q.main, done: !!s.done, text: stageText(s, flags) });
  }
  return out.sort((a, b) => (a.done - b.done) || (b.main - a.main));
}

// avisa na tela quando uma missão começa ou avança
export class QuestTracker {
  constructor() {
    this.seen = null;
    this.notice = null; // { title, label, t }
  }

  update(dt, world) {
    if (this.notice) {
      this.notice.t -= dt;
      if (this.notice.t <= 0) this.notice = null;
    }
    const f = world.flags;
    const now = Object.fromEntries(QUESTS.map((q) => [q.id, questStage(q, f)]));
    if (!this.seen) { this.seen = now; return; } // primeiro quadro: só memoriza
    for (const q of QUESTS) {
      if (now[q.id] > this.seen[q.id]) {
        const s = q.stages[now[q.id]];
        const label = s.done ? 'Missão cumprida' : this.seen[q.id] < 0 ? 'Nova missão' : 'Diário atualizado';
        this.notice = { title: q.title, label, t: 3.2 };
      }
    }
    this.seen = now;
  }

  // ao carregar um save ou trocar de jogo, não anuncia o que já estava feito
  reset() { this.seen = null; this.notice = null; }
}

export function renderQuestNotice(ctx, tracker) {
  const n = tracker.notice;
  if (!n) return;
  const a = Math.min(1, n.t / 0.4, (3.2 - n.t) / 0.3);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.font = 'bold 15px Georgia, serif';
  const w = Math.max(240, ctx.measureText(n.title).width + 60);
  const x = VIEW_W - w - 16, y = 70;
  ctx.fillStyle = 'rgba(14, 9, 5, 0.9)';
  ctx.fillRect(x, y, w, 50);
  ctx.strokeStyle = '#8a7442';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, w - 4, 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9a8a62';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(`✎ ${n.label} (N — diário)`, x + 14, y + 19);
  ctx.fillStyle = '#e8c860';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(n.title, x + 14, y + 39);
  ctx.restore();
}

function wrap(ctx, text, maxW) {
  const out = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; }
    else line = test;
  }
  if (line) out.push(line);
  return out;
}

// o diário: pergaminho com as missões, a selecionada aberta por inteiro
export function renderJournal(ctx, flags, sel) {
  const list = journalEntries(flags);
  ctx.save();
  ctx.fillStyle = 'rgba(6, 4, 2, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 90, y = 50, w = VIEW_W - 180, h = VIEW_H - 100;
  ctx.fillStyle = '#e4d4a8';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6a5430';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#4a3418';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Diário de Jorge', x + w / 2, y + 38);

  const lx = x + 26, lw = 270;
  ctx.textAlign = 'left';
  if (!list.length) {
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = '#6a5430';
    ctx.fillText('Nada anotado ainda.', lx, y + 80);
  }
  const s = Math.min(sel, list.length - 1);
  // cabem 11 linhas: a lista rola junto com a seleção
  const ROWS = 11;
  const off = Math.max(0, Math.min(s - ROWS + 1, list.length - ROWS));
  if (off > 0 || list.length > ROWS) {
    ctx.font = '11px Georgia, serif';
    ctx.fillStyle = '#7a6440';
    if (off > 0) ctx.fillText('▲', lx + lw - 24, y + 56);
    if (off + ROWS < list.length) ctx.fillText('▼', lx + lw - 24, y + 74 + ROWS * 30 - 12);
  }
  list.forEach((q, i) => {
    if (i < off || i >= off + ROWS) return;
    const ly = y + 74 + (i - off) * 30;
    if (i === s) {
      ctx.fillStyle = 'rgba(138, 100, 40, 0.25)';
      ctx.fillRect(lx - 8, ly - 19, lw, 27);
    }
    ctx.font = (i === s ? 'bold ' : '') + '15px Georgia, serif';
    ctx.fillStyle = q.done ? '#8a7a5a' : q.main ? '#7a2a14' : '#3a2810';
    ctx.fillText(`${q.done ? '✓' : q.main ? '✝' : '•'} ${q.title}`, lx, ly);
  });

  if (list[s]) {
    const q = list[s];
    const tx = lx + lw + 24, tw = x + w - tx - 26;
    ctx.strokeStyle = 'rgba(106, 84, 48, 0.5)';
    ctx.beginPath();
    ctx.moveTo(tx - 12, y + 56);
    ctx.lineTo(tx - 12, y + h - 40);
    ctx.stroke();
    ctx.fillStyle = '#4a3418';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(q.title, tx, y + 74);
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = '#7a6440';
    ctx.fillText(q.done ? 'Cumprida' : q.main ? 'História principal' : q.id === 'virtudes' ? 'O que Jorge praticou' : 'Pedido do caminho', tx, y + 94);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#2a1c0c';
    wrap(ctx, q.text, tw).forEach((ln, i) => ctx.fillText(ln, tx, y + 124 + i * 22));
  }

  ctx.textAlign = 'center';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = '#6a5430';
  ctx.fillText('↑↓ escolher · N fechar', x + w / 2, y + h - 18);
  ctx.restore();
  return list.length;
}
