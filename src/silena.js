// Silena, a Cidade do Dragão (Fase 1 do plano de expansão).
//
// A cidade, os seus interiores e as pessoas que vivem nela. Cada morador tem
// nome, temperamento e falas próprias, que mudam conforme a história avança.
// Missões desta cidade (ver quests.js):
//   O sorteio de Silena   — a urna marcada, o registro do templo, o rei e o áugure
//   A besta do pântano    — a chave de Gólgor, as catacumbas, o dragão domado
//   O filho do ferreiro   — Quinto, perdido nas catacumbas
//   A última ovelha       — Branca, de Zenão; ou de Domna
//   O preço de Nicanor    — denunciar o cambista ou aceitar a parte dele
//
// O diálogo usa o motor de dialogue.js: strings são falas de quem conversa,
// J('...') é a resposta de Jorge, { ask } abre uma escolha.

import { T } from './constants.js';
import { rng } from './map.js';
import { sabraJoinSteps } from './grupo.js';

const J = (t) => ({ who: 'Jorge', t });
const say = (who, sprite, t) => ({ who, sprite, t });
const pay = (n) => ({ do: (w) => { w.player.gold -= n; } });
const has = (n) => (f, w) => w.player.gold >= n;

// cada morador ganha uma variação de cor de um dos poucos aldeões do pack
export const SP = {
  sabra: 'sabra', mira: 'mira', prisca: 'mira:60:4', eutiquio: 'teodoro',
  fausto: 'teodoro:200:10', zenao: 'teodoro:90:-6', marcos: 'jorge:180:-12',
  lia: 'sabra:120:8', domna: 'mira:0:-25', bartimeu: 'teodoro:30:-22',
  nicanor: 'anastacio:50:5', rei: 'teodoro:300:4', calisto: 'anastacio:160:-5',
  guarda: 'jorge:200:-15', tarquicio: 'anastacio:260:-18', rufo: 'teodoro:15:-10',
  julia: 'mira:330:-5', quinto: 'jorge:40:12', hermogenes: 'anastacio:100:10',
  anastacio: 'anastacio', tecla: 'luzia:180:-5', febe: 'mira:280:0',
  galo: 'jorge:220:-8', hiram: 'teodoro:250:8', sergio: 'jorge:160:-20',
};

const REI = 'O Rei de Silena';

// pistas opcionais do sorteio: cada uma soma ao que o rei ouve
const OPTIONAL_CLUES = ['pistaTabuinhas', 'pistaLanterna', 'pistaCorreio'];

// ---------- fábrica de interiores ----------
// Sala retangular de paredes caiadas, saída de 2 tiles no centro do rodapé e
// móveis carimbados com a arte do pack (a pegada vira T.FURN, sólida).
export function makeInterior(cfg) {
  const {
    name, w, h, floor = T.WOOD, wall = T.IWALL, exit, furniture = [], extra,
  } = cfg;
  const cx = Math.floor(w / 2);
  const portals = [
    { x: cx - 1, y: h - 1, w: 2, h: 1, to: exit.to, tx: exit.tx, ty: exit.ty, door: true },
    ...(cfg.portals || []),
  ];
  return {
    name, w, h,
    interior: true,
    base: floor, outside: wall,
    dark: cfg.dark, mood: cfg.mood || 'peace',
    generate(m) {
      m.fillRect(0, 0, w, h, wall);
      m.fillRect(1, 2, w - 2, h - 3, floor);
      m.fillRect(cx - 1, h - 1, 2, 1, floor);
      for (const [obj, tx, ty, tw = 1, th = 1] of furniture) {
        m.fillRect(tx, ty + th - 1, tw, 1, T.FURN);
        void obj;
      }
      extra?.(m);
    },
    stamps: furniture.map(([obj, tx, ty]) => [obj, tx, ty]),
    spawns: cfg.spawns || [],
    altars: cfg.altars || [],
    npcs: cfg.npcs || [],
    puzzle: cfg.puzzle,
    portals,
  };
}

// ---------- cenas compartilhadas ----------

// o áugure vencido, no porão: a escolha do destino dele
export function augureScene() {
  return [
    'Basta... basta. Eu só lia o que os deuses queriam.',
    J('Os deuses não entalham barro, Tarquício.'),
    '(Ele ri, cansado.) Não entalham. Quem entalha sou eu, e quem paga é Daciano. Um correio de Nicomédia a cada lua, com ouro e uma lista.',
    'Uma cidade sem princesa é uma cidade sem herdeiro. E uma cidade sem herdeiro abre as portas para o governador. Eu só apressava o que viria de qualquer jeito.',
    {
      ask: 'O que fazes com Tarquício?',
      opts: [
        { l: 'Entregá-lo ao rei', then: [
          J('Quem te julga é o rei de Silena, não eu. Levanta.'),
          'Ele vai me enforcar na praça onde eu tirava os nomes. É justo. Eu teria feito o mesmo.',
          { set: { augureDestino: 'rei' } },
        ] },
        { l: 'Deixá-lo ir embora', then: [
          J('Vai embora de Silena pela estrada do oeste. A pé, sem manto e sem ouro. Se Deus quiser te achar, Ele te acha na estrada.'),
          '(Tarquício olha para ti como se não entendesse a língua.) Tu me deixas viver? Por quê?',
          J('Porque alguém deixou que eu vivesse também.'),
          { set: { augureDestino: 'solto' } },
        ] },
      ],
    },
  ];
}

// o dragão vencido no covil: Sabra e o cinto (Legenda Áurea)
export function dragonTamedScene() {
  return [
    'A besta tomba ferida e abaixa a cabeça diante da lança. Não ataca mais.',
    say('Princesa Sabra', SP.sabra, 'Jorge! Eu vim atrás de ti pelo pântano. Não me olhes assim: tu também não ias ficar em casa esperando.'),
    J('Tira o teu cinto, Sabra, e lança-o ao pescoço dela. Não tenhas medo.'),
    'Sabra laça o pescoço do dragão. A besta se levanta devagar e a segue, mansa como um cão velho.',
    say('Princesa Sabra', SP.sabra, 'Vamos levá-la para a praça. Silena precisa ver isto com os próprios olhos.'),
  ];
}

// ---------- a cidade ----------

function sabraTalk(f) {
  const lines = sabraLines(f);
  // depois do batismo, Jorge pode chamá-la para a estrada (Fase F2, grupo.js)
  return f.silenaBatizada ? [...lines, ...sabraJoinSteps(f)] : lines;
}

