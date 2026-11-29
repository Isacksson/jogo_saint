// Capítulos opcionais (Fase F7): fora da trilha principal, cada um com a sua
// história bíblica ou da tradição oriental de Jorge, recontada com liberdade.
//
//   Babilônia, as ruínas de Bel (Dn 14): a cinza no chão do templo mostra quem
//     come as oferendas; o dragão sagrado só cai com os bolos de Daniel.
//   O Tigre e Ecbátana (Tobias): um Tobias de agora, descendente do antigo, faz
//     o mesmo caminho com o mesmo anjo; o peixe, a fumaça e o fel.
//   O Líbano: o dragão perto de Berito, irmão do de Silena.
//   Lida: a casa da mãe de Jorge, as cartas e o sepulcro que cresce com a jornada.

import { T, TILE_PX } from './constants.js';
import { sfx } from './audio.js';
import { Dragao } from './enemies.js';
import { GroundItem } from './items.js';
import { makeInterior } from './silena.js';

const J = (t) => ({ who: 'Jorge', t });
const RAF = (w, t) => ({ who: w.flags.rafaelRevelado ? 'Rafael' : 'O Anjo', sprite: 'espirito:200:10', t });
const SP = {
  baruc: 'teodoro:40:10', artabano: 'anastacio:40:-5', nabu: 'anastacio:60:-15', ninos: 'teodoro:10:4',
  tobias: 'jorge:120:10', raguel: 'teodoro:160:-4', edna: 'mira:150:-6', sara: 'luzia:300:8',
  hirao: 'teodoro:90:-12', abdias: 'jorge:60:-10', tais: 'mira:200:-18',
  mae: 'mira:20:-10', zenao: 'teodoro:30:-2', sabra: 'sabra',
};
const trioII = (f) => !!(f.milagres?.luz && f.milagres?.jejum && f.milagres?.fogo);

// ---------------------------------------------------------------------------
// Babilônia: as ruínas de Bel
// ---------------------------------------------------------------------------

export const BEL = { porta: [25, 6], mesa: [20, 6] };
const denteDeBel = { slot: 'medalha', rarity: 2, name: 'Dente do Dragão de Bel', value: 60, dom: 'daniel' };

function baruc(f) {
  if (f.belDragaoMorto) {
    return [
      '"O dragão de Daniel também comia o que lhe davam e também era chamado de deus. Os dragões vivem disso, cavaleiro: de comida que ninguém pergunta de onde vem e de mentira que ninguém tem coragem de desmentir."',
      '"Leva o dente. Quem morde uma vez uma mentira assim já não tem medo de bicho nenhum."',
    ];
  }
  if (f.belDragaoDesafio) {
    const falta = [!f.belPiche && 'piche', !f.belGordura && 'gordura', !f.belCabelo && 'cabelo'].filter(Boolean);
    if (falta.length) {
      return [
        '"Daniel tomou piche, gordura e cabelo, cozinhou tudo junto e fez bolos. Está escrito assim, sem receita mais fina."',
        `"Ainda te falta ${falta.join(', ')}. O piche está nos barris da porta velha; o barbeiro varre cabelo o dia inteiro; a gordura, os sacerdotes guardam para eles."`,
      ];
    }
    if (!f.belBolos) {
      return [
        'Baruc acende o forno de barro atrás da casa e mexe a panela com um pau de figueira. O cheiro é horrível.',
        '"Pronto. Se fosse para gente, eu pedia perdão a Deus. Para o dragão, está ótimo."',
        { set: { belBolos: true } },
        '✝ Jorge recebeu os bolos de Daniel.',
      ];
    }
    return ['"Joga os bolos inteiros. E fica longe da boca."'];
  }
  if (f.belPista) return ['"A cinza, cavaleiro. Os pés de quem come escondido não sabem voar."'];
  return [
    'Um velho de barba branca lê um rolo à sombra da porta dos animais, a porta de tijolos azuis com leões e touros.',
    { who: 'Baruc, o velho da sinagoga', sprite: SP.baruc, t: '"Um soldado de Roma na Babilônia? A cidade é só pó, mas o sátrapa Artabano mandou reabrir o templo de Bel e alimentar o dragão do poço, como nos tempos antigos."' },
    { who: 'Baruc, o velho da sinagoga', sprite: SP.baruc, t: '"No tempo do rei Ciro, o profeta Daniel provou que Bel não comia nada. Espalhou cinza no chão do templo, e de manhã estavam lá as pegadas dos setenta sacerdotes, das mulheres e dos filhos, que entravam por uma porta secreta debaixo da mesa."' },
    J('E o dragão?'),
    { who: 'Baruc, o velho da sinagoga', sprite: SP.baruc, t: '"Esse ele matou sem espada nem pau. Um bolo de cada vez. Mas primeiro a cinza."' },
    { set: { belPista: true } },
  ];
}

