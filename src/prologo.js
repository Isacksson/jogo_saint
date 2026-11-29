// O Prólogo (Fase F3 do plano de expansão).
//
// Parte 1, a infância (prologo_infancia, prologo_casa): na aldeia de tufo da
// Capadócia o menino Jorge busca a ovelha Nívea no riacho e decora o salmo
// com o presbítero Teódulo. Quando volta, os soldados do governador vieram
// buscar o pai, Gerôncio, oficial que se recusou a sacrificar. A mãe,
// Policrônia, foge com o filho para Lida, onde ela tem família e terras.
//
// Parte 2, Nicomédia (nicomedia_prologo, nicomedia_palacio, nicomedia_quartel):
// muitos anos depois, Jorge é tribuno da guarda. Demétrio o espera no pátio de
// treino; o pregoeiro Fausto lê o primeiro edito; Daciano, governador da
// Bitínia, chama Jorge ao palácio e o manda à Líbia, a uma cidade "que tem
// um problema com uma besta". Uma dama de véu (Alexandra, que só se revela no
// Ato IV) entrega um lenço de púrpura. No quartel, o sonho com Miguel. Depois,
// a estrada: o jogo segue na Clareira da Capadócia, onde Miguel concede o Anjo.
//
// Os nomes Gerôncio e Policrônia vêm da tradição grega sobre os pais de Jorge.
// As falas são do jogo; nenhuma é citação de fonte, salvo o Salmo 23,1.
//
// Flags: infCordeiro, infSalmo, infSoldados, infEscolha, infFim,
// prolTreino, prologoEdito, prolDaciano ('franco' | 'evasivo'), prolLenco,
// prolSonho, prologoFeito.

import { T } from './constants.js';
import { rng } from './map.js';
import { makeInterior } from './silena.js';

const J = (t) => ({ who: 'Jorge', t });
const say = (who, sprite, t) => ({ who, sprite, t });

export const PSP = {
  geroncio: 'teodoro:340:-8', policronia: 'mira:20:-10', teodulo: 'anastacio:30:12',
  eufemia: 'mira:200:5', calias: 'teodoro:80:-4', zosimo: 'jorge:120:18',
  centuriao: 'jorge:0:-22', soldado: 'jorge:210:-18',
  demetrio: 'jorge:28:-6', fausto: 'teodoro:200:10', daciano: 'anastacio:290:-25',
  dama: 'mira:270:-15', marta: 'mira:40:8', sacerdote: 'anastacio:60:-10',
  mendigo: 'teodoro:30:-28', lucio: 'jorge:300:-10', escriba: 'anastacio:100:10',
  menina: 'sabra:330:10', guardaPalacio: 'jorge:200:-15', cozinheiro: 'teodoro:15:5',
};

// a viagem de capítulo: escurece, mostra o letreiro e muda de mapa
function travel(to, tx, ty, card) {
  return { do: (w) => { w.pendingTravel = { to, tx, ty, card }; } };
}

// ---------- parte 1: a aldeia ----------

function geroncioTalk(f) {
  if (f.infSoldados) {
    return [
      '(O pai está entre dois soldados. Não te olha nos olhos, para não chorar diante deles.)',
      'Jorge. Cuida da tua mãe. E reza o salmo que Teódulo te ensinou, todas as noites, mesmo quando não tiveres vontade.',
    ];
  }
  if (f.infCordeiro && f.infSalmo) {
    return [
      'A Nívea no curral e o salmo de cor? Então já és mais pastor do que eu.',
      '(Ele te bagunça o cabelo. Ao longe, na estrada de Cesareia, uma nuvem de poeira.)',
      'Cavaleiros. Vestem as cores do governador. Entra, Jorge. Vai para junto da tua mãe.',
      { set: { infSoldados: true } },
      { do: (w) => w.fx.text(w.player.x, w.player.y - 70, 'Os soldados chegaram à aldeia.', '#e88060') },
    ];
  }
  const out = [];
  if (!f.infConheceu) {
    out.push(
      'Jorge! Até que enfim acordaste. O sol já passou das chaminés de pedra.',
      J('Pai, hoje me deixas segurar a tua espada?'),
      'Hoje não. Hoje há trabalho de gente pequena, que é o mais importante. A Nívea fugiu de novo para o riacho, a leste.',
      'E Teódulo te espera na igreja para o salmo. Quem guarda ovelha precisa saber o salmo do pastor.',
      { set: { infConheceu: true } },
    );
  } else if (!f.infCordeiro) {
    out.push('A Nívea não volta sozinha. Procura no riacho, a leste, depois das casas de pedra.');
  } else {
    out.push('Teódulo ainda te espera na igreja. Vai, que o velho não tem paciência para meninos atrasados. Nem para adultos.');
  }
  return out;
}