function sabraLines(f) {
  if (f.serpenteDerrotada) {
    return [
      'Voltaste. E as Portas fecharam-se. Eu senti a terra suspirar de alívio.',
      'Silena inteira pede para ouvir de novo a história. O rio ficou pequeno para tanta gente batizada.',
      '(Ela sorri, entre lágrimas.) E tu vais mesmo para Nicomédia. Vai. Que as rosas floresçam onde teu sangue cair, Jorge.',
    ];
  }
  if (f.ascalonForjada) {
    return [
      'Ascalon... Vejo-a brilhar daqui, cavaleiro. Os sete mártires numa só haste.',
      'O poço da praça. As mães ouvem sussurros subindo dele à noite. As Portas esperam por ti lá embaixo.',
      'Silena inteira reza por ti. Vai, e volta.',
    ];
  }
  if (f.silenaBatizada) {
    return [
      'Meu pai chorou no rio. Eu nunca o tinha visto chorar, nem quando minha mãe morreu.',
      'Mas eu sinto que isto ainda não é o fim. As Portas continuam abertas lá embaixo, e o dragão era só a boca delas.',
      'Os batedores dizem que a estrada a LESTE reabriu. Procura Forte Sebaste, a guarnição de São Sebastião: tua peregrinação começa por lá.',
    ];
  }
  if (f.dragaoDerrotado) {
    return [
      'Ela me seguiu até aqui como um cão. O povo subiu nos telhados e não desce.',
      'Fala com eles, Jorge. Ou fala com ela. Eu já não sei qual dos dois tem mais medo.',
    ];
  }
  if (f.catacumbasAbertas) {
    return [
      'As catacumbas estão abertas. Os mártires te esperam, cavaleiro.',
      'Os batedores viram a besta pousar no covil, a LESTE do pântano. Quando estiveres pronto, e armado dos milagres, vai até lá.',
    ];
  }
  if (f.temChave) return ['A chave! Deus seja louvado. Desce ao fundo do pântano: o portão das catacumbas cederá a ela.'];
  if (f.augureDestino) {
    return [
      'Meu nome não sai mais da urna. Mas o dragão não lê urnas, Jorge. Na próxima lua ele virá buscar alguém, sorteado ou não.',
      'Sob a cidade dormem as catacumbas dos mártires, e nelas há poder para ferir a besta. Os imundos roubaram a chave do portão.',
      'O chefe deles, Gólgor, se esconde no pântano, ao sul. Meu pai mandou Sérgio abrir o portão para ti.',
    ];
  }
  if (f.reiConvencido) {
    return [
      'Meu pai mandou prender Tarquício? Então ele acreditou em ti. Em mim ele nunca acreditou.',
      'Vai depressa à casa do áugure, a leste da praça. Se ele fugir, foge com a verdade.',
    ];
  }
  if (f.sabraConheceu) {
    const hint = !f.pistaUrna
      ? 'Marcos guarda a urna dia e noite. É bom rapaz, mas obedece a quem manda nele. E tu tens cara de quem manda.'
      : !f.pistaRegistro
        ? 'Tabuinhas marcadas... Hermógenes, o escriba do templo, anota cada sorteio. Se alguém sabe quem marca os nomes, é ele.'
        : 'Leva o que achaste a meu pai, no palácio. Ele não vai querer ouvir. Faz com que ouça.';
    return [hint];
  }
  return [
    'Cavaleiro... eu sou Sabra, filha do rei. Amanhã ao meio-dia me levam ao lago.',
    {
      ask: 'O que dizes a ela?',
      opts: [
        { l: 'Por que justo tu?', then: [
          J('Por que justo a filha do rei?'),
          'Porque meu nome saiu da urna. Três luas seguidas o áugure enfiou a mão no barro e tirou Sabra.',
          'Na primeira meu pai pagou com metade do tesouro. Na segunda mandou uma escrava no meu lugar, e a cidade quase se levantou contra ele.',
          'Na terceira não há mais nada a fazer. A não ser que alguém descubra como uma urna sabe o meu nome.',
        ] },
        { l: 'Eu vou matar o dragão.', then: [
          J('Eu vou matar a besta.'),
          'Muitos disseram isso. Os ossos deles estão no covil.',
          'Se queres mesmo me ajudar, começa pela urna. Ninguém tira o mesmo nome três vezes por acaso.',
        ] },
      ],
    },
    { set: { sabraConheceu: true } },
  ];
}

function faustoTalk(f) {
  const out = [];
  if (f.silenaBatizada) {
    out.push('Ouvi, ouvi! Silena crê! O rei manda erguer uma igreja à Virgem no lugar do altar de Júpiter!');
    out.push('E manda avisar que o próximo pregoeiro que anunciar um sorteio vai para o rio. Eu inclusive.');
    return out;
  }
  if (f.dragaoDerrotado) {
    return ['Ouvi... ouvi... (a voz treme) O dragão. Está. Na praça. Alguém, por favor, faça alguma coisa.'];
  }
  if (f.augureDestino === 'rei') out.push('Ouvi, ouvi! O áugure Tarquício confessou a fraude e aguarda o juízo do rei! O sorteio está suspenso!');
  else if (f.augureDestino === 'solto') out.push('Ouvi, ouvi! O áugure Tarquício fugiu pela estrada do oeste e não volta mais! O sorteio está suspenso!');
  else if (f.reiConvencido) out.push('Ouvi! Por ordem do rei, o áugure Tarquício deve se apresentar no palácio! (baixo) Ninguém sabe onde ele se meteu.');
  else {
    out.push('Ouvi, ouvi! Amanhã ao meio-dia, pela vontade dos deuses lida pelo áugure Tarquício, a princesa Sabra será levada ao lago!');
    out.push('(Ele abaixa o rolo.) Trinta anos de pregão e nunca anunciei nada tão triste. Gritar mais alto não ajuda.');
  }
  if (f.nicanorDestino === 'denunciado') out.push('E mais! O cambista Nicanor devolverá até o último denário aos que enganou, por ordem real!');
  return out;
}

function eutiquioTalk(f) {
  if (f.silenaBatizada) {
    return [
      'Vivi para ver a besta morrer e o povo descer ao rio. Agora posso morrer em paz. Mas não hoje: hoje tem festa.',
    ];
  }
  return [
    'Quando eu era moço, o lago ao sul era limpo. Um dia a besta saiu dele e o hálito dela envenenou tudo até o pântano.',
    'Primeiro o rei mandou dar-lhe duas ovelhas por dia, para que não viesse até os muros. Quando as ovelhas acabaram, passou a dar uma ovelha e uma pessoa.',
    {
      ask: 'Perguntar ao ancião:',
      opts: [
        { l: 'Quem escolhe as pessoas?', then: [
          J('Quem escolhe quem vai?'),
          'A urna, sob o olhar do áugure Tarquício. Ninguém é poupado, nem rico nem pobre. É o que dizem.',
          '(Ele se aproxima.) Mas eu contei, moço. Em três anos, nenhum parente de Nicanor, o cambista, saiu da urna. E ele tem muitos parentes.',
        ] },
        { l: 'E o pântano?', then: [
          J('O que há no pântano?'),
          'Veneno, imundos e ossos. O hálito da besta queima até a alma. Leva poções, se fores, e não pises nos charcos verdes.',
        ] },
        { l: 'Nada, obrigado.', then: [] },
      ],
    },
  ];
}

function priscaTalk(f) {
  const mood = f.silenaBatizada
    ? 'Batizada, sim, eu também. Mas os preços continuam os mesmos, cavaleiro. Deus não paga as minhas dívidas.'
    : f.augureDestino
      ? 'Desde que o áugure caiu vendo o dobro de velas. Gente que nunca rezou agora reza, e reza no escuro não vale.'
      : 'Denários falam mais alto que orações por aqui. Até Nicanor sabe disso, e Nicanor não sabe rezar.';
  return [
    mood,
    {
      ask: 'Prisca abre o tabuleiro.',
      opts: [
        { l: 'Ver as mercadorias', then: [{ shop: 'prisca' }] },
        { l: 'Até logo', then: [] },
      ],
    },
  ];
}

function marcosTalk(f, w) {
  if (f.silenaBatizada) return ['Quebramos a urna no rio, eu e o pregoeiro. Ela afundou como pedra. Eu achava que ia boiar, de tanta mentira dentro.'];
  if (f.augureDestino) return ['Eu guardei uma mentira dia e noite durante três anos e achava que guardava os deuses. Não me olhes assim, tribuno. Eu já me olho assim.'];
  if (f.marcosLiberado) {
    return [f.marcosSubornado
      ? 'Pode olhar, mas depressa. E não conte a ninguém de onde vieram os meus vinte denários.'
      : 'Pode olhar, tribuno. Só não deixe cair nenhuma tabuinha, que o áugure conta.'];
  }
  return [
    'Ninguém toca na urna antes do sorteio. Ordem do áugure Tarquício.',
    {
      ask: 'Marcos cruza os braços na frente da urna.',
      opts: [
        { l: 'Sou tribuno do imperador. Afasta-te.', then: [
          J('Eu sou Jorge da Capadócia, tribuno da guarda de Diocleciano. Afasta-te, soldado.'),
          '(Marcos endireita as costas sem querer.) Tribuno? Sim, senhor. Perdão, senhor. Só peço que não conte ao áugure.',
          { set: { marcosLiberado: true } },
        ] },
        { l: 'Oferecer 20 denários', when: has(20), then: [
          pay(20),
          '(Ele olha para os lados e embolsa as moedas.) Eu fui buscar água. Demorei um pouco.',
          { set: { marcosLiberado: true, marcosSubornado: true } },
        ] },
        { l: 'Deixar para depois', then: [] },
      ],
    },
  ];
}

function urnaTalk(f) {
  if (!f.marcosLiberado) return ['Uma urna de barro, lacrada com cera vermelha. Marcos não tira os olhos de ti.'];
  if (f.pistaUrna) return ['A urna, mais leve. As três tabuinhas com o nome de Sabra estão contigo.'];
  return [
    'Dentro, dezenas de tabuinhas de barro com nomes riscados. Jorge as despeja na mão e as vira contra a luz.',
    'Quase todas são lisas. Mas algumas têm um entalhe pequeno no canto, como a marca de uma unha antes do barro secar.',
    'Sabra. Sabra. Sabra. Três tabuinhas com o nome dela. As três marcadas.',
    ...(f.pistaTabuinhas ? [J('A mesma marca das pedrinhas da pequena Lia. Quem fez estas fez aquelas.')] : []),
    J('Uma mão que tateia no escuro sabe o que pega. Alguém escolhe os nomes.'),
    { set: { pistaUrna: true } },
  ];
}