function artabano(f) {
  const A = (t) => ({ who: 'Artabano, o sátrapa', sprite: SP.artabano, t });
  if (f.belDragaoMorto) {
    return [
      A('Fechei o templo. Os sacerdotes que sobraram plantam cevada no campo do rio, que é trabalho honesto. O poço do dragão, mandei encher de pedra.'),
      A('Não sei ainda se creio no teu Deus. Mas já não creio no meu, e isto já é alguma coisa.'),
    ];
  }
  if (f.belSegredo) {
    return [
      A('Bel era bronze. Está bem, está bem. Mas o dragão do poço come, respira e cospe. Esse não me dirás que é de bronze.'),
      A('Mata-o sem espada, se fores capaz, e eu fecho o templo com as minhas mãos.'),
      { set: { belDragaoDesafio: true } },
    ];
  }
  if (f.belManha) return [A('As pegadas vão até a parede leste. Ali só há tijolo. Ou não?')];
  if (f.belSelado) {
    return [
      A('A porta está selada com o meu anel. Ninguém entra até amanhã.'),
      {
        ask: 'Esperar a manhã?',
        opts: [
          { l: 'Passar a noite e abrir o templo ao amanhecer', then: [
            'Jorge dorme encostado na porta dos animais. Ao amanhecer, Artabano rompe o selo diante de todos.',
            A('Vazia! A mesa está vazia! Grande és tu, Bel, e em ti não há engano!'),
            J('Olha para o chão antes de gritar, sátrapa. De quem são estes pés?'),
            'Na cinza do chão há pegadas de homens, de mulheres e de crianças, indo e voltando da parede leste até a mesa.',
            { set: { belManha: true } },
          ] },
          { l: 'Ainda não', then: [A('Como quiseres. Bel não tem pressa.')] },
        ],
      },
    ];
  }
  if (f.belDesafio) return [A('As oferendas já estão na mesa. Faz o que tiveres de fazer e eu selo a porta.')];
  return [
    'Um homem de túnica bordada de ouro passeia diante do templo restaurado, cercado de guardas persas.',
    A('Sou Artabano, sátrapa desta província. E tu és o romano que se recusa a se curvar a Bel. Os meus guardas já me contaram.'),
    A('Bel é um deus vivo. Come doze medidas de flor de farinha, quarenta ovelhas e seis jarros de vinho todos os dias. Viste alguma estátua comer assim?'),
    J('Ele é barro por dentro e bronze por fora. Nunca comeu nem bebeu nada.'),
    A('Então apostemos. Ponho as oferendas, selo a porta com o meu anel. Se de manhã sumirem, tu adoras Bel. Se não sumirem, eu derrubo o templo.'),
    { set: { belDesafio: true } },
    '✝ Fala com Baruc, o velho da sinagoga, junto à porta dos animais.',
  ];
}

function nabu(f) {
  const N = (t) => ({ who: 'Nabu-ahe, sumo sacerdote', sprite: SP.nabu, t });
  if (f.belSegredo) {
    return f.belPoupados
      ? [N('Tu pediste pela nossa vida. Ninguém nunca pediu nada por nós, só a nós.'), N('A gordura das ovelhas fica na panela da nossa sala. Leva o que quiseres.')]
      : [N('O sátrapa nos mandou para a pedreira. Deixa-me varrer em paz.')];
  }
  return [N('Bel come tudo o que lhe damos, estrangeiro. Pergunta a qualquer um. Ninguém nunca viu, mas todos sabem.')];
}

function belSegredoScene() {
  const A = (t) => ({ who: 'Artabano, o sátrapa', sprite: SP.artabano, t });
  return [
    'Jorge empurra os tijolos onde as pegadas terminam. Uma portinha baixa gira sobre um eixo de pedra.',
    'Do outro lado há uma sala com esteiras, ossos de ovelha roídos e jarros de vinho vazios. Nabu-ahe e os outros sacerdotes estão lá, com as famílias, acabando o café da manhã.',
    A('Setenta bocas! Setenta bocas comendo à minha custa, e eu fazendo reverência ao bronze! Guardas!'),
    {
      ask: 'Os sacerdotes enganaram a cidade inteira.',
      opts: [
        { l: 'Pedir ao sátrapa que os poupe', then: [
          J('Sátrapa, eles mentiram por fome e por medo. Tira-lhes o templo, não a vida.'),
          A('Tu pedes por quem queria te ver adorar um ídolo? Está bem. Vão plantar cevada.'),
          { set: { belPoupados: true } },
        ] },
        { l: 'Deixar que o sátrapa decida', then: [
          A('Para a pedreira, todos. Os filhos também carregam pedra.'),
          { set: { belPoupados: false } },
        ] },
      ],
    },
    { set: { belSegredo: true } },
  ];
}

function belDragaoTalk(f) {
  if (!f.belBolos) {
    return [
      'O dragão sagrado ergue a cabeça do fundo do poço. Tem escamas cor de cobre e um anel de ouro preso num dos chifres.',
      { do: (w) => { w.player.takeDamage(18, w.player.x, w.player.y - 60, w); sfx('roar'); w.fx.addShake(5); } },
      'Ele morde o ar a um palmo do rosto de Jorge. Os guardas riem: nenhuma arma atravessou essas escamas desde os tempos do rei Ciro.',
      f.belDragaoDesafio
        ? '✝ Baruc sabe como Daniel o venceu: bolos de piche, gordura e cabelo.'
        : '✝ Primeiro, desfaz a mentira de Bel no templo.',
    ];
  }
  return [
    J('Toma. É a tua comida de hoje.'),
    'Jorge joga os bolos, um de cada vez, como quem joga pão a um cão bravo. O dragão engole todos sem mastigar.',
    'Por um momento nada acontece. Depois o dragão incha, tosse fumaça preta e se rompe pelo meio, como está escrito.',
    { do: (w) => { w.fx.burst(w.player.x, w.player.y - 120, '#3a2a20', 40, 260); w.fx.addShake(9); sfx('roar'); } },
    J('Eis o que adoráveis.'),
    'No meio da carcaça, entre as escamas de cobre, sobrou um dente do tamanho de uma mão.',
    { set: { belDragaoMorto: true, domDaniel: true } },
    { item: denteDeBel },
    '✝ Dom de Daniel: as feras já não metem medo a Jorge.',
  ];
}

const objeto = (id, tx, ty, name, object, talk, when) => ({ id, tx, ty, name, kind: 'object', object, talk, when });