function policroniaTalk(f) {
  if (f.infSoldados) {
    return [
      '(Tua mãe enche um saco de pão com as mãos trêmulas.)',
      'Levaram teu pai porque ele não quis queimar incenso ao imperador. Disse que o joelho dele é de Deus.',
      'Não podemos ficar, Jorge. Vão voltar por nós. Minha família tem terras em Lida, na Palestina. Lá há quem nos guarde.',
      {
        ask: 'O que o menino Jorge faz?',
        opts: [
          { l: 'Quero ver o pai uma última vez.', then: [
            J('Mãe, eu quero ver o pai. Só uma vez.'),
            'Ele já vai longe na estrada. (Ela se ajoelha à tua altura.) Ele não quis que o visses amarrado. Quis que te lembrasses dele de espada na cinta.',
            { set: { infEscolha: 'pai' } },
          ] },
          { l: 'Eu levo o saco do pão.', then: [
            J('Eu carrego o pão, mãe. Sou forte.'),
            '(Ela ri pela primeira vez no dia, e chora junto.) És forte, sim. Como ele.',
            { set: { infEscolha: 'mae' } },
          ] },
        ],
      },
      'Vamos antes que a noite caia. Lida fica longe, e a estrada é tua escola agora.',
      { set: { infFim: true } },
      travel('nicomedia_prologo', 6, 14, [
        'Policrônia levou o filho para Lida, na Palestina.',
        'Gerôncio nunca voltou da estrada de Cesareia.',
        'Muitos anos depois. Nicomédia, capital do Oriente,',
        'no tempo do imperador Diocleciano.',
      ]),
    ];
  }
  if (f.infCordeiro && f.infSalmo) return ['Teu pai foi ver quem vem pela estrada. Fica aqui comigo, meu filho.'];
  return [
    'Bom dia, meu sol. Teu pai já te deu o trabalho do dia? Então vai, e volta antes do almoço.',
    'Se passares pela casa de Eufêmia, diz que eu pago a lã na semana que vem.',
  ];
}

function teoduloTalk(f) {
  if (f.infSoldados) return ['(O presbítero apaga as lamparinas da igreja, uma a uma, sem pressa. Ele sabe que virão também por ele.)'];
  if (f.infSalmo) return ['Repete todas as noites, Jorge. Um dia vais precisar dessas palavras mais do que de pão.'];
  return [
    'Aí está o filho de Gerôncio. Senta. Hoje aprendes o salmo do pastor, que é o vinte e três.',
    'Repete comigo: "O Senhor é o meu pastor, nada me faltará."',
    {
      ask: 'O menino Jorge repete:',
      opts: [
        { l: '"O Senhor é o meu pastor, nada me faltará."', then: [
          J('O Senhor é o meu pastor, nada me faltará.'),
          'Isso. Agora o difícil é acreditar nisso no dia em que faltar tudo.',
          { set: { infSalmo: true } },
        ] },
        { l: '"O Senhor é o meu pastor, e eu sou a ovelha fugida."', then: [
          J('O Senhor é o meu pastor... e eu sou a Nívea, que sempre foge.'),
          '(O velho ri até tossir.) Pois é bem isso. Mas o pastor sempre vai buscar. Repete direito, menino.',
          J('O Senhor é o meu pastor, nada me faltará.'),
          { set: { infSalmo: true } },
        ] },
      ],
    },
  ];
}