function liaTalk(f) {
  if (f.silenaBatizada) return ['Agora eu tenho nome de cristã! Lídia. Mas pode continuar me chamando de Lia, que é mais curto.'];
  if (f.pistaTabuinhas) {
    return [f.augureDestino
      ? 'Minha mãe disse que tu prendeste o moço da túnica roxa. Ele nunca me devolveu a bola que caiu no quintal dele.'
      : 'Ainda tenho as pedrinhas. Tu vais descobrir de quem é o risquinho? Eu aposto que é do moço da túnica roxa.'];
  }
  return [
    'Olha minhas pedrinhas! Achei atrás do templo, num monte de cacos.',
    {
      ask: 'Lia estende as mãos sujas de barro.',
      opts: [
        { l: 'Posso ver?', then: [
          'Cada uma tem um nome. E um risquinho no canto, tá vendo? Eu acho que é a assinatura de quem fez.',
          J('Quem joga isto fora, Lia?'),
          'O moço da túnica roxa, o que mora na casa da porta verde. Antes de cada sorteio ele quebra as velhas e faz novas.',
          { set: { pistaTabuinhas: true } },
        ] },
        { l: 'Brincar um pouco', then: [
          'Lia ensina Jorge a jogar as pedrinhas para cima e pegar com as costas da mão. Jorge perde três vezes seguidas.',
          'Tu és cavaleiro e não sabe pegar uma pedrinha? (ela ri) Volta quando quiser revanche.',
        ] },
      ],
    },
  ];
}

function bartimeuTalk(f) {
  if (f.silenaBatizada) {
    return [f.ouroAosPobres
      ? 'Ontem me deram pão e um manto novo, do ouro do rei. Disseram que foi um cavaleiro que recusou o baú. Eu sei a voz de quem foi.'
      : 'Batizaram até a mim. A água estava fria, mas o padre segurou minha mão o tempo todo.'];
  }
  if (f.pistaLanterna) return ['Óleo de cedro, à meia-noite. Não esqueças, moço. Um cego não esquece um cheiro.'];
  return [
    'Uma esmola para quem não vê, por amor dos deuses... ou do teu Deus, se é outro.',
    {
      ask: 'Bartimeu estende a tigela.',
      opts: [
        { l: 'Dar 5 denários', when: has(5), then: [
          pay(5),
          'Que a luz que me falta te sobre. (Ele baixa a voz.) Vou te pagar com o que tenho, que é ouvido.',
          'Eu durmo na escadaria do templo. Na véspera de cada sorteio passa alguém à meia-noite com uma lamparina, rumo à urna.',
          'Sinto o cheiro do óleo de cedro que só o áugure queima. E ouço barro tilintando dentro de um saco.',
          { set: { pistaLanterna: true, bartimeuEsmola: true } },
        ] },
        { l: 'Perguntar sem dar nada', then: [
          J('O que um homem que não vê sabe de Silena?'),
          'Muito, moço. Mas saber dá fome.',
        ] },
        { l: 'Seguir caminho', then: [] },
      ],
    },
  ];
}

function nicanorTalk(f) {
  if (f.nicanorDestino === 'pago') return ['Sócio! (Ele pisca.) Os negócios andam fracos desde que o áugure caiu. Mas quem tem amigos sempre acha outro templo.'];
  if (f.qNicanor) return ['Ainda pensando, cavaleiro? Um forasteiro contra um cidadão de Silena. Quem achas que o rei vai ouvir?'];
  return [
    'Um homem prudente compra segurança. Por cinquenta denários, garanto que o teu nome nunca sai na urna.',
    J('E como garantes isso?'),
    'Digamos que tenho amigos no templo. Eu pago dez de cada cinquenta a quem tira os nomes, e ele esquece de tirar os meus clientes.',
    'Tu és forasteiro e esperto. Oitenta denários agora, para esqueceres esta conversa.',
    {
      ask: 'Nicanor faz tilintar uma bolsa.',
      opts: [
        { l: 'Aceitar as moedas', then: [
          { gold: 80 },
          'Sábio. Muito sábio. Silena precisa de mais homens como tu.',
          { set: { qNicanor: true, nicanorDestino: 'pago' } },
        ] },
        { l: 'Recusar', then: [
          J('Guarda o teu ouro. O rei vai saber disto.'),
          'Como quiseres. O rei nunca acredita em forasteiros.',
          { set: { qNicanor: true } },
        ] },
      ],
    },
  ];
}

function zenaoTalk(f) {
  if (f.ovelhaDestino === 'domna') return ['Branca está com os filhos da viúva. Fizeste bem, cavaleiro. Eu ainda tenho duas mãos; eles tinham só fome.'];
  if (f.ovelhaAchada) {
    return [
      'Branca! Tu a achaste! Ela tem barro até as orelhas, a danada.',
      {
        ask: 'A quem fica Branca?',
        opts: [
          { l: 'Devolver Branca a Zenão', then: [
            J('Ela é tua, Zenão. Começa de novo com ela.'),
            'Vou levá-la para os campos da Capadócia, onde o hálito da besta nunca chegou. Uma ovelha vira dez, se Deus quiser.',
            { potions: 1 },
            { set: { ovelhaDestino: 'zenao' } },
          ] },
          { l: 'Pensar mais um pouco', then: [] },
        ],
      },
    ];
  }
  if (f.qOvelha) return ['Branca deve estar no pântano, perto dos charcos do norte. Ela sempre gostou de lama, desde cordeirinha.'];
  return [
    'Dei ao dragão quarenta ovelhas, duas por dia, como o rei mandou. Quando as ovelhas acabaram, começaram os sorteios.',
    'Sobrou Branca. E Branca fugiu para o pântano anteontem, quando a besta rugiu.',
    {
      ask: 'Zenão torce o cajado nas mãos.',
      opts: [
        { l: 'Eu a trago de volta', then: [
          J('Eu vou ao pântano de qualquer jeito. Trago tua ovelha.'),
          'Deus te pague, porque eu não posso. Ela atende pelo nome, mas só se a voz for mansa.',
          { set: { qOvelha: true } },
        ] },
        { l: 'Sinto muito', then: [] },
      ],
    },
  ];
}

function domnaTalk(f) {
  if (f.ovelhaDestino === 'domna') return ['Os meninos deram nome de novo à ovelha. Agora ela se chama Jorgina. Não ri, cavaleiro, foi ideia do menor.'];
  if (f.ovelhaDestino === 'zenao') return ['Zenão levou a ovelha para a Capadócia. Era dele, eu sei. A fome é que não sabe de quem são as coisas.'];
  if (f.ovelhaAchada) {
    return [
      'É a ovelha do Zenão? Meus filhos não bebem leite desde a primavera...',
      {
        ask: 'A quem fica Branca?',
        opts: [
          { l: 'Dar Branca a Domna', then: [
            J('Fica com ela, Domna. Zenão vai entender.'),
            '(Ela não consegue falar. Abraça a ovelha suja de lama.)',
            { set: { ovelhaDestino: 'domna' } },
          ] },
          { l: 'Pensar mais um pouco', then: [] },
        ],
      },
    ];
  }
  return [
    'Meu marido foi sorteado no inverno. Fiquei com três filhos e nenhuma cabra.',
    f.qOvelha
      ? 'Ouvi dizer que vais buscar a ovelha do Zenão. Se ela der leite, cavaleiro... não, esquece. É dele.'
      : 'Se souberes de alguém que venda leite fiado, manda falar com a viúva Domna.',
  ];
}

function sergioTalk(f) {
  if (f.silenaBatizada) return ['Eu dizia "Deus te acompanhe, ou os deuses". Agora já sei qual. Boa estrada, tribuno.'];
  if (f.reiConvencido || f.temChave || f.dragaoDerrotado) {
    return ['O rei mandou abrir o portão para ti. Deus te acompanhe, ou os deuses. Já não sei qual.'];
  }
  return [
    'Ordem do rei: ninguém desce ao pântano. O último que desceu voltou sem as pernas, e não foi o dragão.',
    'Se o rei der a palavra, eu abro. Vai falar com ele no palácio, ao norte da praça.',
  ];
}