const BABILONIA = {
  name: 'As ruínas de Bel, na Babilônia',
  w: 36, h: 24,
  base: T.SAND, outside: T.ROCK, mood: 'peace', capitulo: 'bel',
  peaceText: 'Pó de tijolo azul',
  generate(m) {
    m.fillRect(0, 0, m.w, m.h, T.ROCK);
    m.fillRect(1, 1, m.w - 2, m.h - 2, T.SAND);
    m.fillRect(0, 10, 9, 4, T.PATH);
    // a porta dos animais, de tijolo azul vidrado
    m.fillRect(8, 1, 1, 22, T.CWALL);
    m.fillRect(8, 10, 1, 4, T.PATH);
    // o templo de Bel e a sala escondida dos sacerdotes
    m.fillRect(14, 3, 12, 8, T.CWALL);
    m.fillRect(15, 4, 10, 6, T.STONE);
    m.fillRect(19, 10, 2, 1, T.STONE);
    m.fillRect(26, 3, 7, 7, T.CWALL);
    m.fillRect(26, 4, 6, 5, T.STONE);
    m.set(BEL.porta[0], BEL.porta[1], T.CWALL);
    // o poço do dragão
    m.fillRect(24, 14, 10, 8, T.CWALL);
    m.fillRect(25, 15, 8, 6, T.MUD);
    m.fillRect(28, 14, 2, 1, T.MUD);
    m.fillRect(19, 11, 2, 5, T.PATH);
    m.fillRect(9, 11, 10, 2, T.PATH);
    m.fillRect(10, 15, 4, 3, T.ROOF);
  },
  stamps: [['houseCream', 10, 15], ['lantern', 13, 9], ['barrel', 3, 18]],
  altars: [[4, 16]],
  npcs: [
    { id: 'baruc', tx: 11, ty: 13, name: 'Baruc, o velho da sinagoga', sprite: SP.baruc, talk: baruc },
    { id: 'artabano', tx: 21, ty: 12, name: 'Artabano, o sátrapa', sprite: SP.artabano, talk: artabano },
    { id: 'nabu', tx: 17, ty: 12, name: 'Nabu-ahe, sumo sacerdote de Bel', sprite: SP.nabu, talk: nabu,
      at: (f) => (f.belSegredo ? [29, 7] : null) },
    { id: 'ninos', tx: 6, ty: 18, name: 'Ninos, o barbeiro', sprite: SP.ninos,
      talk: (f) => (f.belDragaoDesafio && !f.belCabelo
        ? ['"Cabelo? Para bolo? Bom, eu não pergunto o que fazem com ele. Leva o saco inteiro, que eu ia jogar no rio."', { set: { belCabelo: true } }, '✝ Cabelo.']
        : ['"Corto a barba dos persas à moda persa e a dos judeus à moda judia. Só não corto a dos sacerdotes de Bel, que pagam com carne de ovelha roubada do deus."']) },
    objeto('piche', 10, 4, 'Barris de piche', 'barrel', (f) => (f.belDragaoDesafio && !f.belPiche
      ? ['Os barris de piche que calafetavam os barcos do Eufrates. Jorge enche uma vasilha.', { set: { belPiche: true } }, '✝ Piche.']
      : ['Barris de piche, pretos e mornos do sol.'])),
    objeto('cinzeiro', 23, 12, 'Urna de cinza dos sacrifícios', 'urn', (f) => {
      if (!f.belDesafio) return ['Cinza fria dos sacrifícios a Bel, fina como farinha.'];
      if (f.belCinza) return ['O saco de Jorge já está cheio de cinza.'];
      return ['Jorge enche um saco de cinza fina, como Daniel fez.', { set: { belCinza: true } }, '✝ Cinza.'];
    }),
    objeto('mesa_bel', BEL.mesa[0], BEL.mesa[1], 'Mesa das oferendas de Bel', 'table', (f) => {
      if (f.belSegredo) return ['A mesa de Bel, vazia. Debaixo dela, só tijolo de verdade.'];
      if (!f.belDesafio) return ['Doze medidas de flor de farinha, quarenta ovelhas assadas, seis jarros de vinho. Para uma estátua.'];
      if (f.belSelado) return ['A cinza cobre o chão do templo como uma geada cinzenta.'];
      if (!f.belCinza) return ['As oferendas estão postas. O sátrapa espera para selar a porta.'];
      return [{
        ask: 'O saco de cinza:',
        opts: [
          { l: 'Peneirar a cinza no chão todo do templo', then: [
            'Diante de Artabano, Jorge peneira a cinza por todo o chão, de parede a parede. Depois saem, e o sátrapa sela a porta com o anel.',
            { set: { belSelado: true } },
          ] },
          { l: 'Ainda não', then: ['Jorge guarda a cinza.'] },
        ],
      }];
    }),
    objeto('idolo_bel', 20, 4, 'Bel, de bronze', 'column', () => ['A estátua de Bel, de bronze polido, com os olhos de lápis-lazúli. Jorge bate com os nós dos dedos na barriga dela: oco.']),
    objeto('gordura', 28, 5, 'Panela de gordura dos sacerdotes', 'pot', (f) => (f.belDragaoDesafio && !f.belGordura
      ? ['A gordura das ovelhas de Bel, que os sacerdotes guardavam para eles. Jorge enche um pote.', { set: { belGordura: true } }, '✝ Gordura.']
      : ['Gordura de ovelha, branca e grossa.']), (f) => !!f.belSegredo),
    { id: 'dragao_bel', tx: 29, ty: 17, name: 'O dragão de Bel', kind: 'dragon', talk: belDragaoTalk, when: (f) => !f.belDragaoMorto },
  ],
  portals: [{ x: 0, y: 10, w: 2, h: 4, roads: true }],
};