function eufemiaTalk(f) {
  if (f.infSoldados) return ['Corre para casa, Jorge. Não olhes para trás. Eu fecho a porta e rezo por vocês.'];
  return [
    'Bom dia, Jorge. Diz à tua mãe que o tear não espera, mas eu espero.',
    'Teu pai passou por aqui de madrugada, a cavalo, com cara de quem não dormiu. Disse que chegou carta do governador. Coisa boa não era.',
  ];
}

function caliasTalk(f) {
  if (f.infSoldados) return ['Vi os cavaleiros do alto do morro. Dez, doze. Para prender um homem só, mandaram uma tropa.'];
  if (f.infCordeiro) return ['A Nívea te segue como um cão. Ovelha que já fugiu muito conhece a voz de quem a buscou.'];
  return [
    'Procuras a Nívea? Ela desceu ao riacho, como sempre. Ovelha teimosa é como gente: volta ao mesmo erro.',
    'Fala baixinho com ela. Se correres, ela corre também.',
  ];
}

function zosimoTalk(f) {
  if (f.infSoldados) return ['(Zósimo se esconde atrás do poço e não diz nada. Pela primeira vez, não quer brincar.)'];
  return [
    'Jorge! Quando crescer vou ser soldado do imperador, igual ao teu pai. Vou ter capa vermelha.',
    J('Eu vou ser soldado de Deus.'),
    'Isso existe? Tem capa?',
  ];
}

function niveaTalk() {
  return [
    '(A ovelhinha bebe água no riacho e ergue a cabeça ao ouvir teus passos.)',
    J('Nívea... calma. Vem comigo, que a mãe faz pão hoje.'),
    '(Ela pensa um pouco, como ovelha pensa, e vem. Encosta a cabeça na tua perna o caminho inteiro.)',
    { set: { infCordeiro: true } },
  ];
}

function centuriaoTalk(f) {
  if (f.infFim) return [];
  return [
    'Afasta-te, menino. Ordem do governador: Gerôncio, oficial do imperador, recusou o sacrifício. Vai a Cesareia ser julgado.',
    J('Meu pai não fez nada de mal!'),
    '(O centurião hesita. Também tem filhos.) Por isso mesmo, menino. Os que não fazem nada de mal são os que dão mais trabalho.',
  ];
}