// o dragão domado na praça: a conversão de Silena
function dragonTalk(f) {
  return [
    'A besta respira devagar, com o cinto de Sabra no pescoço. Em volta da praça, ninguém ousa descer dos telhados.',
    J('Não tenhais medo! O Senhor me enviou até vós para vos livrar deste dragão.'),
    J('Crede em Cristo e sede batizados, e eu matarei esta besta diante dos vossos olhos.'),
    say(REI, SP.rei, 'Se tu a matares, cavaleiro, Silena inteira desce ao rio. Eu primeiro.'),
    {
      ask: 'Silena espera.',
      opts: [
        { l: 'Erguer a lança', then: [
          { do: (w) => {
            const d = w.npcs.find((n) => n.id === 'dragao_domado');
            const x = d ? d.x : w.player.x, y = d ? d.y : w.player.y;
            w.fx.addShake(10);
            w.fx.whiteFlash = Math.max(w.fx.whiteFlash, 0.35);
            w.fx.burst(x, y - 30, '#2c501f', 30, 240);
            w.fx.burst(x, y - 30, '#f8e8a0', 26, 220);
          } },
          'A lança desce uma vez só. A besta não se defende. No lugar onde ela cai a pedra da praça racha, e dela brota água limpa.',
          { set: { silenaBatizada: true } },
          say('Padre Anastácio', SP.anastacio, 'Naquele dia foram batizados vinte mil homens, sem contar as mulheres e as crianças. Bem, foram muitos. Eu perdi a conta no terceiro balde.'),
          say(REI, SP.rei, 'Cavaleiro. Este baú tem o mesmo ouro que eu pagaria à besta pela vida da minha filha. É teu.'),
          {
            ask: 'O baú do rei:',
            opts: [
              { l: 'Recusar e dar aos pobres', then: [
                J('Dá este ouro aos pobres de Silena, majestade. E faz três coisas por mim: cuida das igrejas, honra os sacerdotes e não esqueças os que nada têm.'),
                say(REI, SP.rei, 'Três coisas. Vou mandar gravar na porta do palácio, para não esquecer nenhuma.'),
                { set: { ouroAosPobres: true } },
              ] },
              { l: 'Aceitar o ouro', then: [
                { gold: 300 },
                say(REI, SP.rei, 'É teu. Ganhaste cada moeda.'),
                { set: { ouroAceito: true } },
              ] },
            ],
          },
        ] },
        { l: 'Ainda não', then: [] },
      ],
    },
  ];
}

export const SILENA = {
  name: 'Silena, a Cidade do Dragão',
  w: 60, h: 42,
  mood: 'peace',
  generate(m) {
    const rand = rng(313);
    m.border(2, T.TREE);

    // estradas: oeste-leste (Capadócia à encruzilhada do Império) e descida ao pântano
    for (let x = 0; x < m.w; x++) { m.set(x, 15, T.PATH); m.set(x, 16, T.PATH); }
    for (let y = 16; y < m.h; y++) { m.set(22, y, T.PATH); m.set(23, y, T.PATH); }

    // praça central calçada, com o poço e o altar
    m.fillRect(17, 9, 14, 6, T.PATH);
    m.set(20, 12, T.ROCK); // o poço da praça

    // ruelas até as portas
    m.fillRect(23, 7, 2, 2, T.PATH);   // palácio
    m.fillRect(33, 8, 1, 7, T.PATH);   // templo
    m.fillRect(13, 8, 1, 7, T.PATH);   // taverna
    m.fillRect(39, 12, 1, 3, T.PATH);  // casa do áugure
    m.fillRect(24, 21, 8, 1, T.PATH);  // da estrada sul até a forja
    m.fillRect(15, 21, 7, 1, T.PATH);  // da estrada sul até a casa de Mira

    // o pasto de Zenão a leste e o lago pequeno onde bebiam as ovelhas
    m.fillRect(50, 28, 4, 3, T.WATER);
    m.fillRect(49, 27, 6, 1, T.SAND);
    m.fillRect(49, 31, 6, 1, T.SAND);

    // casas (4x3): telhado sólido, porta na segunda coluna do rodapé
    for (const [hx, hy] of HOUSES) m.fillRect(hx, hy, 4, 3, T.ROOF);
    for (const [hx, hy] of DOORS) m.set(hx + 1, hy + 2, T.PATH);

    m.scatter(rand, T.FLOWER, 50);
    m.scatter(rand, T.TREE, 14);
    // a praça e as ruas ficam livres de árvores do sorteio aleatório
    m.fillRect(17, 9, 14, 6, T.PATH);
    m.set(20, 12, T.ROCK);
  },
  // onde o dragão morreu brota uma fonte (depois do batismo)
  onEnter(world, map) {
    if (world.flags.silenaBatizada) map.fillRect(27, 9, 2, 2, T.WATER);
  },
  stamps: [
    ['houseRed', 22, 4], ['column', 20, 5], ['column', 27, 5],   // palácio
    ['houseCream', 32, 5], ['column', 31, 6], ['column', 36, 6], // templo
    ['houseRed', 12, 5],                                         // taverna
    ['houseThatch', 38, 9],                                      // casa do áugure
    ['houseThatch', 30, 18], ['barrel', 34, 20], ['rack', 34, 19], // forja
    ['houseCream', 14, 18],                                      // casa de Mira
    ['houseThatch', 6, 22],                                      // casa de Domna
    ['houseCream', 5, 7], ['houseThatch', 44, 5], ['houseCream', 47, 19],
    ['houseThatch', 36, 27], ['houseCream', 8, 31], ['houseThatch', 27, 31],
    ['lantern', 17, 8], ['lantern', 30, 8],
  ],
  spawns: [], // cidade segura
  altars: [[26, 12]],
  npcs: [
    {
      id: 'sabra', tx: 21, ty: 10, name: 'Princesa Sabra', sprite: SP.sabra, talk: sabraTalk,
      when: (f) => !f.sabraNoGrupo || !!f.sabraFicou,
    },
    { id: 'fausto', tx: 18, ty: 9, name: 'Fausto, o pregoeiro', sprite: SP.fausto, talk: faustoTalk },
    {
      id: 'urna', tx: 24, ty: 10, name: 'A urna do sorteio', kind: 'object', object: 'jar',
      when: (f) => !f.silenaBatizada, talk: urnaTalk,
    },
    { id: 'marcos', tx: 25, ty: 10, name: 'Marcos, guarda da urna', sprite: SP.marcos, talk: marcosTalk },
    { id: 'prisca', tx: 18, ty: 12, name: 'Prisca, a mercadora', sprite: SP.prisca, vendor: 'prisca', talk: priscaTalk },
    { id: 'eutiquio', tx: 29, ty: 13, name: 'Ancião Eutíquio', sprite: SP.eutiquio, talk: eutiquioTalk },
    { id: 'lia', tx: 34, ty: 12, name: 'Lia, a menina', sprite: SP.lia, talk: liaTalk },
    { id: 'bartimeu', tx: 16, ty: 14, name: 'Bartimeu, o cego', sprite: SP.bartimeu, talk: bartimeuTalk },
    {
      id: 'nicanor', tx: 37, ty: 13, name: 'Nicanor, o cambista', sprite: SP.nicanor, talk: nicanorTalk,
      when: (f) => f.nicanorDestino !== 'denunciado',
    },
    {
      id: 'mira', tx: 13, ty: 21, name: 'Mira, a tecelã', sprite: SP.mira,
      talk: (f) => {
        if (f.silenaBatizada) return ['Agora a porta da minha casa fica aberta. Não há mais nada escondido debaixo do tapete, só poeira.'];
        if (f.segredoMira) return ['Bate três vezes e desce. O padre Anastácio está lá embaixo, e a irmã Tecla também.'];
        return [
          f.quintoAchado
            ? 'Quinto voltou! Júlia passou a noite rindo e chorando. Eu ouvi as duas coisas pela parede.'
            : 'Dizem que o dragão levou Quinto, o filho do ferreiro. Júlia não acredita, e eu também não: o menino vivia enfiado nas catacumbas.',
          '(Ela olha o escudo de Jorge e baixa a voz.) Tu trazes uma cruz pintada aí. É moda na Capadócia, ou é outra coisa?',
          {
            ask: 'Mira espera a resposta.',
            opts: [
              { l: 'Maranata', then: [
                J('Maranata.'),
                '(Os olhos dela se enchem d\'água.) Vem, Senhor. Então és dos nossos. Na minha casa, debaixo do tapete do tear, há uma escada.',
                'Desce quando quiseres. Lá embaixo o padre Anastácio reza por Silena, e ninguém de fora sabe.',
                { set: { segredoMira: true } },
              ] },
              { l: 'É só uma cruz.', then: ['Então esquece o que eu perguntei. Aqui em Silena é melhor esquecer depressa.'] },
            ],
          },
        ];
      },
    },
    {
      id: 'zenao', tx: 47, ty: 25, name: 'Zenão, o pastor', sprite: SP.zenao, talk: zenaoTalk,
      when: (f) => f.ovelhaDestino !== 'zenao',
    },
    {
      id: 'branca_s', tx: 48, ty: 26, name: 'Branca', kind: 'lamb', silent: true,
      when: (f) => f.ovelhaAchada && !f.ovelhaDestino,
    },
    { id: 'domna', tx: 10, ty: 25, name: 'Domna, a viúva', sprite: SP.domna, talk: domnaTalk },
    {
      id: 'jorgina', tx: 11, ty: 26, name: 'Branca', kind: 'lamb', silent: true,
      when: (f) => f.ovelhaDestino === 'domna',
    },
    { id: 'sergio', tx: 25, ty: 37, name: 'Sérgio, guarda do portão sul', sprite: SP.sergio, talk: sergioTalk },
    {
      id: 'dragao_domado', tx: 23, ty: 13, name: 'O Dragão domado', kind: 'dragon',
      when: (f) => f.dragaoDerrotado && !f.silenaBatizada, talk: dragonTalk,
    },
    {
      id: 'anastacio_praca', tx: 29, ty: 11, name: 'Padre Anastácio', sprite: SP.anastacio,
      when: (f) => f.silenaBatizada,
      talk: () => [
        'Batizei mais gente nesta fonte do que em vinte anos escondido debaixo da casa de Mira.',
        'Bebe dela, filho. A água cura o corpo, e a oração guarda a jornada. Não desperdices tua Fúria: ela é dom do Alto para a hora mais escura.',
        { do: (w) => { w.player.hp = w.player.hpMax; w.player.faith = w.player.faithMax; } },
        'Jorge bebe da fonte. As feridas fecham e o peito se enche de fé.',
      ],
    },
    // estandartes da cruz depois do batismo
    ...[[17, 9], [30, 9], [21, 7], [26, 7], [17, 14], [30, 14]].map(([tx, ty], i) => ({
      id: `estandarte${i}`, tx, ty, name: 'Estandarte', kind: 'banner', silent: true,
      when: (f) => f.silenaBatizada,
    })),
  ],
  portals: [
    // Via oeste: Capadócia
    { x: 0, y: 13, w: 2, h: 4, to: 'capadocia', tx: 45, ty: 18 },
    // Via sul: Pântano, com Sérgio no portão
    {
      x: 21, y: 41, w: 4, h: 1, to: 'pantano', tx: 22, ty: 3,
      locked: (f) => !f.reiConvencido && !f.temChave && !f.dragaoDerrotado,
      lockedMsg: 'Sérgio cruza a lança na tua frente: "Ordem do rei. Ninguém desce ao pântano."',
    },
    // Estradas do Império, na saída leste
    { x: 57, y: 14, w: 3, h: 4, roads: true },
    // Poço da praça: a descida às Portas do Abismo (Ato III, D1)
    {
      x: 20, y: 13, w: 2, h: 1, to: 'portas_abismo', tx: 17, ty: 3,
      locked: (f) => !f.ascalonForjada,
      lockedMsg: 'Do poço sobe um sussurro antigo. O que dorme lá embaixo só teme uma lança que ainda não foi forjada.',
    },
    // portas das casas
    { x: 23, y: 6, w: 1, h: 1, to: 'silena_palacio', tx: 7, ty: 7, door: true },
    { x: 33, y: 7, w: 1, h: 1, to: 'silena_templo', tx: 7, ty: 7, door: true },
    { x: 13, y: 7, w: 1, h: 1, to: 'silena_taverna', tx: 7, ty: 7, door: true },
    {
      x: 39, y: 11, w: 1, h: 1, to: 'silena_augure', tx: 6, ty: 7, door: true,
      locked: (f) => !f.chaveAugure,
      lockedMsg: 'A porta verde está trancada por dentro e por fora. É a casa do áugure.',
    },
    { x: 31, y: 20, w: 1, h: 1, to: 'silena_forja', tx: 6, ty: 6, door: true },
    { x: 15, y: 20, w: 1, h: 1, to: 'silena_mira', tx: 5, ty: 6, door: true },
  ],
};