// a cinza, as pegadas e a porta escondida
class BelRule {
  enter(world) {
    if (world.flags.belSegredo) world.map.set(BEL.porta[0], BEL.porta[1], T.STONE);
  }
  update() {}
  enemyDt(dt) { return dt; }
  instrument() { return false; }
  bodies() { return []; }
  renderHud() {}
  interact(world) {
    const f = world.flags;
    if (!f.belManha || f.belSegredo) return false;
    const p = world.player;
    const x = (BEL.porta[0] + 0.5) * TILE_PX, y = (BEL.porta[1] + 0.5) * TILE_PX;
    if (Math.hypot(p.x - x, p.y - y) > 1.8 * TILE_PX) return false;
    world.map.set(BEL.porta[0], BEL.porta[1], T.STONE);
    world.pendingDialogue = { scene: 'belSegredo', name: 'O templo de Bel', sprite: null };
    sfx('cast');
    return true;
  }
  render(ctx, cam, world) {
    const f = world.flags;
    if (!f.belSelado || f.belSegredo) return;
    ctx.save();
    // a cinza no chão do templo
    ctx.fillStyle = 'rgba(190, 186, 176, 0.35)';
    ctx.fillRect(15 * TILE_PX - cam.x, 4 * TILE_PX - cam.y, 10 * TILE_PX, 6 * TILE_PX);
    if (f.belManha) {
      // as pegadas, da parede leste até a mesa, em várias filas
      ctx.fillStyle = 'rgba(70, 60, 50, 0.75)';
      const [ex, ey] = BEL.porta, [mx, my] = BEL.mesa;
      for (let fila = -1; fila <= 1; fila++) {
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const x = ((ex + (mx - ex) * t) + 0.5) * TILE_PX + (i % 2 ? 6 : -6);
          const y = ((ey + (my - ey) * t) + 0.5 + fila * 0.8) * TILE_PX;
          ctx.beginPath();
          ctx.ellipse(x - cam.x, y - cam.y, 4 + (fila === 0 ? 2 : 0), 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// O Tigre e Ecbátana: o caminho de Tobias, outra vez
// ---------------------------------------------------------------------------

function tobiasTalk(f, w) {
  const TB = (t) => ({ who: 'Tobias', sprite: SP.tobias, t });
  if (f.tobiasAsmodeu) return [TB('Sara diz que hoje foi a primeira noite em anos em que dormiu sem sonhar com fumaça. Vamos ficar catorze dias de festa, como o meu antepassado. Ficas para a festa?')];
  if (f.tobiasPeixe) return [TB('A casa de Raguel fica a leste, depois do palmeiral. Tenho o coração e o fígado do peixe embrulhados em folha de figueira. Fede, mas eu confio no teu amigo.')];
  if (f.tobiasConheceu) return [TB('O rio está logo ali. O meu antepassado lavou os pés neste mesmo rio. Será que um peixe vai tentar me comer também?')];
  return [
    'Um rapaz de alforje e cajado descansa à beira da estrada. Um cachorro magro dorme encostado nas pernas dele.',
    TB('Chamo-me Tobias, como o meu tataravô de muitos avós. Vou a Ecbátana casar com Sara, filha de Raguel, que é da nossa família.'),
    TB('Dizem que a casa dela é maldita. Que todo noivo que entra lá não vê a manhã. O meu pai riu e disse que a história se repete só para quem não a lê.'),
    RAF(w, 'Eu já fiz este caminho, Jorge. Com outro Tobias, com outro cão, com a mesma Sara de outro tempo.'),
    RAF(w, 'O que mata os noivos daquela casa é um eco do demônio que eu amarrei no deserto do Egito. Os ecos voltam quando ninguém se lembra.'),
    { set: { tobiasConheceu: true } },
    '✝ Desce à margem do Tigre com Tobias.',
  ];
}

function pesqueiroTalk(f, w) {
  if (f.tobiasPeixe) return ['A margem do Tigre, lamacenta e calma. O peixe não volta.'];
  if (!f.tobiasConheceu) return ['A água do Tigre corre barrenta, cheia de folhas.'];
  return [
    'Tobias desce à água para lavar os pés. Um peixe enorme salta do rio e tenta engolir-lhe o pé.',
    { who: 'Tobias', sprite: SP.tobias, t: 'Socorro! Ele vai me comer!' },
    {
      ask: 'O peixe se debate na lama:',
      opts: [
        { l: 'Agarra o peixe pelas guelras e puxa para a margem!', then: [
          RAF(w, 'Agarra-o e não o soltes, Tobias! Isso. Agora abre-o. Guarda o coração, o fígado e o fel. O resto, assamos para o jantar.'),
          'Tobias tira as entranhas com as mãos tremendo. O cachorro late para o peixe morto como se ainda tivesse medo dele.',
          RAF(w, 'O coração e o fígado, queimados, fazem uma fumaça que nenhum demônio aguenta. O fel unge os olhos que deixaram de ver.'),
          { set: { tobiasPeixe: true, felTobias: true } },
          '✝ O fel do peixe ficou com Jorge. Alguém no Porto de Luzia não enxerga há muitos anos.',
        ] },
        { l: 'Puxa Tobias para trás!', then: [
          'Jorge puxa o rapaz pela túnica. O peixe solta o pé, bate a cauda e some no barro.',
          RAF(w, 'Ele volta. Os peixes deste rio são teimosos. Desta vez, não lhe tires a ceia: tira-lhe a vida.'),
        ] },
      ],
    },
  ];
}

function braseiroTalk(f) {
  if (f.tobiasAsmodeu) return ['O braseiro apagado. A casa cheira a peixe queimado e a pão novo.'];
  if (f.tobiasFumaca) return ['A fumaça ainda enche a casa. Os ecos de Asmodeu se debatem nos cantos.'];
  if (!f.tobiasPeixe) return ['Um braseiro de bronze, com brasas acesas para o casamento.'];
  return [
    'Tobias tira do alforje o coração e o fígado do peixe e os põe sobre as brasas. Sobe uma fumaça grossa e fedorenta.',
    'Dos cantos da casa saem sombras que gritam com a voz rouca de quem não quer ir embora.',
    { set: { tobiasFumaca: true } },
    { do: (w) => {
      for (const [x, y] of [[3, 3], [10, 3], [6, 6]]) w.spawnEnemy('imundo', x, y);
      w.fx.addShake(5);
    } },
    '✝ Expulsa os ecos de Asmodeu da casa de Raguel.',
  ];
}

function tobiasFugaScene(f) {
  const out = [
    'A última sombra foge pela chaminé, uivando para o sul.',
  ];
  if (!f.rafaelRevelado) {
    out.push(
      'O companheiro de luz de Jorge, que sempre andou calado, toma a forma de um rapaz e segue a sombra até a porta. Lá fora, o vento do deserto para de uma vez.',
      { who: 'Rafael', sprite: 'espirito:200:10', t: 'Eu sou Rafael, um dos sete que estão diante do Senhor. Andei contigo desde a Capadócia, Jorge, e com o outro Tobias muito antes de ti.' },
      { who: 'Rafael', sprite: 'espirito:200:10', t: 'Amarrei de novo o eco no deserto. Esse não volta a esta casa enquanto houver nela quem reze.' },
      J('Rafael. Então era tu, na estrada, no frio, nas noites em que eu não dormia.'),
      { set: { rafaelRevelado: true } },
    );
  } else {
    out.push({ who: 'Rafael', sprite: 'espirito:200:10', t: 'Amarrei de novo o eco no deserto do Egito. É a segunda vez que faço isto nesta família. Espero não precisar de uma terceira.' });
  }
  out.push(
    { who: 'Raguel', sprite: SP.raguel, t: 'Edna, abre os jarros bons! Ninguém cava cova nenhuma esta noite. Hoje tem casamento!' },
    { set: { tobiasAsmodeu: true } },
    { gold: 60 },
  );
  return out;
}

class TobiasRule {
  enter() {}
  enemyDt(dt) { return dt; }
  instrument() { return false; }
  bodies() { return []; }
  interact() { return false; }
  render() {}
  renderHud() {}
  update(dt, world) {
    const f = world.flags;
    if (!f.tobiasFumaca || f.tobiasAsmodeu || this.fim) return;
    if (!world.enemies.some((e) => e.alive)) {
      this.fim = true;
      world.pendingDialogue = { scene: 'tobiasFuga', name: 'A casa de Raguel', sprite: null };
    }
  }
}

const TIGRE = {
  name: 'O Tigre, a caminho de Ecbátana',
  w: 34, h: 22,
  base: T.GRASS, outside: T.TREE, mood: 'peace',
  peaceText: 'O rio corre',
  generate(m) {
    m.fillRect(0, 0, m.w, m.h, T.TREE);
    m.fillRect(1, 1, m.w - 2, m.h - 2, T.GRASS);
    m.fillRect(1, 2, m.w - 2, 5, T.WATER);
    m.fillRect(14, 7, 6, 1, T.SAND);
    m.fillRect(0, 12, 34, 2, T.PATH);
    m.fillRect(26, 13, 4, 3, T.ROOF);
    m.fillRect(26, 15, 4, 1, T.WALL);
    m.set(28, 15, T.DOOR);
    for (const [x, y] of [[5, 16], [9, 18], [22, 18], [31, 17], [12, 9], [24, 9]]) m.set(x, y, T.TREE);
  },
  stamps: [['houseCream', 26, 13]],
  altars: [[4, 9]],
  npcs: [
    { id: 'tobias', tx: 10, ty: 10, name: 'Tobias, a caminho de Ecbátana', sprite: SP.tobias, talk: tobiasTalk,
      at: (f) => (f.tobiasPeixe ? [24, 12] : null) },
    objeto('pesqueiro', 17, 8, 'A margem do Tigre', 'bucket', pesqueiroTalk),
  ],
  portals: [
    { x: 0, y: 12, w: 2, h: 2, roads: true },
    { x: 28, y: 15, w: 1, h: 1, to: 'raguel_casa', tx: 6, ty: 7, door: true },
  ],
};

const RAGUEL_CASA = makeInterior({
  name: 'A casa de Raguel, em Ecbátana', w: 13, h: 9, floor: T.WOOD,
  exit: { to: 'tigre', tx: 28, ty: 16 },
  furniture: [['table', 2, 5, 2, 1], ['shelf', 9, 1, 2, 1], ['jar', 1, 2]],
  npcs: [
    { id: 'raguel', tx: 3, ty: 3, name: 'Raguel', sprite: SP.raguel,
      lines: (f) => (f.tobiasAsmodeu
        ? ['"Ontem à noite eu cavei uma cova no quintal, por precaução. Hoje vou plantar uma videira nela."']
        : ['"Sete rapazes entraram nesta casa para casar com a minha filha. Sete eu enterrei. Tobias é bom rapaz, mas eu já comprei a pá."']) },
    { id: 'edna', tx: 9, ty: 3, name: 'Edna', sprite: SP.edna,
      lines: (f) => (f.tobiasAsmodeu
        ? ['"Catorze dias de festa! E eu sem farinha que chegue."']
        : ['"Não fales alto da maldição perto da Sara. Ela já chorou o bastante para encher o Tigre."']) },
    { id: 'sara', tx: 6, ty: 4, name: 'Sara, filha de Raguel', sprite: SP.sara,
      lines: (f) => (f.tobiasAsmodeu
        ? ['"Eu pensei que Deus tinha se esquecido desta casa. Afinal, ele só estava esperando um rapaz com um peixe."']
        : ['"Eles chamam de maldição. Eu chamo de fumaça que não sai, de vozes no escuro, de noivos que caem antes de me tocar."']) },
    objeto('braseiro', 10, 6, 'O braseiro do casamento', 'pot', braseiroTalk),
  ],
});
RAGUEL_CASA.capitulo = 'tobias';

// o fel cura Lucila, a faroleira cega do Porto
const escudoFarol = { slot: 'escudo', rarity: 2, name: 'Escudo do Farol de Lucila', value: 5, dom: 'farol' };
function lucilaCura() {
  return [
    J('Lucila, eu trago uma coisa de muito longe. Fecha os olhos.'),
    'Jorge passa o fel do peixe nos olhos da velha, como o anjo ensinou. Ela esfrega os olhos, e umas escamas brancas caem como cascas de cebola.',
    { who: 'Lucila, a faroleira cega', sprite: 'mira', t: 'O mar... Eu vejo o mar! É mais verde do que eu lembrava! E tu és tão moço, cavaleiro, pela voz eu achava que eras velho.' },
    { who: 'Lucila, a faroleira cega', sprite: 'mira', t: 'Sobe comigo. Há sessenta anos não abro a câmara de cima do farol. Lá está o escudo do meu marido, que era guarda do porto.' },
    { set: { lucilaCurada: true } },
    { item: escudoFarol },
  ];
}

// ---------------------------------------------------------------------------
// O Líbano: o dragão de Berito
// ---------------------------------------------------------------------------

const couracaCedro = { slot: 'armadura', rarity: 2, name: 'Couraça de Cedro', value: 62, dom: 'cedro' };

export class DragaoLibano extends Dragao {
  constructor(tx, ty) {
    super(tx, ty);
    this.hpMax = 1000; // F10: era 760
    this.hp = 1000;
    this.dmg = 22;
    this.xpValue = 520;
    this.bossName = 'O Dragão do Líbano';
    this.flyCry = 'O dragão do Líbano sobe entre os cedros!';
  }
  onDeath(world) {
    world.flags.libanoDragao = true;
    world.pendingDialogue = { scene: 'libanoDragao', name: 'A caverna dos cedros', sprite: null };
    sfx('roar');
    world.fx.addShake(10);
    world.fx.burst(this.x, this.y - 20, '#1e4a2a', 40, 300);
    world.fx.text(this.x, this.y - 90, 'O DRAGÃO DO LÍBANO TOMBOU!', '#f8d860');
    world.groundItems.push(new GroundItem(this.x, this.y, { kind: 'gold', amount: 180 }));
    world.groundItems.push(new GroundItem(this.x + 20, this.y, { kind: 'potion' }));
  }
}

function libanoDragaoScene() {
  return [
    'O dragão cai entre as estalactites. Antes de fechar os olhos, fala, com uma voz que parece vir de debaixo da terra.',
    { who: 'O Dragão do Líbano', t: 'Eu conheço o teu cheiro, cavaleiro. É o cheiro do cinto que apertou o pescoço do meu irmão, em Silena.' },
    { who: 'O Dragão do Líbano', t: 'Nós subimos juntos pelas Portas. Ele saiu no lago, eu saí aqui, entre os cedros. Achas que fechaste a porta? As Portas têm mais de uma boca.' },
    J('Então eu fecho uma de cada vez.'),
    'O dragão ri, ou tosse, e morre. Na parede da caverna, atrás dele, a pedra está riscada com o mesmo desenho das Portas de Silena.',
    { set: { portasBocas: true } },
    'No ninho, entre ossos de carneiro, há uma couraça de madeira de cedro, leve e dura como bronze, de algum caçador que não voltou.',
    { item: couracaCedro },
  ];
}

const LIBANO = {
  name: 'Os montes do Líbano',
  w: 40, h: 26,
  base: T.GRASS, outside: T.TREE, mood: 'peace',
  peaceText: 'Vento nos cedros',
  generate(m) {
    m.fillRect(0, 0, m.w, m.h, T.TREE);
    m.fillRect(1, 1, m.w - 2, m.h - 2, T.GRASS);
    m.fillRect(0, 12, 26, 2, T.PATH);
    m.fillRect(25, 4, 2, 9, T.PATH);
    // os cumes nevados e a boca da caverna
    m.fillRect(28, 1, 11, 6, T.ROCK);
    m.fillRect(31, 2, 4, 4, T.STONE);
    m.fillRect(26, 4, 6, 1, T.PATH);
    m.set(32, 3, T.STAIRS);
    m.set(33, 3, T.STAIRS);
    m.fillRect(6, 16, 4, 3, T.ROOF);
    m.fillRect(14, 17, 4, 3, T.ROOF);
    for (const [x, y] of [[4, 4], [8, 6], [12, 3], [17, 7], [20, 4], [6, 22], [22, 20], [30, 18], [35, 22], [34, 12], [20, 15]]) {
      m.set(x, y, T.TREE); m.set(x + 1, y, T.TREE);
    }
  },
  stamps: [['houseThatch', 6, 16], ['houseCream', 14, 17]],
  altars: [[3, 9]],
  npcs: [
    { id: 'hirao', tx: 12, ty: 11, name: 'Hirão, o lenhador de cedro', sprite: SP.hirao,
      talk: (f) => (f.libanoDragao
        ? ['"Cortei um cedro hoje e ninguém foi comido. Faz um ano que eu não dizia isso."', '"O meu avô dizia que daqui saiu a madeira do templo de Salomão. Agora vai sair a de uma igreja."']
        : ['"Desceu da montanha na lua passada. Come os carneiros, quebra os cedros como palha e dorme na caverna do pico."', '"Os velhos dizem que ele caiu de um buraco no céu, ao contrário de todo mundo, que cai do céu para baixo."', { set: { libanoVisto: true } }]) },
    { id: 'abdias', tx: 18, ty: 15, name: 'Abdias, o pastor', sprite: SP.abdias,
      lines: (f) => (f.libanoDragao
        ? ['"Contei o rebanho três vezes. Sobraram onze. Antes do dragão eram quarenta. Mas onze vivos são onze."']
        : ['"Ele levou o meu filho mais velho. Não. Desculpa. Levou o melhor carneiro, que o meu filho levava. O meu filho fugiu. Eu é que estou confuso."']) },
    { id: 'tais', tx: 9, ty: 20, name: 'Taís, a viúva de Berito', sprite: SP.tais,
      lines: (f) => (f.libanoDragao
        ? ['"Desceram todos ao rio de Berito para o batismo. Os padres contaram vinte e cinco mil cabeças e desistiram de contar."', '"Eu fui a primeira da fila. Não ia deixar o meu marido me ver chegar por último no céu."']
        : ['"O meu marido foi à caverna com uma lança e não voltou. Se fores, cavaleiro, vai com Deus e com mais alguém."']) },
  ],
  portals: [
    { x: 0, y: 12, w: 2, h: 2, roads: true },
    { x: 32, y: 3, w: 2, h: 1, to: 'libano_caverna', tx: 3, ty: 18 },
  ],
};

const LIBANO_CAVERNA = {
  name: 'A caverna dos cedros',
  w: 30, h: 22,
  base: T.STONE, outside: T.ROCK, mood: 'dark', dark: 'torch',
  peaceText: 'O ninho vazio',
  generate(m) {
    m.fillRect(0, 0, m.w, m.h, T.ROCK);
    m.fillRect(2, 16, 8, 4, T.STONE);
    m.fillRect(6, 6, 3, 11, T.STONE);
    m.fillRect(6, 5, 12, 3, T.STONE);
    m.fillRect(15, 5, 3, 6, T.STONE);
    // o ninho
    m.fillRect(14, 8, 14, 12, T.STONE);
    m.fillRect(18, 12, 6, 4, T.BONES);
    // alcova com o osso do caçador, atrás de rocha rachada (Aríete de Demétrio)
    m.fillRect(2, 3, 3, 3, T.STONE);
    m.set(5, 4, T.CRACK);
    m.fillRect(5, 4, 1, 1, T.CRACK);
    m.set(6, 4, T.STONE);
    m.set(2, 19, T.STAIRS);
    m.set(3, 19, T.STAIRS);
  },
  spawns: [['imundo', 7, 9], ['imundo', 12, 6], ['serpe', 16, 7], ['dragao_libano', 21, 13]],
  treasures: [{ tx: 3, ty: 4, item: { kind: 'equip', slot: 'arma', rarity: 2, name: 'Lança do Caçador de Berito', value: 8 } }],
  npcs: [],
  portals: [{ x: 2, y: 19, w: 2, h: 1, to: 'libano', tx: 32, ty: 5 }],
};

// ---------------------------------------------------------------------------
// Lida: a mãe, as cartas e o sepulcro
// ---------------------------------------------------------------------------

// o sepulcro se constrói ao longo da jornada
export function etapaSepulcro(f) {
  if (f.paixaoFeita) return 3;
  if (trioII(f)) return 2;
  if (f.milagres?.setas) return 1;
  return 0;
}

// as cartas que Jorge manda à mãe, lidas por ela uma por visita
export const CARTAS = [
  { when: (f) => f.dragaoDerrotado, t: 'Mãe, em Silena havia um dragão e uma princesa amarrada à beira do lago. Não te assustes: o dragão perdeu. A princesa chama-se Sabra, e reza melhor que eu.' },
  { when: (f) => f.milagres?.setas, t: 'Em Sebaste os soldados rezam de noite com as portas fechadas. Ali morreu Sebastião, flechado. Senti-o perto, como se me emprestasse a pontaria.' },
  { when: (f) => f.demetrioCaiu, t: 'Demétrio queimou incenso para salvar a mulher e os meninos. Não o julgues, mãe. Eu não sei o que faria com um filho meu numa cela.' },
  { when: (f) => f.rafaelRevelado, t: 'O anjo que anda comigo tem nome: Rafael. O mesmo do livro de Tobias que tu me lias à noite. Lembras de como eu tinha medo do peixe?' },
  { when: (f) => f.atanasioNoGrupo, t: 'Um mago tentou me envenenar e agora carrega a minha bagagem. Ri, mãe, que Deus também ri.' },
  { when: (f) => f.milagres?.vade, t: 'Vou a Nicomédia. Tu sabes o que isso quer dizer. Não chores antes da hora. Planta a roseira junto da porta.' },
];

function maeTalk(f) {
  const M = (t) => ({ who: 'Policrônia, mãe de Jorge', sprite: SP.mae, t });
  if (f.paixaoFeita) {
    const out = [
      M('Trouxeram-no de Nicomédia numa carroça de feno, com o lenço de púrpura sobre o rosto. Eu o lavei como quando ele era pequeno.'),
      f.sabraNoGrupo ? M('A princesa veio com eles. Ficou três dias sentada junto da pedra, sem comer. Depois levantou-se e disse que ia construir uma fonte em Silena.') : M('Os amigos dele vieram de longe. Ficaram três dias junto da pedra.'),
      M('Eu não estou triste, filho. Quer dizer, estou. Mas ele tinha a cara de quem chega, não de quem parte.'),
    ];
    if (!f.cartaFinal) {
      out.push(M('Há uma última carta. Demétrio a trouxe no cinto. Escuta.'));
      out.push({ who: 'A última carta', t: '"Mãe, quando leres isto, eu já terei chegado. Não me procures no muro de Nicomédia: procura-me na roseira, que é mais bonita."' });
      out.push({ set: { cartaFinal: true } });
    }
    return out;
  }
  const lidas = f.cartasLidas || 0;
  const chegaram = CARTAS.filter((c) => c.when(f));
  if (lidas < chegaram.length) {
    return [
      lidas === 0
        ? M('Jorge! Tu escreves cartas para tua mãe e depois apareces antes delas! Senta. Eu leio para ti, que tu nunca soubeste o que escreveste.')
        : M('Chegou outra carta tua. O mensageiro diz que vem de muito longe. Escuta.'),
      { who: 'Uma carta de Jorge', t: `"${chegaram[lidas].t}"` },
      { set: { cartasLidas: lidas + 1 } },
      lidas + 1 < chegaram.length ? M('Há mais. Volta amanhã, que eu leio devagar.') : M('Guardo todas na caixa de cedro do teu pai.'),
    ];
  }
  if (!lidas) {
    return [
      'Uma senhora de cabelo grisalho rega uma horta diante de uma casa branca. Ela larga o regador no chão.',
      M('Jorge. O meu Jorge. Deixaste a barba crescer como o teu pai.'),
      M('Tu vais sempre embora. Pelo menos escreve. Cada carta que mandares, eu guardo e leio de novo quando vieres.'),
      { set: { maeVisitada: true } },
    ];
  }
  return [M('Comeste? Não comeste. Tu nunca comes quando estás longe.')];
}

function roseiraTalk(f) {
  if (f.paixaoFeita) return ['A roseira junto da porta floresceu fora de estação. As rosas são vermelhas e o perfume chega até a estrada.'];
  if (f.rosaPlantada) return ['A muda de roseira pegou. Tem três folhas novas.'];
  return [
    'Um vaso de barro com uma muda de roseira, ainda sem lugar.',
    {
      ask: 'A roseira:',
      opts: [
        { l: 'Plantá-la junto da porta da casa', then: [
          'Jorge cava com as mãos ao lado da porta e planta a muda. A mãe olha da janela e não diz nada.',
          { set: { rosaPlantada: true } },
        ] },
        { l: 'Deixar para outro dia', then: ['O vaso fica onde estava.'] },
      ],
    },
  ];
}

function zenaoTalk(f) {
  const Z = (t) => ({ who: 'Zenão, o canteiro', sprite: SP.zenao, t });
  const e = etapaSepulcro(f);
  return [
    [
      Z('A tua mãe vendeu a terra do outro lado do rio para pagar as pedras. Eu disse: senhora, um sepulcro para quem? Ela disse: para o meu filho, que ele não vai durar velho.'),
      Z('Comecei pelo alicerce. Pedra de Lida, que não racha.'),
    ],
    [Z('Os muros estão de pé. Ponho uma pedra a cada carta que chega. A tua mãe é quem manda o ritmo.')],
    [Z('Falta só a tampa. A tua mãe disse para não pôr nome ainda. Disse que o nome vem depois, sozinho.')],
    [Z('Ninguém pôs nome na pedra. Mas toda gente que passa diz: aqui está Jorge. E o caminho da cidade já se chama caminho de São Jorge.')],
  ][e];
}

const sep = (id, object, tx, ty, desde, texto) => objeto(id, tx, ty, 'O sepulcro', object, () => [texto], (f) => etapaSepulcro(f) >= desde);

const LIDA = {
  name: 'Lida, na Palestina',
  w: 34, h: 22,
  base: T.GRASS, outside: T.TREE, mood: 'peace',
  peaceText: 'A casa da mãe',
  generate(m) {
    m.fillRect(0, 0, m.w, m.h, T.TREE);
    m.fillRect(1, 1, m.w - 2, m.h - 2, T.GRASS);
    m.fillRect(0, 13, 34, 2, T.PATH);
    m.fillRect(9, 8, 1, 5, T.PATH);
    m.fillRect(6, 5, 4, 3, T.ROOF);
    m.fillRect(14, 3, 4, 3, T.ROOF);
    m.fillRect(20, 16, 4, 3, T.ROOF);
    // o terreno do sepulcro, entre oliveiras
    m.fillRect(22, 5, 7, 5, T.STONE);
    for (const [x, y] of [[20, 4], [30, 4], [20, 10], [30, 10], [4, 18], [12, 18], [28, 18]]) m.set(x, y, T.TREE);
    m.fillRect(3, 9, 4, 3, T.FLOWER);
  },
  stamps: [['houseCream', 6, 5], ['houseThatch', 14, 3], ['houseRed', 20, 16]],
  altars: [[16, 11]],
  npcs: [
    { id: 'mae', tx: 8, ty: 9, name: 'Policrônia, mãe de Jorge', sprite: SP.mae, talk: maeTalk,
      at: (f) => (f.paixaoFeita ? [25, 11] : null) },
    objeto('roseira', 10, 9, 'A roseira', 'planter', roseiraTalk),
    { id: 'zenao', tx: 21, ty: 11, name: 'Zenão, o canteiro', sprite: SP.zenao, talk: zenaoTalk },
    sep('sep_base', 'boulder', 25, 8, 0, 'O alicerce de um sepulcro, de pedra branca de Lida.'),
    sep('sep_muro_a', 'column', 23, 6, 1, 'Os muros do sepulcro, à altura do peito.'),
    sep('sep_muro_b', 'column', 27, 6, 1, 'Os muros do sepulcro, à altura do peito.'),
    sep('sep_tampa', 'cross', 25, 5, 2, 'Uma cruz de pedra espera, deitada, a hora de ser erguida.'),
    sep('sep_tumulo', 'grave', 24, 8, 3, 'O sepulcro de Jorge. Sem nome. Cheio de rosas.'),
    { id: 'sabra_lida', tx: 27, ty: 11, name: 'Sabra', sprite: SP.sabra, when: (f) => !!f.paixaoFeita && !!f.sabraNoGrupo,
      lines: () => ['"Eu vim plantar a outra roseira, a de Silena, ao lado desta. Ele ia rir de mim. Que ria."', '"Vou construir a fonte da Legenda na praça de Silena, onde o dragão caiu. A água vai ser de graça, como ele queria."'] },
  ],
  portals: [{ x: 0, y: 13, w: 2, h: 2, roads: true }],
};

// ---------------------------------------------------------------------------
// exportações para maps.js, main.js e roads.js
// ---------------------------------------------------------------------------

export const CAPITULO_MAPS = {
  babilonia: BABILONIA,
  tigre: TIGRE,
  raguel_casa: RAGUEL_CASA,
  libano: LIBANO,
  libano_caverna: LIBANO_CAVERNA,
  lida: LIDA,
};

export const CAPITULO_SCENES = {
  belSegredo: belSegredoScene,
  tobiasFuga: tobiasFugaScene,
  libanoDragao: libanoDragaoScene,
};

export function makeCapituloRule(def) {
  if (def.capitulo === 'bel') return new BelRule();
  if (def.capitulo === 'tobias') return new TobiasRule();
  return null;
}

// os nós novos das Estradas do Império
export const CAPITULO_NODES = [
  {
    id: 'lida', name: 'Lida, na Palestina', px: 0.62, py: 0.90,
    desc: 'A casa da mãe de Jorge. Ela guarda as cartas, e um canteiro trabalha no fundo do quintal.',
    dest: { to: 'lida', tx: 3, ty: 13 },
    unlocked: (f) => !!f.dragaoDerrotado || !!f.roads?.lida,
  },
  {
    id: 'libano', name: 'Montes do Líbano', px: 0.24, py: 0.22,
    desc: 'Cedros, neve nos cumes e um dragão perto de Berito, que ninguém mandou vir.',
    dest: { to: 'libano', tx: 3, ty: 12 },
    unlocked: (f) => !!f.milagres?.setas || !!f.roads?.libano,
  },
  {
    id: 'babilonia', name: 'Ruínas de Bel', px: 0.96, py: 0.62,
    desc: 'A Babilônia é pó de tijolo azul. Um sátrapa reabriu o templo de Bel.',
    dest: { to: 'babilonia', tx: 3, ty: 11 },
    unlocked: (f) => !!f.milagres?.luz || !!f.roads?.babilonia,
  },
  {
    id: 'tigre', name: 'O Tigre e Ecbátana', px: 0.88, py: 0.12,
    desc: 'O caminho de Tobias. O anjo diz que já o conhece de cor.',
    dest: { to: 'tigre', tx: 3, ty: 12 },
    unlocked: (f) => (!!f.anjo && !!f.milagres?.setas) || !!f.roads?.tigre,
  },
];
export const CAPITULO_EDGES = [['jardim_ines', 'lida'], ['sebaste', 'libano'], ['ermo_antao', 'babilonia'], ['nursia', 'tigre']];

// Lucila, no Porto, ganha a cena do fel (maps.js chama isto)
export function aplicarCapitulos(MAP_DEFS) {
  const luc = MAP_DEFS.porto_luzia.npcs.find((n) => n.name === 'Lucila, a faroleira cega');
  if (luc) {
    luc.id = luc.id || 'lucila';
    const orig = luc.lines;
    luc.talk = (f) => {
      if (f.felTobias && !f.lucilaCurada) return lucilaCura();
      if (f.lucilaCurada) return ['"Agora eu subo os degraus do farol contando-os com os olhos, e não com os pés. São cento e doze. Eu sempre achei que eram cem."'];
      return orig(f);
    };
  }
}