export const PROLOGO_MAPS = {
  prologo_infancia: {
    name: 'Capadócia, na infância de Jorge',
    w: 40, h: 26,
    base: T.SAND,
    mood: 'peace',
    childhood: true,
    peaceText: 'Uma manhã tranquila na aldeia',
    generate(m) {
      const rand = rng(303);
      m.border(2, T.TREE);
      // o tufo claro da Capadócia, com tufos de capim
      m.scatter(rand, T.GRASS, 120);
      // as chaminés de pedra: rochedos em grupos
      for (const [cx, cy] of [[5, 4], [16, 4], [30, 4], [4, 20], [36, 9], [22, 21], [33, 22]]) {
        m.set(cx, cy, T.ROCK); m.set(cx + 1, cy, T.ROCK);
        if (rand() < 0.6) m.set(cx, cy + 1, T.ROCK);
      }
      // o caminho de terra que liga as casas
      for (let x = 3; x < 37; x++) { m.set(x, 11, T.PATH); m.set(x, 12, T.PATH); }
      for (let y = 9; y < 20; y++) { m.set(19, y, T.PATH); }
      // a casa da família, a igreja e as casas dos vizinhos
      m.fillRect(8, 6, 4, 3, T.ROOF);
      m.fillRect(23, 5, 4, 3, T.ROOF);
      m.fillRect(14, 15, 4, 3, T.ROOF);
      m.fillRect(27, 15, 4, 3, T.ROOF);
      // o curral junto da casa
      for (let x = 4; x <= 7; x++) m.set(x, 14, T.WALL);
      // o riacho a leste
      for (let y = 2; y < 24; y++) {
        const x = 34 + Math.round(Math.sin(y * 0.6));
        m.set(x, y, T.WATER);
        m.set(x + 1, y, T.WATER);
      }
      m.set(34, 11, T.PATH); m.set(35, 11, T.PATH); m.set(34, 12, T.PATH); m.set(35, 12, T.PATH);
      m.scatter(rand, T.FLOWER, 18);
    },
    stamps: [
      ['houseCream', 8, 6], ['houseThatch', 23, 5], ['cross', 25, 4],
      ['houseThatch', 14, 15], ['houseCream', 27, 15],
      ['bucket', 18, 10], ['barrel', 12, 8], ['pot', 13, 9],
    ],
    npcs: [
      {
        id: 'geroncio', tx: 10, ty: 10, name: 'Gerôncio, teu pai', sprite: PSP.geroncio, talk: geroncioTalk,
        when: (f) => !f.infFim,
        at: (f) => (f.infSoldados ? [12, 13] : [10, 10]),
      },
      {
        id: 'policronia_fora', tx: 9, ty: 10, name: 'Policrônia, tua mãe', sprite: PSP.policronia, talk: policroniaTalk,
        when: (f) => f.infSoldados && !f.infFim,
      },
      { id: 'teodulo', tx: 25, ty: 9, name: 'Presbítero Teódulo', sprite: PSP.teodulo, talk: teoduloTalk },
      { id: 'eufemia', tx: 16, ty: 19, name: 'Eufêmia, a tecelã', sprite: PSP.eufemia, talk: eufemiaTalk },
      { id: 'calias', tx: 31, ty: 13, name: 'Cálias, o pastor', sprite: PSP.calias, talk: caliasTalk },
      { id: 'zosimo', tx: 20, ty: 13, name: 'Zósimo, teu amigo', sprite: PSP.zosimo, talk: zosimoTalk },
      {
        id: 'nivea', tx: 32, ty: 19, name: 'Nívea, a ovelha', kind: 'lamb', talk: niveaTalk,
        at: (f) => (f.infCordeiro ? [6, 13] : [32, 19]),
      },
      {
        id: 'poco', tx: 18, ty: 9, name: 'O poço da aldeia', kind: 'object', object: 'jar',
        talk: (f) => [f.infSoldados
          ? '(No fundo do poço, a água treme com o galope dos cavalos.)'
          : '(A água é fria e funda. Tua mãe diz que o poço é mais velho que o imperador.)'],
      },
      {
        id: 'centuriao', tx: 13, ty: 12, name: 'Centurião do governador', sprite: PSP.centuriao, talk: centuriaoTalk,
        when: (f) => f.infSoldados && !f.infFim,
      },
      {
        id: 'soldado_inf', tx: 11, ty: 13, name: 'Soldado', sprite: PSP.soldado,
        when: (f) => f.infSoldados && !f.infFim,
        lines: () => ['Anda, menino. Não temos o dia inteiro.'],
      },
    ],
    portals: [
      { x: 9, y: 8, w: 1, h: 1, to: 'prologo_casa', tx: 5, ty: 6, door: true },
    ],
  },

  prologo_casa: makeInterior({
    name: 'A casa de Gerôncio',
    w: 11, h: 9, floor: T.WOOD,
    exit: { to: 'prologo_infancia', tx: 9, ty: 10 },
    furniture: [
      ['bed', 1, 2], ['table', 4, 3, 2, 1], ['stool', 6, 3], ['shelf', 8, 1], ['pot', 9, 2], ['rack', 7, 5, 2, 1],
    ],
    npcs: [
      {
        id: 'policronia', tx: 3, ty: 5, name: 'Policrônia, tua mãe', sprite: PSP.policronia, talk: policroniaTalk,
        when: (f) => !f.infSoldados,
      },
      {
        id: 'espada_pai', tx: 7, ty: 5, name: 'A espada do pai', kind: 'object', object: 'rack',
        talk: () => ['(A espada de Gerôncio, com o cabo gasto do uso. Ainda não alcanças o armeiro, mesmo na ponta dos pés.)'],
      },
    ],
  }),

  // ---------- parte 2: Nicomédia ----------
  nicomedia_prologo: {
    name: 'Nicomédia, capital do Oriente',
    w: 44, h: 28,
    base: T.PLASTER,
    outside: T.IWALL,
    mood: 'peace',
    peaceText: 'A corte de Diocleciano',
    generate(m) {
      // a praça de mármore cercada de muralha
      m.fillRect(0, 0, m.w, m.h, T.IWALL);
      m.fillRect(1, 2, m.w - 2, m.h - 3, T.PLASTER);
      m.fillRect(0, 13, 2, 3, T.PLASTER); // a porta oeste, por onde Jorge chega
      // o muro velho ao norte: as pedras de onde se vê o fim (Ato IV)
      for (let x = 30; x <= 41; x++) m.set(x, 2, T.CWALL);
      // o palácio do governador, o quartel e a igreja que o edito derruba
      m.fillRect(18, 3, 4, 3, T.ROOF);
      m.fillRect(4, 3, 4, 3, T.ROOF);
      m.fillRect(32, 18, 4, 3, T.ROOF);
      // o pátio de treino, de terra batida
      m.fillRect(5, 18, 9, 6, T.SAND);
      // a avenida colunada
      for (let x = 2; x < 42; x++) { m.set(x, 13, T.STONE); m.set(x, 14, T.STONE); m.set(x, 15, T.STONE); }
      // a fonte da praça
      m.fillRect(21, 9, 2, 2, T.WATER);
    },
    stamps: [
      ['houseRed', 18, 3], ['houseCream', 4, 3], ['houseThatch', 32, 18],
      ['column', 10, 11], ['column', 14, 11], ['column', 26, 11], ['column', 30, 11],
      ['column', 10, 16], ['column', 14, 16], ['column', 26, 16], ['column', 30, 16],
      ['rack', 6, 18], ['barrel', 12, 18], ['lantern', 17, 7], ['lantern', 23, 7],
    ],
    dummies: [[7, 21], [9, 20], [11, 22]],
    npcs: [
      {
        id: 'demetrio_prol', tx: 8, ty: 17, name: 'Demétrio, tribuno', sprite: PSP.demetrio,
        when: (f) => !f.prolSonho,
        at: (f) => (f.prolTreino ? [16, 14] : [8, 17]),
        talk: (f) => {
          if (f.prolDaciano) {
            return [
              'A Líbia? Por uma besta? (Ele cospe no chão.) Daciano quer-te longe da corte. E longe quer dizer morto, se a besta for boa no ofício.',
              'Vai. Mas volta. Quem vai beber comigo nas Saturnais, se tu fores comido?',
            ];
          }
          if (f.prologoEdito) return ['O governador mandou te chamar ao palácio, ao norte. Sozinho. Não gosto disso, Jorge. Não gosto nada.'];
          if (f.prolTreino) {
            return [
              'O pregoeiro vai ler alguma coisa na fonte. Metade da cidade já está lá. Vem, quero ouvir de perto o que me vão mandar fazer.',
            ];
          }
          return [
            'Jorge! Até que enfim. O tribuno da guarda que chega depois do sol. Se o imperador soubesse...',
            'Três bonecos de palha, como nos velhos tempos. O último a derrubar os dele paga o vinho.',
            J('Já paguei o vinho da semana passada.'),
            'Então hoje é tua chance de vingança. Espada na mão (J), e vê se não erras o boneco como erras com as moças.',
          ];
        },
      },
      {
        id: 'fausto_prol', tx: 21, ty: 12, name: 'Fausto, o pregoeiro', sprite: PSP.fausto,
        when: (f) => f.prolTreino,
        talk: (f) => {
          if (f.prologoEdito) {
            return ['(Fausto enrola o pergaminho com cuidado, como quem segura uma cobra.) Eu só leio, tribuno. Eu só leio.'];
          }
          return [
            '(O pregoeiro sobe à borda da fonte e desenrola o pergaminho com o selo imperial.)',
            '"Por ordem dos augustos Diocleciano e Maximiano: que as casas de oração dos cristãos sejam derrubadas, e os livros deles entregues ao fogo."',
            '"Que os que perseverarem nessa superstição percam honras, cargos e o direito de recorrer aos tribunais."',
            '(A praça fica em silêncio. Alguém, ao fundo, deixa cair uma ânfora.)',
            say('Demétrio', PSP.demetrio, '(baixinho) Primeiro os livros. Depois os homens. Sempre nessa ordem.'),
            { set: { prologoEdito: true } },
            { do: (w) => w.fx.text(w.player.x, w.player.y - 70, 'O primeiro edito foi lido.', '#e88060') },
          ];
        },
      },
      {
        id: 'marta', tx: 34, ty: 22, name: 'Marta, a padeira', sprite: PSP.marta,
        talk: (f) => (f.prologoEdito
          ? [
            'Estão derrubando a igreja. Com machados, tribuno, como se fosse uma árvore doente.',
            'Batizei meus três filhos ali. Agora não tenho onde rezar, mas ainda tenho onde assar. Leva um pão, que o dia vai ser comprido.',
            { potions: 1 },
          ]
          : ['Pão quente, tribuno! O de mel é para os soldados que sorriem. Tu não estás sorrindo. Toma o de sal, então.']),
      },
      {
        id: 'sacerdote', tx: 26, ty: 6, name: 'Pôntio, sacerdote de Apolo', sprite: PSP.sacerdote,
        talk: (f) => (f.prologoEdito
          ? ['Finalmente os deuses de Roma vão dormir em paz. Quem não honra o altar não honra o imperador. É simples, tribuno.']
          : ['Oráculos ruins, tribuno. As aves voaram para o lado errado três manhãs seguidas. Algo grande vai acontecer.']),
      },
      {
        id: 'mendigo', tx: 2, ty: 16, name: 'Hilário, o mendigo', sprite: PSP.mendigo,
        talk: (f) => (f.prologoEdito
          ? ['Os cristãos me davam sopa às quartas. Agora quem vai dar? Os sacerdotes de Apolo só dão conselho, e conselho não enche barriga.']
          : ['Uma moeda, tribuno? Não? Então uma notícia: o governador Daciano anda perguntando pelo teu nome na cozinha do palácio.']),
      },
      {
        id: 'lucio', tx: 38, ty: 14, name: 'Lúcio, legionário', sprite: PSP.lucio,
        talk: (f) => (f.prologoEdito
          ? ['Eu sou cristão, tribuno. Ninguém sabe. Agora... amanhã vão pedir que a guarda sacrifique, não vão? Que faço eu?',
            J('Reza, Lúcio. E não mintas. O resto é com Deus.')]
          : ['Às ordens, tribuno. Dia calmo. Calmo demais.']),
      },
      {
        id: 'escriba', tx: 28, ty: 14, name: 'Teógnis, escriba', sprite: PSP.escriba,
        talk: (f) => (f.prologoEdito
          ? ['Vou passar a noite copiando o edito. Cem cópias para cem cidades. Minha mão vai doer, e eu nem sei se concordo com o que escrevo.']
          : ['Dizem que o imperador anda doente e que Galério manda mais do que devia. Mas isto não fui eu que disse.']),
      },
      {
        id: 'menina', tx: 24, ty: 15, name: 'Ápia, a menina', sprite: PSP.menina,
        talk: () => ['Tu és o tribuno Jorge? Minha avó diz que tu ajudaste a apagar o fogo do celeiro. Ela reza por ti. Baixinho, que é proibido.'],
      },
      {
        id: 'muro', tx: 35, ty: 3, name: 'O muro velho', kind: 'object', object: 'grave',
        talk: () => ['(Pedras gastas, mais velhas que a cidade. Por um instante o vento muda e o muro parece olhar de volta para ti.)'],
      },
    ],
    portals: [
      { x: 19, y: 5, w: 1, h: 1, to: 'nicomedia_palacio', tx: 8, ty: 9, door: true,
        locked: (f) => !f.prologoEdito, lockedMsg: 'Os guardas do palácio cruzam as lanças: "Só com chamado do governador, tribuno."' },
      { x: 5, y: 5, w: 1, h: 1, to: 'nicomedia_quartel', tx: 6, ty: 7, door: true,
        locked: (f) => !f.prolDaciano, lockedMsg: 'O quartel está vazio a esta hora. Teu lugar agora é na praça.' },
    ],
  },

  nicomedia_palacio: makeInterior({
    name: 'Palácio do governador Daciano',
    w: 17, h: 11, floor: T.PLASTER,
    exit: { to: 'nicomedia_prologo', tx: 19, ty: 7 },
    furniture: [
      ['column', 2, 2, 1, 2], ['column', 14, 2, 1, 2], ['column', 2, 6, 1, 2], ['column', 14, 6, 1, 2],
      ['table', 7, 2, 2, 1], ['urn', 5, 2], ['urn', 11, 2],
    ],
    npcs: [
      {
        id: 'daciano', tx: 8, ty: 4, name: 'Daciano, governador da Bitínia', sprite: PSP.daciano,
        talk: (f) => {
          if (f.prolDaciano) return ['Ainda aqui, tribuno? A Líbia não vem até ti. Vai.'];
          return [
            'Jorge da Capadócia. Tribuno da guarda. Filho de um oficial que... como era mesmo... se recusou a sacrificar.',
            'Ouviste o edito na praça. Diz-me, tribuno: amanhã, quando a guarda for chamada a oferecer incenso ao gênio do imperador, onde estarás?',
            {
              ask: 'O que Jorge responde a Daciano?',
              opts: [
                { l: 'Diante do meu Deus, como sempre.', then: [
                  J('Onde sempre estive, governador. Diante do meu Deus. E diante do imperador, enquanto ele não me pedir o que é de Deus.'),
                  '(Daciano sorri devagar, como quem anota um nome.) Franqueza. Que virtude rara na corte. E que perigosa.',
                  { set: { prolDaciano: 'franco' } },
                ] },
                { l: 'Onde a guarda precisar de mim.', then: [
                  J('Onde a guarda precisar de mim, governador.'),
                  '(Daciano estreita os olhos.) Resposta de soldado. Não me enganas, mas não me ofendes. Isso já é alguma coisa.',
                  { set: { prolDaciano: 'evasivo' } },
                ] },
              ],
            },
            'Tenho uma missão à tua medida. Há na Líbia uma cidade, Silena, que tem um problema com uma besta. Um rei fraco, uma princesa sorteada e impostos que não chegam.',
            'Vai até lá, resolve o problema e traz os impostos. Se a besta te comer, pelo menos terei a certeza de onde estás.',
            { do: (w) => w.fx.text(w.player.x, w.player.y - 70, 'Missão: Silena, na Líbia.', '#e8c860') },
          ];
        },
      },
      {
        id: 'dama', tx: 13, ty: 5, name: 'Uma dama de véu', sprite: PSP.dama,
        when: (f) => !!f.prolDaciano,
        talk: (f) => {
          if (f.prolLenco) return ['(Ela já não está olhando para ti. Conversa com as criadas como se nunca tivesse falado contigo.)'];
          return [
            '(Uma mulher de véu escuro, entre as criadas do palácio. As mãos dela são finas demais para criada.)',
            'Tribuno. Não te vires para mim. Ouvi o que ele te disse. Silena é longe, e Daciano tem braços compridos.',
            'Toma este lenço. Se precisares de abrigo numa cidade do Império, mostra-o a uma mulher que reze. Ela vai entender.',
            J('Quem és tu, senhora?'),
            'Alguém que também reza baixinho. Escreverei, se puder. Vai com Deus, Jorge.',
            { item: { slot: 'medalha', rarity: 1, name: 'Lenço de Púrpura', value: 30 } },
            { set: { prolLenco: true } },
          ];
        },
      },
      {
        id: 'guarda_pal', tx: 6, ty: 8, name: 'Guarda do palácio', sprite: PSP.guardaPalacio,
        lines: () => ['O governador não gosta que olhem para as criadas dele, tribuno. Nem para as que não são criadas.'],
      },
    ],
  }),

  nicomedia_quartel: makeInterior({
    name: 'Quartel da guarda',
    w: 13, h: 9, floor: T.WOOD,
    exit: { to: 'nicomedia_prologo', tx: 5, ty: 7 },
    furniture: [
      ['rack', 1, 1, 2, 1], ['barrel', 4, 1], ['chest', 10, 2], ['bed', 2, 4], ['bed', 10, 5],
    ],
    npcs: [
      {
        id: 'cama', tx: 2, ty: 4, name: 'Tua cama de campanha', kind: 'object', object: 'bed',
        talk: (f) => (f.prolSonho ? ['(A cama ainda guarda o calor do sonho.)'] : [
          '(Arrumas a mochila para a estrada da Líbia. O lenço de púrpura, a espada, o salmo de cor.)',
          '(Deitas. O sono vem pesado, como água de poço.)',
          { do: (w) => { w.pendingDialogue = { scene: 'sonhoMiguel', name: 'São Miguel Arcanjo', sprite: 'anastacio', backdrop: 'miguel' }; } },
        ]),
      },
      {
        id: 'cozinheiro', tx: 7, ty: 6, name: 'Sexto, o cozinheiro da guarda', sprite: PSP.cozinheiro,
        lines: () => ['Vais à Líbia, tribuno? Leva sal. Lá a comida não tem gosto e a água tem gosto demais.'],
      },
    ],
  }),
};