// casas com telhado sólido; as listadas em DOORS ganham porta de verdade
const HOUSES = [
  [22, 4], [32, 5], [12, 5], [38, 9], [30, 18], [14, 18], [6, 22],
  [5, 7], [44, 5], [47, 19], [36, 27], [8, 31], [27, 31],
];
const DOORS = [[22, 4], [32, 5], [12, 5], [38, 9], [30, 18], [14, 18]];

// ---------- interiores ----------

export const SILENA_INTERIORS = {
  silena_palacio: makeInterior({
    name: 'Palácio de Silena', w: 15, h: 9, floor: T.PLASTER,
    exit: { to: 'silena', tx: 23, ty: 7 },
    furniture: [
      ['column', 3, 1, 1, 2], ['column', 11, 1, 1, 2],
      ['drawers', 6, 2, 2, 1], ['planter', 1, 2], ['planter', 13, 2],
      ['crate', 12, 6], ['crate', 13, 6], ['table', 2, 5, 2, 1],
    ],
    npcs: [
      {
        id: 'rei', tx: 7, ty: 3, name: REI, sprite: SP.rei,
        talk: (f) => {
          const out = [];
          if (f.silenaBatizada) {
            out.push(f.ouroAosPobres
              ? 'Mandei gravar as tuas três coisas na porta, cavaleiro. As igrejas, os sacerdotes, os pobres. O escriba errou a ortografia de "sacerdotes", mas ficou bonito.'
              : 'O baú foi bem empregado? Silena te deve mais do que ouro, e eu sei disso.');
            out.push('Minha filha não fala de outra coisa senão de ti. Eu finjo que não percebo.');
          } else if (f.dragaoDerrotado) {
            out.push('A besta está na minha praça e o meu povo está nos telhados. Fala com eles, cavaleiro. Eles ouvem a ti, não a mim.');
          } else if (f.augureDestino === 'rei') {
            out.push('Tarquício está no calabouço, atrás daquelas caixas. Trinta anos lendo entranhas no meu altar, e eu nunca li as dele.');
            out.push('O portão sul está aberto para ti. Que os deuses... que o teu Deus te guarde no pântano.');
          } else if (f.augureDestino === 'solto') {
            out.push('Deixaste-o ir? (o rei fica muito tempo calado) Talvez tenhas razão. Sangue chama sangue, e Silena já deu sangue demais.');
            out.push('O portão sul está aberto para ti.');
          } else if (f.reiConvencido) {
            out.push('Calisto te deu a chave. Vai à casa do áugure antes que ele fuja com a verdade.');
          } else if (f.pistaUrna && f.pistaRegistro) {
            out.push('Tribuno. Tens a cara de quem traz notícia ruim. Fala.');
            out.push({
              ask: 'Diante do rei:',
              opts: [
                { l: 'Apresentar as provas contra o áugure', then: [
                  J('As tabuinhas de Sabra têm a marca de Tarquício. E o registro do templo mostra que cada família sorteada o tinha contrariado.'),
                  ...(f.pistaTabuinhas ? [J('A menina Lia achou tabuinhas quebradas atrás do templo, com a mesma marca. Ele refaz a urna antes de cada sorteio.')] : []),
                  ...(f.pistaLanterna ? [J('Bartimeu, o cego, sente o óleo de cedro do áugure passando à meia-noite rumo à urna.')] : []),
                  ...(f.pistaCorreio ? [J('E um correio com o selo de Daciano bate na porta dele a cada lua.')] : []),
                  '(O rei fica de pé.) Trinta anos ele leu as entranhas das aves no meu altar. E eu dei a ele minha filha três vezes.',
                  ...(f.pistaCorreio ? ['Daciano. O governador quer Silena sem herdeira. Uma cidade sem herdeiro vira província, e uma província paga imposto a Nicomédia.'] : []),
                  'Calisto! A chave da casa do áugure. Que ele seja trazido a mim, vivo se possível.',
                  say('Calisto, o mordomo', SP.calisto, 'Aqui está, tribuno. A porta verde, a leste da praça. Ele tranca por dentro, mas esta chave abre dos dois lados.'),
                  'E manda Sérgio abrir o portão sul. Se este homem descobriu uma mentira em três dias, talvez descubra um jeito de matar a besta.',
                  { set: { reiConvencido: true, chaveAugure: true, reiSabeDaciano: !!f.pistaCorreio } },
                  { gold: 50 + 25 * OPTIONAL_CLUES.filter((k) => f[k]).length },
                ] },
                { l: 'Ainda não', then: [] },
              ],
            });
          } else if (f.pistaUrna || f.pistaRegistro) {
            out.push('Uma tabuinha riscada não derruba um áugure, cavaleiro. Nem um livro de nomes. Traz-me as duas coisas juntas e eu te ouço.');
          } else {
            out.push('Então tu és o tribuno da Capadócia. Chegas tarde. Amanhã minha filha vai ao lago.');
            out.push('Já paguei o resgate dela uma vez com metade do meu ouro. O povo disse: os nossos filhos morreram, e o rei quer salvar a dele? Eles tinham razão.');
            out.push('Se há outro caminho, cavaleiro, eu não o encontrei.');
          }
          if (f.qNicanor && !f.nicanorDestino) {
            out.push({
              ask: 'Há mais alguma coisa?',
              opts: [
                { l: 'Denunciar Nicanor', then: [
                  J('O cambista Nicanor vende aos ricos a promessa de que os nomes deles nunca saem na urna. E paga ao áugure uma parte.'),
                  'Nicanor... que jantou na minha mesa no inverno. Guardas! Que ele devolva cada denário a quem enganou.',
                  { set: { nicanorDestino: 'denunciado' } },
                ] },
                { l: 'Nada mais', then: [] },
              ],
            });
          }
          return out;
        },
      },
      {
        id: 'calisto', tx: 5, ty: 4, name: 'Calisto, o mordomo', sprite: SP.calisto,
        talk: (f) => [
          f.reiConvencido
            ? 'A porta verde, a leste da praça. Eu nunca gostei daquele homem. Ele cheirava a cedro e a mentira.'
            : 'O rei recebe, tribuno, mas não espere boas notícias. Ele não dorme desde o primeiro sorteio de Sabra.',
          'Eu sirvo esta casa há vinte anos. Já vi três reis e nenhum dragão. Agora vi um rei e um dragão, e prefiro os três reis.',
        ],
      },
      {
        id: 'guarda_palacio', tx: 10, ty: 6, name: 'Guarda do palácio', sprite: SP.guarda,
        talk: () => ['Não encosta no vaso, tribuno. Foi presente de um embaixador de Antioquia e o rei conta as rachaduras.'],
      },
      {
        id: 'tarquicio_preso', tx: 13, ty: 4, name: 'Tarquício, preso', sprite: SP.tarquicio,
        when: (f) => f.augureDestino === 'rei',
        talk: (f) => [
          f.silenaBatizada
            ? 'Ouvi os cantos do rio daqui de baixo. O padre veio me ver. Eu disse que não queria batismo. Ele disse que ia voltar amanhã. E depois de amanhã.'
            : 'Vieste ver o áugure na jaula? Olha bem. Daciano tem cem como eu, em cem cidades. Vais precisar de muitas jaulas.',
        ],
      },
    ],
  }),

  silena_templo: makeInterior({
    name: 'Templo de Júpiter', w: 15, h: 9, floor: T.PLASTER,
    exit: { to: 'silena', tx: 33, ty: 8 },
    furniture: [
      ['column', 2, 2, 1, 2], ['column', 12, 2, 1, 2], ['column', 2, 5, 1, 2], ['column', 12, 5, 1, 2],
      ['bookcase2', 9, 1, 1, 2], ['table', 4, 3, 2, 1], ['jar', 6, 2],
    ],
    extra(m) { m.set(11, 2, T.FURN); m.set(7, 2, T.FURN); },
    npcs: [
      {
        id: 'hermogenes', tx: 5, ty: 5, name: 'Hermógenes, o escriba', sprite: SP.hermogenes,
        talk: (f) => {
          if (f.silenaBatizada) return ['Copio agora outras palavras. "No princípio era o Verbo." Trinta anos escrevendo o que me ditavam e só agora entendo o que é escrever.'];
          if (f.pistaRegistro) return ['Escrevi trinta anos o que ele ditava. Eu sabia, cavaleiro. Eu sabia e escrevia com letra bonita.'];
          if (f.registroLiberado) return ['A estante do fundo, a da direita. Depressa, antes que alguém entre.'];
          return [
            'O registro dos sorteios é sagrado. Só o áugure lê, só o áugure dita, e eu só escrevo.',
            {
              ask: 'Hermógenes aperta a pena entre os dedos.',
              opts: [
                { l: 'Mostrar a tabuinha marcada', when: (fl) => fl.pistaUrna, then: [
                  J('Olha esta marca no canto. Está em todas as tabuinhas de Sabra.'),
                  '(Ele empalidece.) Esta é a unha dele. Ele entalha assim desde que eu o conheço.',
                  'Está bem. O livro está na estante do fundo, à direita. Eu não vi nada e tu não me viste.',
                  { set: { registroLiberado: true } },
                ] },
                { l: 'Pagar 30 denários', when: has(30), then: [
                  pay(30),
                  'Trinta denários é o que o áugure me paga por um mês de silêncio. Considera que estás comprando o mês seguinte.',
                  'A estante do fundo, à direita.',
                  { set: { registroLiberado: true } },
                ] },
                { l: 'Ameaçá-lo', then: [
                  J('Mostra o registro ou eu mesmo o tiro da estante.'),
                  'Ameaças eu recebo todo dia, de gente que manda mais do que tu. Vai embora, forasteiro.',
                ] },
                { l: 'Deixar para depois', then: [] },
              ],
            },
          ];
        },
      },
      {
        id: 'registro', tx: 11, ty: 2, name: 'Registro dos sorteios', kind: 'object', object: 'bookcase',
        talk: (f) => {
          if (!f.registroLiberado) return ['Uma estante de rolos com o selo do áugure. Hermógenes não tira os olhos de ti.'];
          if (f.pistaRegistro) return ['O registro dos sorteios. Os nomes não mudaram desde a última vez.'];
          return [
            'O registro dos sorteios, em letra miúda. Os nomes das famílias levadas nas últimas estações.',
            'Ao lado de cada nome, uma nota com outra tinta: "recusou o sacrifício", "riu do augúrio", "deve ao templo".',
            'A casa do oleiro, que não pagou o dízimo do áugure. O marido de Domna, que o chamou de charlatão na taverna. Três famílias que não queimavam incenso a Júpiter.',
            'E Sabra. Ao lado: "a mãe mandou tirar Júpiter do palácio".',
            J('Não é sorteio. É uma lista.'),
            { set: { pistaRegistro: true } },
          ];
        },
      },
      {
        id: 'jupiter', tx: 7, ty: 2, name: 'Altar de Júpiter', kind: 'object', object: 'pot',
        talk: (f) => [f.silenaBatizada
          ? 'O altar de Júpiter está vazio. Alguém pintou uma cruz torta na pedra com carvão.'
          : 'Um altar de pedra com cinzas de incenso e penas de ave. Cheira a cedro queimado.'],
      },
    ],
  }),

  silena_taverna: makeInterior({
    name: 'Taverna da Ovelha Magra', w: 15, h: 9, floor: T.WOOD,
    exit: { to: 'silena', tx: 13, ty: 8 },
    furniture: [
      ['barrel', 1, 2], ['barrel', 2, 2], ['shelf', 4, 1], ['shelf', 5, 1],
      ['table', 3, 3, 2, 1], ['table', 9, 4, 2, 1], ['table', 9, 6, 2, 1],
      ['stool', 8, 4], ['stool', 11, 6], ['jar', 13, 2], ['crate', 13, 6],
    ],
    npcs: [
      {
        id: 'febe', tx: 4, ty: 4, name: 'Febe, a taverneira', sprite: SP.febe,
        talk: (f) => [
          f.silenaBatizada
            ? 'Desde o batismo vendo menos vinho e mais pão. Os homens querem chegar sóbrios à missa. Ainda bem que não é todo dia.'
            : 'Bem-vindo à Ovelha Magra. O nome é porque era o que sobrava para servir depois que o dragão comeu as gordas.',
          {
            ask: 'Febe enxuga um copo.',
            opts: [
              { l: 'Um copo de vinho (5 denários)', when: has(5), then: [
                pay(5),
                { do: (w) => { w.player.hp = Math.min(w.player.hpMax, w.player.hp + 40); } },
                'Vinho de Tiro, que Hiram trouxe. Esquenta o peito e cura o que a lança não cura.',
              ] },
              { l: 'Notícias da cidade', then: [
                f.augureDestino
                  ? 'Só se fala do áugure. Galo jura que sabia de tudo desde o começo. Galo jura muita coisa.'
                  : 'Notícias? Amanhã sorteiam a princesa outra vez. Galo ali bebe desde ontem e fala de um correio de Nicomédia. Fala com ele, se aguentares o hálito.',
              ] },
              { l: 'Até logo', then: [] },
            ],
          },
        ],
      },
      {
        id: 'galo', tx: 10, ty: 5, name: 'Galo, soldado de folga', sprite: SP.galo,
        talk: (f) => {
          if (f.pistaCorreio) return ['Selo de Daciano, eu te digo. Com a águia de duas cabeças. Ou eram duas águias. Estava escuro.'];
          return [
            'Soldado sem guerra é soldado na taverna. Senta, tribuno. Paga um vinho a um velho legionário?',
            {
              ask: 'Galo empurra o copo vazio na tua direção.',
              opts: [
                { l: 'Pagar-lhe um vinho (5 denários)', when: has(5), then: [
                  pay(5),
                  'Que os deuses te deem filhos homens. Escuta: na lua passada eu estava de guarda na rua de leste.',
                  'Vi um correio imperial bater na porta verde, a do áugure. Selo de Nicomédia. Selo do governador Daciano.',
                  'O áugure abriu, pegou um saco que tilintava e sorriu como quem recebe paga. No dia seguinte saiu o nome de Sabra.',
                  { set: { pistaCorreio: true } },
                ] },
                { l: 'Quem é Daciano?', then: [
                  J('Quem é esse Daciano?'),
                  'O governador da Bitínia, em Nicomédia. Manda queimar quem não sacrifica aos deuses. Dizem que tem uma roda de pregos para os teimosos.',
                  'Se fosse eu, tribuno, não deixava esse homem ouvir o meu nome.',
                ] },
                { l: 'Deixá-lo beber em paz', then: [] },
              ],
            },
          ];
        },
      },
      {
        id: 'hiram', tx: 12, ty: 4, name: 'Hiram de Tiro, mercador', sprite: SP.hiram,
        talk: (f) => [
          'Hiram de Tiro, vendo púrpura, vidro e notícias. As notícias são de graça, que ninguém paga por elas.',
          {
            ask: 'Perguntar a Hiram:',
            opts: [
              { l: 'Das estradas do Império', then: [
                'A estrada a leste leva a Forte Sebaste, onde os soldados de Sebastião ainda guardam a fronteira. Depois vem a costa e o Porto de Luzia.',
                'Nenhuma caravana passa desde que o dragão acordou. Eu mesmo estou preso aqui há três luas, bebendo o vinho que trouxe para vender.',
              ] },
              { l: 'De Nicomédia', then: [
                'Nicomédia é onde o imperador mora quando não está em guerra. E Daciano governa por ele quando está.',
                'Lá queimam livros de cristãos na praça. Eu vendo a lenha. (ele ri) É piada, tribuno. Mais ou menos.',
              ] },
              { l: 'Até logo', then: [] },
            ],
          },
          ...(f.silenaBatizada ? ['Agora Silena quer cruzes de vidro de Tiro. Abençoado seja o teu Deus, que é bom para o comércio.'] : []),
        ],
      },
    ],
  }),

  silena_forja: makeInterior({
    name: 'Forja de Rufo', w: 13, h: 8, floor: T.STONE, wall: T.IWALL,
    exit: { to: 'silena', tx: 31, ty: 21 },
    furniture: [
      ['rack', 1, 1, 2, 1], ['rack', 9, 1, 2, 1], ['barrel', 11, 2], ['bucket', 4, 2],
      ['crate', 1, 5], ['chest', 11, 5], ['table', 6, 2, 2, 1],
    ],
    npcs: [
      {
        id: 'rufo', tx: 6, ty: 4, name: 'Rufo, o ferreiro', sprite: SP.rufo, vendor: 'rufo',
        talk: (f) => {
          const opts = [{ l: 'Negociar', then: [{ shop: 'rufo' }] }];
          if (f.quintoAchado && !f.quintoPago) {
            return [
              'Tribuno. Meu filho voltou. Sujo, magro e vivo.',
              '(O ferreiro não sabe o que fazer com as mãos.) Eu não tenho muito. Toma esta espada, a melhor que fiz este ano. E isto, para a estrada.',
              { item: { slot: 'arma', rarity: 1, name: 'Gládio de Rufo', value: 4 } },
              { gold: 60 },
              { set: { quintoPago: true } },
            ];
          }
          const line = f.quintoPago
            ? 'Quinto já martela comigo. Mal, mas martela. Traz denários e essa lança sai daqui mais mortal.'
            : f.qQuinto
              ? 'Júlia te pediu para procurar o menino, eu sei. Eu não tive coragem de descer. Um ferreiro com medo do escuro. Ri, se quiseres.'
              : 'Traz denários e essa lança sai da minha forja mais mortal. Do resto não quero falar.';
          return [line, { ask: 'Rufo limpa as mãos no avental.', opts: [...opts, { l: 'Até logo', then: [] }] }];
        },
      },
      {
        id: 'julia', tx: 9, ty: 4, name: 'Júlia, mulher do ferreiro', sprite: SP.julia,
        talk: (f) => {
          if (f.quintoAchado) return ['Ele chegou com teias de aranha no cabelo e pedindo pão. Eu dei pão e um tabefe. Depois mais pão.'];
          if (f.qQuinto) return ['Ele levou uma vela da minha cozinha. Se ela apagou, ele está no escuro. Ele tem medo do escuro, cavaleiro.'];
          return [
            'Todos dizem que foi o dragão. Mas o dragão leva os sorteados, e o nome de Quinto nunca saiu da urna.',
            'Meu menino brincava nas catacumbas, sob o pântano, com uma vela roubada da minha cozinha. Ele está lá embaixo. Vivo ou morto, eu quero saber.',
            {
              ask: 'Júlia segura o teu braço.',
              opts: [
                { l: 'Eu o trarei de volta', then: [
                  J('Se ele estiver lá embaixo, eu o trago.'),
                  'As catacumbas têm paredes que enganam, ele sempre dizia. Paredes que não são paredes. Eu achava que era história de menino.',
                  { set: { qQuinto: true } },
                ] },
                { l: 'Não posso prometer', then: ['Ninguém pode. Mas tu és o primeiro que não me disse para esquecer.', { set: { qQuinto: true } }] },
              ],
            },
          ];
        },
      },
      {
        id: 'quinto_casa', tx: 3, ty: 4, name: 'Quinto', sprite: SP.quinto,
        when: (f) => f.quintoAchado,
        talk: (f) => [f.silenaBatizada
          ? 'Fui batizado de novo! Quer dizer, pela primeira vez. Eu queria ser batizado na lama, mas o padre não deixou.'
          : 'A parede abriu quando a tua luz chegou perto. Eu juro! Paredes que não são paredes, eu sempre disse.'],
      },
    ],
  }),

  silena_mira: makeInterior({
    name: 'Casa de Mira', w: 11, h: 8, floor: T.WOOD,
    exit: { to: 'silena', tx: 15, ty: 21 },
    furniture: [['bed', 1, 2], ['shelf', 3, 1], ['drawers', 7, 2, 2, 1], ['pot', 9, 5], ['stool', 2, 5]],
    portals: [{
      x: 5, y: 3, w: 1, h: 1, to: 'silena_cripta', tx: 7, ty: 3,
      locked: (f) => !f.segredoMira,
      lockedMsg: 'Um tapete grosso cobre o chão diante do tear. Por baixo, as tábuas soam ocas.',
    }],
    extra(m) { m.set(5, 3, T.STAIRS); },
    npcs: [{
      id: 'tear', tx: 4, ty: 2, name: 'O tear de Mira', kind: 'object', object: 'rack',
      talk: (f) => [f.segredoMira
        ? 'No tecido, entre os peixes e as videiras, Mira teceu uma letra grega: ΙΧΘΥΣ. Peixe. Jesus Cristo, Filho de Deus, Salvador.'
        : 'Um pano pela metade, com peixes e videiras. Mira tece bem.'],
    }],
  }),

  silena_cripta: makeInterior({
    name: 'Igreja escondida', w: 15, h: 10, floor: T.STONE, wall: T.CWALL, dark: 'torch',
    exit: { to: 'silena_mira', tx: 5, ty: 4 },
    furniture: [['grave', 2, 3], ['grave', 12, 3], ['lantern', 4, 1, 1, 2], ['lantern', 10, 1, 1, 2]],
    altars: [[7, 2]],
    npcs: [
      {
        id: 'anastacio', tx: 6, ty: 4, name: 'Padre Anastácio', sprite: SP.anastacio,
        when: (f) => !f.silenaBatizada,
        talk: (f) => {
          const out = [
            'Bem-vindo à casa de Deus, filho, ainda que seja debaixo da casa de uma tecelã.',
            'Das famílias sorteadas este ano, três eram nossas. Recusaram o incenso a Júpiter e o áugure não esqueceu.',
          ];
          if (!f.bencaoAnastacio) {
            out.push('Leva isto. Óleo bento e mel, que curam melhor que os unguentos de Prisca e custam menos.');
            out.push({ potions: 2 }, { set: { bencaoAnastacio: true } });
          }
          out.push('Ora nos altares: a oração cura o corpo e guarda a jornada. E não desperdices tua Fúria, que é dom do Alto para a hora mais escura.');
          return out;
        },
      },
      {
        id: 'tecla', tx: 9, ty: 5, name: 'Irmã Tecla', sprite: SP.tecla,
        talk: (f) => [
          'Eu cuido dos doentes que ninguém mais quer ver. Lá em cima chamam de maldição. Aqui chamamos de próximo.',
          {
            ask: 'Perguntar à irmã Tecla:',
            opts: [
              { l: 'Das catacumbas', then: [
                'Lá dormem os mártires de Silena, e uma relíquia de Santa Bárbara. O pai dela a prendeu numa torre por causa da fé. O raio caiu sobre ele.',
                'O santuário fica atrás de uma porta que só se abre com fogo. Na entrada há um afresco dos quatro viventes do Apocalipse.',
                'Leão, novilho, homem, águia. Nessa ordem está escrito no livro, e nessa ordem se acendem as coisas santas.',
              ] },
              { l: 'Da fé', then: [
                'Eu era noiva de um rico de Icônio quando ouvi Paulo pregar pela janela. Larguei o noivo. Ele nunca me perdoou.',
                '(Ela sorri.) Bem, essa é outra Tecla, a de antigamente. Eu só fiquei com o nome dela. Mas a janela eu também tive.',
              ] },
              { l: 'Até logo', then: [] },
            ],
          },
          ...(f.silenaBatizada ? ['Agora subimos. Os doentes também. O sol faz bem a quem passou anos aqui embaixo.'] : []),
        ],
      },
      {
        id: 'fiel', tx: 3, ty: 6, name: 'Fiel ajoelhado', sprite: 'mira:200:-15',
        talk: () => ['(Ele reza baixinho e não levanta a cabeça.) Kyrie eleison. Christe eleison.'],
      },
    ],
  }),

  silena_augure: makeInterior({
    name: 'Casa do Áugure', w: 13, h: 9, floor: T.PLASTER,
    exit: { to: 'silena', tx: 39, ty: 12 },
    furniture: [
      ['bookcase', 1, 1, 1, 2], ['bookcase2', 2, 1, 1, 2], ['table', 5, 3, 2, 1],
      ['jar', 10, 2], ['pot', 11, 2], ['chest', 11, 6],
    ],
    portals: [{ x: 9, y: 5, w: 1, h: 1, to: 'silena_porao', tx: 8, ty: 3 }],
    puzzle: {
      floor: T.PLASTER,
      levers: [
        { tx: 2, ty: 4, id: 'corvo', label: 'Alavanca do corvo' },
        { tx: 2, ty: 6, id: 'coruja', label: 'Alavanca da coruja' },
        { tx: 4, ty: 6, id: 'gralha', label: 'Alavanca da gralha' },
      ],
      doors: [{
        key: 'alcapao', tiles: [[9, 5]], floor: T.STAIRS,
        open: (st) => st.levers.corvo && st.levers.coruja && !st.levers.gralha,
        msg: 'Um estalo sob o assoalho. O alçapão se abre para uma escada.',
      }],
      onSolve: { alcapao: (w) => { w.flags.alcapaoAberto = true; } },
    },
    npcs: [{
      id: 'bilhete', tx: 6, ty: 4, name: 'Bilhete sobre a mesa', kind: 'object', object: 'stool',
      talk: (f) => [
        'Uma tabuinha de cera na letra do áugure, ainda mole: "Só o corvo e a coruja me respondem. A gralha mente sempre."',
        'Ao lado, um selo de cera vermelha com uma águia. O selo de Nicomédia.',
        ...(f.pistaCorreio ? [] : [J('Daciano. O que o governador quer com uma urna de Silena?')]),
      ],
    }],
  }),

  silena_porao: makeInterior({
    name: 'Porão do Áugure', w: 17, h: 13, floor: T.STONE, wall: T.CWALL, dark: 'torch', mood: 'dark',
    exit: { to: 'silena_augure', tx: 9, ty: 6 },
    furniture: [['crate', 1, 2], ['crate', 2, 2], ['barrel', 14, 2], ['jar', 15, 2]],
    spawns: [['augure', 8, 6]],
    npcs: [{
      id: 'tarquicio_vencido', tx: 8, ty: 6, name: 'Tarquício, o áugure', sprite: SP.tarquicio,
      when: (f) => f.augureVencido && !f.augureDestino,
      talk: () => augureScene(),
    }],
  }),
};