// o sonho com Miguel, sobre o quadro dourado (icone.js)
export function sonhoMiguelScene() {
  return [
    '(Tudo é ouro. Não há chão, nem céu, só uma luz que pesa como um manto.)',
    'Jorge, filho de Gerôncio. Teu pai não quis dobrar o joelho, e o joelho dele não foi dobrado em vão.',
    'Daciano te manda à Líbia para que morras longe. Vai. Mas sabe que o que te espera não é só uma besta.',
    'Debaixo de Silena há portas antigas, e o dragão é a boca delas. Quem fechar a boca verá as portas.',
    J('Senhor, eu sou um soldado. Sei usar a lança, não sei fechar portas do abismo.'),
    'Por isso não andarás sozinho. Na primeira clareira da estrada, eu te darei uma pequena luz.',
    '(A lança do Arcanjo desce sobre a besta do ícone. Acordas com o salmo na boca.)',
    { set: { prolSonho: true } },
    travel('capadocia', 13, 20, [
      'Jorge deixou Nicomédia ao amanhecer, com o lenço, a espada e o salmo.',
      'A estrada da Líbia passa pelos montes da Capadócia, onde ele nasceu.',
      'Na primeira clareira, uma luz o esperava.',
    ]),
    { do: (w) => { w.flags.prologoFeito = true; } },
  ];
}