// a saída dos interiores fica no rodapé; no porão é uma escada no topo
SILENA_INTERIORS.silena_porao.portals = [
  { x: 7, y: 1, w: 3, h: 1, to: 'silena_augure', tx: 9, ty: 6 },
];
SILENA_INTERIORS.silena_porao.generate = ((gen) => (m) => {
  gen(m);
  m.fillRect(7, 1, 3, 1, T.STAIRS);
  m.fillRect(7, 12, 3, 1, T.CWALL); // sem saída pelo rodapé
})(SILENA_INTERIORS.silena_porao.generate);
SILENA_INTERIORS.silena_cripta.portals = [
  { x: 6, y: 1, w: 3, h: 1, to: 'silena_mira', tx: 5, ty: 4, door: true },
];
SILENA_INTERIORS.silena_cripta.generate = ((gen) => (m) => {
  gen(m);
  m.fillRect(6, 1, 3, 1, T.STAIRS);
  m.fillRect(6, 9, 3, 1, T.CWALL);
})(SILENA_INTERIORS.silena_cripta.generate);

// moradores de Silena que as escolhas mandam para a Capadócia
export const CAPADOCIA_EXTRA_NPCS = [
  {
    id: 'zenao_capadocia', tx: 30, ty: 24, name: 'Zenão, o pastor', sprite: SP.zenao,
    when: (f) => f.ovelhaDestino === 'zenao',
    talk: () => ['Aqui o capim é verde e a água não queima. Branca já engordou. Na primavera, se Deus quiser, serão duas.'],
  },
  {
    id: 'branca_capadocia', tx: 31, ty: 25, name: 'Branca', kind: 'lamb', silent: true,
    when: (f) => f.ovelhaDestino === 'zenao',
  },
  {
    id: 'tarquicio_penitente', tx: 40, ty: 21, name: 'Um andarilho descalço', sprite: SP.tarquicio,
    when: (f) => f.augureDestino === 'solto',
    talk: (f) => [
      'Tribuno. Tu me deixaste ir e eu fui. Os pés sangram, mas eu durmo melhor do que dormia em Silena.',
      f.silenaBatizada
        ? 'Ouvi que Silena foi batizada. Um pastor da estrada me falou do teu Cristo. Eu ri. Depois parei de rir. Ainda não sei o que fazer com isso.'
        : 'Não volto para Silena. Mas se encontrar o correio de Daciano nesta estrada, vou mandá-lo embora com um recado que ele não vai gostar.',
    ],
  },
];

// Branca, perdida no pântano
export const PANTANO_EXTRA_NPCS = [{
  id: 'branca_pantano', tx: 17, ty: 6, name: 'Branca, a ovelha', kind: 'lamb',
  when: (f) => f.qOvelha && !f.ovelhaAchada,
  talk: () => [
    'Bééé.',
    J('Calma, Branca. Zenão te espera. Vem comigo, devagar.'),
    'A ovelha hesita, cheira a tua mão e vem atrás de ti, enlameada até as orelhas.',
    { set: { ovelhaAchada: true } },
  ],
}];
