// Ato IV, a Paixão (Fase F6): Jorge volta a Nicomédia por vontade própria,
// rasga o edito e é preso. Sem armas, ele atravessa as provas da Legenda
// Áurea e da vida oriental (a roda de espadas, o chumbo derretido, o
// cemitério, o templo dos ídolos) enquanto o grupo age por fora. Alexandra
// confessa e morre, Atanásio é decapitado, e o fim é junto ao muro.
//
// A morte de Jorge é fixa (decisão do usuário). As escolhas dos atos
// anteriores mudam quem está com ele, o que Diocleciano ouve e o epílogo.

import { T, TILE_PX, VIEW_W } from './constants.js';
import { sfx } from './audio.js';

const J = (t) => ({ who: 'Jorge', t });
const DAC = (t) => ({ who: 'Daciano', sprite: 'anastacio:290:-25', t });
const ALE = (t) => ({ who: 'Alexandra', sprite: 'mira:270:-15', t });
const DIO = (t) => ({ who: 'Diocleciano', sprite: 'teodoro:280:-6', t });
const ATA = (t) => ({ who: 'Atanásio', sprite: 'anastacio:220:-8', t });
const DEM = (t) => ({ who: 'Demétrio', sprite: 'jorge:28:-6', t });
const SAB = (t) => ({ who: 'Sabra', sprite: 'sabra', t });
const RAF = (t) => ({ who: 'Rafael', sprite: 'espirito:200:10', t });
const SP = {
  daciano: 'anastacio:290:-25', alexandra: 'mira:270:-15', carcereiro: 'teodoro:20:-20',
  soldado: 'jorge:210:-18', fausto: 'teodoro:200:10', velha: 'mira:30:-20',
  menino: 'sabra:100:16', padeiro: 'teodoro:40:6', carrasco: 'jorge:0:-30',
};

const travel = (to, tx, ty, card) => ({ do: (w) => { w.pendingTravel = { to, tx, ty, card }; } });
const narrador = (w) => (w.flags.rafaelRevelado ? 'Rafael' : 'O Anjo');

// em que ponto da Paixão estamos (o carcereiro conduz na ordem)
export function etapaPaixao(f) {
  if (!f.paixaoPreso) return 'chegada';
  if (!f.provaRoda) return 'roda';
  if (!f.provaChumbo) return 'chumbo';
  if (!f.provaCemiterio) return 'cemiterio';
  if (!f.provaTemplo) return 'templo';
  return 'muro';
}

// ---------------------------------------------------------------------------
// a cidade: a chegada, o edito rasgado e, no fim, o muro
// ---------------------------------------------------------------------------

function editoColunaTalk(f) {
  if (f.paixaoPreso) return ['No lugar do edito, só os pregos e um pedaço de papiro rasgado que o vento não levou.'];
  return [
    'Na coluna da praça está pregado o quarto edito, com o selo de púrpura: todos sacrificarão, sob pena de morte.',
    { who: 'Fausto, o pregoeiro', sprite: SP.fausto, t: '"Tribuno Jorge?! Eu li esse papel aqui, no ano do primeiro edito, e tu estavas na praça. Por favor. Por favor, não faças isso."' },
    {
      ask: 'O edito na coluna:',
      opts: [
        { l: 'Arrancar o edito e rasgá-lo diante de todos', then: [
          'Jorge arranca o papiro da coluna e o rasga de alto a baixo. O selo de cera cai no chão e alguém pisa nele sem querer.',
          J('Sou Jorge da Capadócia, tribuno da guarda, e sou cristão. Não sacrifico aos ídolos, nem ao gênio do imperador. Que Deus perdoe quem escreveu isto.'),
          'A praça fica em silêncio. Depois, a guarda chega correndo.',
          DAC('Eu sabia que voltarias. Os soldados como tu sempre voltam para morrer onde todos podem ver.'),
          DAC('Tirem-lhe a lança, a espada, o cinto. Que ele fique só com o deus dele, e vejamos o que esse deus faz por um homem desarmado.'),
          J('Fica com o ferro, Daciano. O que me guarda não se tira de mim.'),
          { set: { paixaoPreso: true, desarmado: true } },
          travel('nic_carcere', 4, 7, ['Jorge é levado ao cárcere de Nicomédia.', 'Sem lança, sem espada, sem cinto.']),
        ] },
        { l: 'Ainda não. Falar antes com os amigos.', then: [
          'Jorge solta o papiro. Fausto respira de novo.',
        ] },
      ],
    },
  ];
}

function alexandraCidadeTalk(f) {
  if (f.paixaoAcordo) {
    return [ALE('A guarda do palácio me obedece até a porta da prisão. Daí para dentro, só Deus. Vai à coluna quando estiveres pronto.')];
  }
  return [
    'Uma dama de véu escuro espera junto às colunas. Jorge conhece o véu: é o mesmo do lenço de púrpura que ele carrega desde a partida.',
    ALE('Tribuno. Eu te dei esse lenço na noite em que partiste para a Líbia. Sou Alexandra, mulher do imperador.'),
    ALE('Sei por que voltaste. Também sei que não vou te convencer a fugir. Então escuta: os teus amigos vão entrar comigo na corte, como servos da minha casa.'),
    ALE('Daciano vai querer te quebrar diante de todos. Enquanto ele olha para ti, os teus amigos vão estar onde ele não olha.'),
    f.prolLenco
      ? J('Guardei o lenço todo o caminho. Agora sei de quem era.')
      : J('Uma imperatriz arriscando a casa por um soldado. Por quê?'),
    ALE('Porque desde a primeira vez que te vi, tenho vontade de rezar e não sei como. Talvez eu aprenda vendo-te.'),
    { set: { paixaoAcordo: true } },
  ];
}

function demetrioCidadeTalk(f) {
  if (f.demetrioVolta) return [DEM('Estou contigo até onde me deixarem ir. E depois disso, também.')];
  return [
    'Demétrio está de pé junto ao muro do quartel, sem elmo, com o cinto de tribuno de volta na cintura.',
    DEM('Cassiano me mandou o cinto por um mercador de Sebaste. Com um bilhete: "Era teu. Continua sendo."'),
    DEM('Eu fui ao pretório ontem e disse ao decurião que retiro o incenso. Ele riu e disse que incenso não se retira. Mas eu retirei, Jorge, aqui dentro.'),
    J('Então vem. Desta vez, até o fim.'),
    { set: { demetrioVolta: true } },
    '✝ Demétrio voltou ao grupo.',
  ];
}

// o povo de Nicomédia no dia do quarto edito
const POVO = [
  { id: 'nic_velha', tx: 12, ty: 11, name: 'Aquilina, a vendedora de figos', sprite: SP.velha,
    lines: (f) => (f.caminhoMuro
      ? ['"Vão levá-lo ao muro velho. Eu vou estar lá. Uma velha a mais na multidão não muda nada, mas ele vai ver um rosto amigo."']
      : ['"Todos têm de sacrificar até a lua nova. Eu já tenho setenta anos, soldado. Os deuses que me esperem mais um pouco."']) },
  { id: 'nic_menino', tx: 26, ty: 17, name: 'Leôncio, o menino da fonte', sprite: SP.menino,
    lines: (f) => (f.paixaoPreso
      ? ['"Disseram que te puseram numa roda de espadas e a roda quebrou. Eu contei para todo mundo. Ninguém acredita, mas todo mundo escuta."']
      : ['"Tu és o que matou o dragão? Meu pai disse que dragão não existe. Meu pai também disse que o imperador é deus."']) },
  { id: 'nic_padeiro', tx: 8, ty: 17, name: 'Eutimio, o padeiro', sprite: SP.padeiro,
    lines: (f) => (f.provaTemplo
      ? ['"O templo de Apolo ardeu inteiro, com os ídolos dentro. O fogo caiu de um céu sem nuvem. Hoje ninguém comprou pão: todos foram ver as cinzas."']
      : ['"O certificado de sacrifício custa mais que um mês de farinha. Os ricos compram, os pobres sacrificam. Eu fecho a porta e faço pão."']) },
];

function carrascoTalk(f) {
  const out = [
    'O muro velho de Nicomédia, ao norte da praça, o mesmo que Jorge via do pátio de treino quando era moço.',
    'A guarda forma um quadrado. A multidão se espreme nas escadas. Aquilina, a dos figos, está na primeira fila.',
  ];
  if (f.demetrioVolta) out.push(DEM('Jorge. Eu fico aqui, na tua frente, até o último momento. Pelo menos isso eu não vou perder.'));
  else if (f.demetrioCaiu) out.push('Entre os soldados da escolta, Jorge reconhece Demétrio. Ele não levanta os olhos do chão.');
  if (f.sabraNoGrupo && !f.sabraFicou) out.push(SAB('Em Silena tu me tiraste do lago. Aqui eu não posso te tirar de nada. Então eu rezo, que foi o que tu me ensinaste.'));
  out.push(RAF('Estou aqui, Jorge. Como no caminho de Ecbátana. Não te solto o braço.'));
  out.push('O carrasco pergunta se Jorge quer dizer alguma coisa. Jorge se ajoelha.');
  out.push({
    ask: 'A última oração de Jorge:',
    opts: [
      { l: 'Pelos que vão invocar o seu nome', then: [
        J('Senhor, quem se lembrar de mim no perigo, no mar, na guerra ou na doença, ouve-o por amor do teu nome. E a mim, recebe.'),
        { set: { oracaoFinal: 'invocacao' } },
      ] },
      { l: 'Por Daciano e pelos que o servem', then: [
        J('Senhor, não lhes imputes este pecado. Eles não sabem o que fazem, e eu também já não soube.'),
        { set: { oracaoFinal: 'perdao' } },
      ] },
      { l: 'Pelos amigos que ficam', then: [
        J('Senhor, guarda Sabra, guarda Demétrio, guarda os meninos da fonte e a velha dos figos. Eu vou na frente para lhes preparar lugar.'),
        { set: { oracaoFinal: 'amigos' } },
      ] },
    ],
  });
  out.push({ backdrop: 'muro' });
  out.push('Era o vigésimo terceiro dia de abril. A espada desceu uma vez.');
  out.push({ set: { paixaoFeita: true, desarmado: false } });
  out.push({ do: (w) => { w.endingT = 3.2; } });
  return out;
}

// ---------------------------------------------------------------------------
// o cárcere: a visão do Senhor, o carcereiro, as visitas
// ---------------------------------------------------------------------------

function visaoCarcereScene() {
  return [
    'A cela é úmida e o teto é baixo. Jorge reza deitado no chão, porque não cabe de joelhos.',
    'À meia-noite a cela se enche de uma luz que não vem da janela.',
    { who: 'Uma voz', t: 'Coragem, Jorge. Eu estou contigo. Vais sofrer muito, mas nada do que sofreres será perdido, e muitos vão crer por tua causa.' },
    J('Senhor, eu não peço que me tires daqui. Peço só que não me soltes a mão.'),
    'A luz se apaga. As feridas da viagem já não doem. Do lado de fora, um guarda que viu a claridade pela grade faz o sinal da cruz sem saber por quê.',
    { set: { visaoCarcere: true } },
  ];
}

function carcereiroTalk(f) {
  const e = etapaPaixao(f);
  if (e === 'roda') {
    return [
      '"Bom dia, tribuno. Hoje é a roda. Daciano mandou fazer uma de espadas, com lâminas nos raios. Diz que vai te cortar em pedaços diante da corte."',
      '"Eu não queria estar no teu lugar. Também não queria estar no meu."',
      travel('nic_roda', 8, 11, ['A primeira prova: a roda de espadas.']),
    ];
  }
  if (e === 'chumbo') {
    return [
      '"Contaram que a roda se partiu sozinha. Que um rapaz de luz te levantou do chão." Ele baixa a voz. "Hoje é o caldeirão de chumbo. Eles já estão acendendo o fogo desde a madrugada."',
      travel('nic_chumbo', 7, 10, ['A segunda prova: o chumbo derretido.']),
    ];
  }
  if (e === 'cemiterio') {
    return [
      '"O chumbo esfriou contigo dentro. Os ferreiros não falam de outra coisa."',
      '"Agora os juízes querem outra coisa. Dizem: se o deus dele é o Deus dos vivos e dos mortos, que ele levante um morto no cemitério do oeste."',
      travel('nic_cemiterio', 15, 19, ['A terceira prova: o cemitério do oeste.']),
    ];
  }
  if (e === 'templo') {
    return [
      '"Daciano mudou de tom. Agora te promete honras se sacrificares a Apolo, no templo, diante do imperador. Acho que ele está com medo de ti."',
      J('Leva-me ao templo, então. Quero ver os deuses dele de perto.'),
      travel('nic_templo', 10, 13, ['O templo de Apolo, diante do imperador.']),
    ];
  }
  return [
    '"Amanhã cedo, o muro velho." Ele pega uma moringa e põe na tua mão. "Água fresca. É o que eu posso."',
    '"Os soldados dizem que vais pedir para morrer de pé. Eu disse que tu vais pedir para rezar antes. Apostei dois asses."',
    { set: { caminhoMuro: true } },
    travel('nic_cidade', 31, 6, ['O muro velho de Nicomédia.', 'Vinte e três de abril.']),
  ];
}

function alexandraCarcereTalk(f) {
  const e = etapaPaixao(f);
  if (e === 'chumbo') {
    return [
      ALE('Eu vi a roda se partir. Estava na galeria das damas, com o rosto coberto. Quando os raios voaram, eu disse o nome de Cristo em voz alta, e ninguém ouviu, porque todos gritavam.'),
      ALE('Os teus amigos estão nos aposentos dos meus servos. O mago trabalha de noite nas cordas e nos pinos. Ele diz que conhece cada máquina que Daciano mandou fazer.'),
    ];
  }
  if (e === 'cemiterio') {
    return [
      ALE('O caldeirão... Jorge, os ferreiros saíram de lá chorando. Um deles me pediu para ser batizado e eu não soube o que responder. Nem eu sou.'),
      J('Então pede ao presbítero da rua dos curtidores. Ele batiza de noite, no poço do pátio.'),
    ];
  }
  return [
    ALE('Diocleciano vai ao templo amanhã. Ele está cansado, Jorge. Dorme pouco, tem medo dos sonhos. Não é o monstro que pintam. É pior: é um homem que já não sabe parar.'),
  ];
}

// ---------------------------------------------------------------------------
// as cenas das provas
// ---------------------------------------------------------------------------

function rodaPartidaScene() {
  return [
    { backdrop: 'roda' },
    'Com um estalo seco, o eixo cede. A roda gira mais uma meia volta, inclina e se parte em quatro, e as lâminas se cravam na areia longe de todos.',
    'Jorge está caído, ferido nas pernas e nos braços. Antes que os guardas cheguem, um rapaz que ninguém viu entrar o levanta pelo braço, e as feridas se fecham.',
    DAC('Quem é esse? Prendam esse rapaz! Onde ele foi?'),
    'Não há rapaz nenhum. Na galeria das damas, uma mulher de véu escuro ficou de pé.',
    { set: { provaRoda: true } },
    travel('nic_carcere', 4, 7, ['A roda de espadas se partiu.']),
  ];
}

function chumboFrioScene() {
  return [
    'O chumbo para de ferver. Os ferreiros sobem na borda do caldeirão e olham para dentro.',
    'Jorge está sentado no metal líquido como quem toma um banho morno depois da estrada, e reza o salmo do pastor em voz baixa.',
    { who: 'Um ferreiro', t: '"Eu mesmo pus o fogo. Eu mesmo. Daciano, isto não é feitiço. Eu sei a quantos graus o chumbo corre."' },
    DAC('Tirem-no daí. E tirem esse ferreiro da minha frente.'),
    { set: { provaChumbo: true } },
    travel('nic_carcere', 4, 7, ['O chumbo esfriou.']),
  ];
}

function ressurreicaoSteps() {
  return [
    J('É este.'),
    'Jorge se ajoelha diante da lápide sem nome. Os juízes olham de longe, com os mantos sobre o nariz.',
    J('Senhor, que disseste a Lázaro: sai para fora. Mostra a estes homens que tu és o Deus dos vivos e dos mortos.'),
    'A terra se move. A tampa range. Um homem velho se senta dentro da cova, coberto de pó, e olha em volta como quem acorda tarde.',
    { who: 'O homem do túmulo', t: '"Morri antes de ouvir falar desse Cristo, e passei todo este tempo no escuro. Batizai-me, para que eu não volte para lá."' },
    'Jorge bate com o pé no chão e brota uma fonte entre as lápides. O velho é batizado ali mesmo, diante dos juízes.',
    { set: { provaCemiterio: true } },
    { do: (w) => {
      if (w.flags.atanasioNoGrupo && !w.flags.atanasioMorto) w.pendingDialogue = { scene: 'morteAtanasio', name: 'Daciano', sprite: SP.daciano };
      else w.pendingTravel = { to: 'nic_carcere', tx: 4, ty: 7, card: ['O morto se levantou.'] };
    } },
  ];
}

function morteAtanasioScene() {
  return [
    DAC('Feitiçaria! Isto tem nome, e o nome é Atanásio! Eu reconheço o cheiro das tuas ervas, mago. Foste tu que ensinaste a ele!'),
    ATA('Eu fazia feitiço, Daciano. Vinte anos a teu serviço. Fiz o vinho para ele, lembras? O feitiço eu conheço. Isto não é feitiço.'),
    ATA('Isto é Deus. E eu creio nele, com o nome e com o resto.'),
    DAC('Então morre por ele, que é o que ele gosta. Levem-no ao muro. Agora.'),
    ATA('Jorge. Não te aflijas. Tu bebeste dois copos de veneno por mim, sem saber. Eu bebo este por ti, sabendo.'),
    'Atanásio é levado pelos guardas sem resistir. Antes do anoitecer, a cabeça dele rola junto ao muro velho.',
    { set: { atanasioMorto: true } },
    '✝ Atanásio morreu mártir em Nicomédia.',
    travel('nic_carcere', 4, 7, ['O morto se levantou.', 'Atanásio foi decapitado.']),
  ];
}

function temploEntradaScene(f) {
  return [
    'O templo de Apolo está cheio. No fundo, num estrado de púrpura, um homem de barba grisalha se apoia no braço do trono como se o trono fosse pesado demais.',
    DIO('Então este é o tribuno. Tem cara de camponês da Capadócia. Daciano me disse que eras um gigante.'),
    DAC('Divino Augusto, ele aceitou sacrificar. Vai honrar Apolo diante de todos.'),
    J('Eu disse que viria ao templo. Não disse a quem ia honrar. Deixa-me falar com os teus deuses, Daciano. Um por um.'),
    DIO('Deixa-o. Estou curioso. Faz anos que não vejo ninguém falar com os deuses e esperar resposta.'),
    '✝ Fala com cada ídolo (E). Jorge está sem armas: os amigos o defendem.',
    { set: { temploAberto: true } },
  ];
}

function fogoDoCeuScene(f) {
  const out = [
    'O último ídolo racha de alto a baixo. Pelas portas abertas, o céu está limpo e sem nuvem.',
    J('Senhor, mostra a quem pertence esta casa.'),
    'O fogo cai do céu sem fazer barulho. O teto de cedro arde de uma vez. Os sacerdotes correm. As estátuas, já vazias, derretem como cera.',
    DIO('(Ele não se levanta. Olha o fogo com os olhos de quem não dorme há muito tempo.) Daciano. Tu me disseste que era um soldado. Isto não é um soldado.'),
  ];
  if (f.cartaDaciano === 'guardada') {
    out.push(
      J('Divino Augusto, antes de me julgares, lê isto. Atanásio me deu na Líbia, com a letra do teu governador.'),
      'Diocleciano lê devagar. Depois estende a carta a Daciano, sem dizer nada.',
      DIO('Mandaste matar um tribuno meu antes que eu o julgasse? Na Líbia, com veneno, como as mulheres de Roma? Saia da minha frente, Daciano. Hoje não te quero ver.'),
      { set: { dacianoDesonrado: true } },
    );
  }
  out.push(
    ALE('(Ela se levanta do lado do trono e tira o véu diante de todos.) Eu também creio no Deus de Jorge. Desde a noite do lenço. Desde antes.'),
    DIO('Alexandra... não. Tu não. Não aqui.'),
    ALE('Aqui, sim. Onde todos veem.'),
    DIO('(Ele fecha os olhos.) O edito é para todos. Eu mesmo o escrevi assim. Levem a imperatriz.'),
    'Alexandra é levada pela mesma porta que Jorge. No caminho do muro, no meio da rua, ela pede para descansar um pouco, encosta a cabeça na parede de uma casa e morre ali, em paz, antes que a espada chegue.',
    { set: { provaTemplo: true, alexandraMorta: true } },
    '✝ Alexandra morreu confessando Cristo.',
    travel('nic_carcere', 4, 7, ['O templo ardeu.', 'A imperatriz morreu no caminho.']),
  );
  return out;
}

export const PAIXAO_SCENES = {
  visaoCarcere: visaoCarcereScene,
  rodaPartida: rodaPartidaScene,
  chumboFrio: chumboFrioScene,
  morteAtanasio: morteAtanasioScene,
  temploEntrada: temploEntradaScene,
  fogoDoCeu: fogoDoCeuScene,
};

// ---------------------------------------------------------------------------
// o cemitério: vinte túmulos, um certo
// ---------------------------------------------------------------------------

export const TUMULO_CERTO = 13;
const TUMULOS = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) TUMULOS.push([5 + c * 5, 4 + r * 4]);

function rumo(a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const ns = dy < 0 ? 'norte' : dy > 0 ? 'sul' : '';
  const lo = dx < 0 ? 'oeste' : dx > 0 ? 'leste' : '';
  return [ns, lo].filter(Boolean).join(' e ');
}

function tumuloTalk(i) {
  return (f, world) => {
    if (f.provaCemiterio) return ['Uma lápide como as outras. A terra está quieta.'];
    if (i === TUMULO_CERTO) return ressurreicaoSteps();
    const dica = rumo(TUMULOS[i], TUMULOS[TUMULO_CERTO]);
    const quem = f.atanasioNoGrupo && !f.atanasioMorto
      ? { who: 'Atanásio', sprite: 'anastacio:220:-8', t: `Os mortos daqui não querem acordar. Ouço um mais ao ${dica} que pede para sair.` }
      : f.anjo
        ? { who: narrador(world), sprite: 'espirito:200:10', t: `Não é este, Jorge. Mais ao ${dica}.` }
        : `A terra não responde. Jorge sente que deve procurar mais ao ${dica}.`;
    const out = ['Jorge põe a mão sobre a lápide e reza.', quem];
    // metade das covas erradas guarda um imundo que não quer ser incomodado
    if (i % 2 === 1) {
      out.push({ do: (w) => {
        const k = `${w.mapId}:${i}`;
        w.flags.covasAbertas = w.flags.covasAbertas || {};
        if (w.flags.covasAbertas[k]) return;
        w.flags.covasAbertas[k] = true;
        w.spawnEnemy('imundo', TUMULOS[i][0], TUMULOS[i][1] + 1);
        w.fx.text(w.player.x, w.player.y - 70, 'Um imundo sai da cova!', '#e88060');
      } });
    }
    return out;
  };
}

// ---------------------------------------------------------------------------
// o templo: cinco ídolos, cinco respostas
// ---------------------------------------------------------------------------

const IDOLOS = [
  { nome: 'Apolo', tx: 10, ty: 3, voz: 'Não sou deus. Sou um dos que caíram com o Dragão. Não me olhes assim, soldado, eu também já fui luz.' },
  { nome: 'Júpiter', tx: 5, ty: 5, voz: 'Os homens me deram um raio de pedra e eu deixei. Era mais fácil que dizer a verdade.' },
  { nome: 'Marte', tx: 15, ty: 5, voz: 'Eu gosto das legiões porque elas me dão sangue. Mas deus? Não. O teu Deus nunca precisou de sangue de ninguém.' },
  { nome: 'Vênus', tx: 5, ty: 9, voz: 'Asmodeu é meu irmão, e o teu anjo o amarrou. Eu saio desta pedra antes que ele me ache.' },
  { nome: 'o Gênio do Imperador', tx: 15, ty: 9, voz: 'Eu? Eu sou só o medo dele, com uma coroa de louro. Pergunta ao velho no trono se ele dorme.' },
];

function idoloTalk(i) {
  const ido = IDOLOS[i];
  return (f) => {
    if (f.idolos?.[i]) return [`O pedestal de ${ido.nome} está vazio. A estátua caiu de cara no chão e se partiu.`];
    if (!f.temploAberto) return [`A estátua de ${ido.nome}, coberta de ouro e de fumaça de incenso.`];
    return [
      J(`Tu, que chamam ${ido.nome}: queres ser adorado como Deus?`),
      'A estátua treme. Uma voz rouca sai de dentro da pedra.',
      { who: `A voz em ${ido.nome}`, sprite: 'espirito:0:-40', ghost: true, t: ido.voz },
      { do: (w) => {
        w.flags.idolos = { ...(w.flags.idolos || {}), [i]: true };
        w.spawnEnemy('possesso', ido.tx, ido.ty + 1);
        w.fx.burst((ido.tx + 0.5) * TILE_PX, (ido.ty + 0.5) * TILE_PX, '#8a2a20', 20, 200);
        w.fx.addShake(5);
        sfx('roar');
      } },
      `A estátua de ${ido.nome} cai de cara no chão. O demônio que morava nela sai pela boca, furioso.`,
    ];
  };
}

// ---------------------------------------------------------------------------
// as regras das provas (no lugar de world.rule, como as galerias)
// ---------------------------------------------------------------------------

class ProvaBase {
  constructor(id) { this.id = id; }
  enter() {}
  update() {}
  interact() { return false; }
  instrument() { return false; }
  render() {}
  renderHud() {}
  enemyDt(dt) { return dt; }
  bodies() { return []; }
}

function barra(ctx, rotulo, frac, cor) {
  const w = 320, h = 14, x = (VIEW_W - w) / 2, y = 64;
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 4, 0.78)';
  ctx.fillRect(x - 8, y - 22, w + 16, h + 30);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = cor;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = '#8a7442';
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#e8dcb8';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(rotulo, VIEW_W / 2, y - 7);
  ctx.restore();
}

// a roda de espadas: Jorge só se desvia; quem quebra a roda é o grupo
export const RODA = { cx: 8, cy: 6, raios: 4, alcance: 10.5 * TILE_PX, largura: 22 };

class ProvaRoda extends ProvaBase {
  enter(world) {
    this.t = 0;
    this.prog = world.flags.provaRoda ? 1 : 0;
    this.ang = 0;
    this.lascas = [];
    this.lascaT = 3;
    this.fim = !!world.flags.provaRoda;
    this.dica = 0;
  }
  get centro() { return { x: (RODA.cx + 0.5) * TILE_PX, y: (RODA.cy + 0.5) * TILE_PX }; }
  quemSabota(f) {
    if (f.atanasioNoGrupo && !f.atanasioMorto) return { nome: 'Atanásio', dur: 30 };
    if (f.demetrioVolta) return { nome: 'Demétrio', dur: 34 };
    return { nome: 'Sabra', dur: 38 };
  }
  update(dt, world) {
    if (this.fim) return;
    const p = world.player;
    const f = world.flags;
    const s = this.quemSabota(f);
    this.t += dt;
    this.prog = Math.min(1, this.prog + dt / s.dur);
    const vel = 0.8 + 0.8 * this.prog;
    this.ang += vel * dt;
    const c = this.centro;
    // os raios: dano em quem estiver sobre uma lâmina
    const dx = p.x - c.x, dy = p.y - 20 - c.y;
    const d = Math.hypot(dx, dy);
    if (d > 30 && d < RODA.alcance) {
      const a = Math.atan2(dy, dx);
      for (let k = 0; k < RODA.raios; k++) {
        const ak = this.ang + (k * Math.PI * 2) / RODA.raios;
        let diff = Math.atan2(Math.sin(a - ak), Math.cos(a - ak));
        if (Math.abs(diff) < Math.PI / 2 && Math.abs(Math.sin(diff)) * d < RODA.largura) {
          p.takeDamage(14, c.x, c.y, world);
          break;
        }
      }
    }
    // lascas que voam do eixo de tempos em tempos
    this.lascaT -= dt;
    if (this.lascaT <= 0) {
      this.lascaT = 3.6 - 1.4 * this.prog;
      for (let k = 0; k < 6; k++) {
        const a = this.ang * 1.7 + (k * Math.PI) / 3;
        this.lascas.push({ x: c.x, y: c.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, t: 2.6 });
      }
    }
    for (const l of this.lascas) {
      l.x += l.vx * dt; l.y += l.vy * dt; l.t -= dt;
      if (Math.hypot(p.x - l.x, p.y - 20 - l.y) < 18) { p.takeDamage(10, l.x, l.y, world); l.t = 0; }
    }
    this.lascas = this.lascas.filter((l) => l.t > 0);
    this.dica -= dt;
    if (this.dica <= 0) {
      this.dica = 7;
      const falas = [`${s.nome} solta um pino do eixo.`, `${s.nome} corta uma corda do contrapeso.`, `${s.nome} enfia uma cunha na engrenagem.`];
      world.fx.text(c.x, c.y - 110, falas[Math.floor(this.t / 7) % 3], '#c8b8f0');
    }
    if (this.prog >= 1) {
      this.fim = true;
      this.lascas = [];
      world.fx.addShake(10);
      world.fx.burst(c.x, c.y, '#e8e8f0', 40, 320);
      sfx('roar');
      world.pendingDialogue = { scene: 'rodaPartida', name: 'A roda de espadas', sprite: null };
    }
  }
  render(ctx, cam) {
    const c = this.centro;
    const x = c.x - cam.x, y = c.y - cam.y;
    ctx.save();
    if (!this.fim) {
      for (let k = 0; k < RODA.raios; k++) {
        const ak = this.ang + (k * Math.PI * 2) / RODA.raios;
        ctx.strokeStyle = 'rgba(200, 200, 215, 0.85)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ak) * 24, y + Math.sin(ak) * 24);
        ctx.lineTo(x + Math.cos(ak) * RODA.alcance, y + Math.sin(ak) * RODA.alcance);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#5a4a3a';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d8e0';
    for (const l of this.lascas) {
      ctx.beginPath();
      ctx.arc(l.x - cam.x, l.y - cam.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  renderHud(ctx, world) {
    if (this.fim) return;
    barra(ctx, `${this.quemSabota(world.flags).nome} sabota o eixo da roda. Jorge só pode desviar.`, this.prog, '#b8a0f0');
  }
}

// o caldeirão: o chumbo queima; o Jejum de Antão sustenta
export const CHUMBO = { dur: 30, calor: 9 };

class ProvaChumbo extends ProvaBase {
  enter(world) {
    this.t = world.flags.provaChumbo ? CHUMBO.dur : 0;
    this.fim = !!world.flags.provaChumbo;
    this.bolhas = [];
    this.bolhaT = 1.5;
    this.aviso = 0;
  }
  update(dt, world) {
    if (this.fim) return;
    const p = world.player;
    this.t += dt;
    // a visão do cárcere sustenta a fé dentro do caldeirão
    p.faith = Math.min(p.faithMax, p.faith + 7 * dt);
    const protegido = p.shieldT > 0;
    if (!protegido) {
      const calor = CHUMBO.calor * (world.flags.milagres?.jejum ? 1 : 0.5) * dt;
      p.hp -= calor;
      if (p.hp <= 0) { p.hp = 0; p.state = 'dead'; }
      this.aviso -= dt;
      if (this.aviso <= 0) {
        this.aviso = 4;
        world.fx.text(p.x, p.y - 70, 'O chumbo queima! O Jejum de Antão (4) sustenta a carne.', '#f0a060');
      }
    }
    // bolhas que estouram: sai de perto
    this.bolhaT -= dt;
    if (this.bolhaT <= 0) {
      this.bolhaT = 1.6 - 0.7 * (this.t / CHUMBO.dur);
      const ang = Math.random() * Math.PI * 2;
      const r = 40 + Math.random() * 120;
      this.bolhas.push({ x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r, t: 1.2 });
    }
    for (const b of this.bolhas) {
      b.t -= dt;
      if (b.t <= 0 && !b.estourou) {
        b.estourou = true;
        world.fx.burst(b.x, b.y, '#f0a040', 10, 140);
        if (Math.hypot(p.x - b.x, p.y - b.y) < 44) p.takeDamage(12, b.x, b.y, world);
      }
    }
    this.bolhas = this.bolhas.filter((b) => !b.estourou);
    if (this.t >= CHUMBO.dur && p.alive) {
      this.fim = true;
      this.bolhas = [];
      world.pendingDialogue = { scene: 'chumboFrio', name: 'O caldeirão', sprite: null };
    }
  }
  render(ctx, cam, world, elapsed) {
    ctx.save();
    for (const b of this.bolhas) {
      const a = 1 - b.t / 1.2;
      ctx.fillStyle = `rgba(240, 150, 50, ${0.2 + 0.5 * a})`;
      ctx.beginPath();
      ctx.arc(b.x - cam.x, b.y - cam.y, 14 + 30 * a, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!this.fim && world.player.shieldT > 0) {
      ctx.strokeStyle = 'rgba(184, 216, 240, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(world.player.x - cam.x, world.player.y - 24 - cam.y, 34 + 3 * Math.sin(elapsed * 6), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  renderHud(ctx) {
    if (this.fim) return;
    barra(ctx, 'O chumbo derretido. Aguenta até o fogo se apagar.', this.t / CHUMBO.dur, '#f0a040');
  }
}

// o cemitério: Rafael brilha perto da cova certa
class ProvaCemiterio extends ProvaBase {
  render(ctx, cam, world, elapsed) {
    const f = world.flags;
    if (f.provaCemiterio || !f.anjo) return;
    const [tx, ty] = TUMULOS[TUMULO_CERTO];
    const x = (tx + 0.5) * TILE_PX, y = (ty + 0.5) * TILE_PX;
    const p = world.player;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d > 5 * TILE_PX) return;
    const a = (1 - d / (5 * TILE_PX)) * (0.35 + 0.15 * Math.sin(elapsed * 3));
    const g = ctx.createRadialGradient(x - cam.x, y - cam.y, 4, x - cam.x, y - cam.y, 60);
    g.addColorStop(0, `rgba(216, 232, 255, ${a})`);
    g.addColorStop(1, 'rgba(216, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - cam.x - 60, y - cam.y - 60, 120, 120);
  }
  renderHud(ctx, world) {
    if (world.flags.provaCemiterio) return;
    barra(ctx, 'Vinte covas. Uma só guarda quem deve se levantar.', 0, '#d8e8ff');
  }
}

// o templo: com os cinco ídolos caídos e os demônios vencidos, o fogo do céu
class ProvaTemplo extends ProvaBase {
  update(dt, world) {
    const f = world.flags;
    if (f.provaTemplo || !f.temploAberto || this.fogo) return;
    const caidos = Object.keys(f.idolos || {}).length;
    if (caidos >= IDOLOS.length && !world.enemies.some((e) => e.alive && !e.isDummy)) {
      this.fogo = true;
      world.fx.whiteFlash = Math.max(world.fx.whiteFlash, 0.5);
      world.fx.addShake(10);
      world.pendingDialogue = { scene: 'fogoDoCeu', name: 'O templo de Apolo', sprite: null };
    }
  }
  enter() { this.fogo = false; }
  renderHud(ctx, world) {
    const f = world.flags;
    if (f.provaTemplo || !f.temploAberto) return;
    const caidos = Object.keys(f.idolos || {}).length;
    barra(ctx, `Ídolos que responderam: ${caidos} de ${IDOLOS.length}`, caidos / IDOLOS.length, '#e8c860');
  }
}

const PROVAS = { roda: ProvaRoda, chumbo: ProvaChumbo, cemiterio: ProvaCemiterio, templo: ProvaTemplo };
export function makeProva(def) {
  const C = PROVAS[def.paixao];
  return C ? new C(def.paixao) : null;
}

// ---------------------------------------------------------------------------
// os mapas
// ---------------------------------------------------------------------------

const travado = (msg) => ({ locked: () => true, lockedMsg: msg });

export const PAIXAO_MAPS = {
  nic_cidade: {
    name: 'Nicomédia, no ano do quarto edito',
    w: 40, h: 26,
    base: T.PLASTER, outside: T.IWALL, mood: 'dark',
    peaceText: 'Nicomédia espera',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.IWALL);
      m.fillRect(1, 2, m.w - 2, m.h - 3, T.PLASTER);
      m.fillRect(0, 12, 2, 3, T.PLASTER);
      // o muro velho ao norte, onde termina a história
      for (let x = 24; x <= 38; x++) m.set(x, 2, T.CWALL);
      m.fillRect(27, 3, 9, 4, T.STONE);
      // a avenida e a coluna do edito
      for (let x = 2; x < 38; x++) for (let y = 12; y <= 14; y++) m.set(x, y, T.STONE);
      m.fillRect(19, 9, 2, 2, T.WATER);
      m.fillRect(4, 3, 4, 3, T.ROOF);
      m.fillRect(12, 3, 4, 3, T.ROOF);
      m.fillRect(30, 17, 4, 3, T.ROOF);
    },
    stamps: [
      ['houseRed', 12, 3], ['houseCream', 4, 3], ['houseThatch', 30, 17],
      ['column', 9, 10], ['column', 15, 10], ['column', 25, 10], ['column', 33, 10],
      ['column', 9, 15], ['column', 15, 15], ['column', 25, 15], ['column', 33, 15],
      ['lantern', 22, 8], ['barrel', 6, 18],
    ],
    altars: [[3, 17]],
    npcs: [
      { id: 'edito_coluna', tx: 21, ty: 11, name: 'O quarto edito', kind: 'object', object: 'column',
        when: (f) => !f.caminhoMuro, talk: editoColunaTalk },
      { id: 'alexandra', tx: 6, ty: 11, name: 'A dama de véu', sprite: SP.alexandra,
        when: (f) => !f.paixaoPreso, talk: alexandraCidadeTalk },
      { id: 'demetrio_volta', tx: 6, ty: 15, name: 'Demétrio, tribuno', sprite: 'jorge:28:-6',
        when: (f) => !!f.demetrioRedimido && !f.paixaoPreso && !f.demetrioVolta, talk: demetrioCidadeTalk },
      { id: 'fausto_paixao', tx: 23, ty: 11, name: 'Fausto, o pregoeiro', sprite: SP.fausto,
        when: (f) => !f.paixaoPreso,
        lines: () => ['"Eu li o primeiro edito nesta praça. Agora o quarto. Juro por todos os deuses que não leio um quinto. Nem que me paguem em ouro."'] },
      { id: 'carrasco', tx: 31, ty: 4, name: 'O carrasco', sprite: SP.carrasco,
        when: (f) => !!f.caminhoMuro && !f.paixaoFeita, talk: carrascoTalk },
      ...POVO,
    ],
    portals: [
      { x: 0, y: 12, w: 1, h: 3, to: 'nicomedia', tx: 17, ty: 8,
        ...travado('Jorge veio por vontade própria. Não volta atrás.') },
    ],
  },

  nic_carcere: {
    name: 'O cárcere de Nicomédia',
    w: 14, h: 11, interior: true,
    base: T.STONE, outside: T.CWALL, mood: 'dark', dark: 'torch',
    peaceText: 'A cela',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.CWALL);
      m.fillRect(1, 2, m.w - 2, m.h - 3, T.STONE);
      // as grades da cela de Jorge
      for (let y = 2; y <= 5; y++) m.set(7, y, T.CWALL);
      m.set(3, 3, T.BONES);
    },
    stamps: [['bucket', 2, 8], ['stool', 11, 3]],
    altars: [[2, 4]],
    npcs: [
      { id: 'carcereiro', tx: 10, ty: 7, name: 'Quirino, o carcereiro', sprite: SP.carcereiro, talk: carcereiroTalk },
      { id: 'alexandra_carcere', tx: 9, ty: 4, name: 'Alexandra', sprite: SP.alexandra,
        when: (f) => !!f.provaRoda && !f.provaTemplo, talk: alexandraCarcereTalk },
    ],
    portals: [
      { x: 6, y: 10, w: 2, h: 1, to: 'nic_cidade', tx: 20, ty: 16, door: true,
        ...travado('A porta tem três ferrolhos e um guarda do lado de fora.') },
    ],
  },

  nic_roda: {
    name: 'A arena da roda',
    w: 17, h: 13,
    base: T.SAND, outside: T.CWALL, mood: 'boss', paixao: 'roda',
    peaceText: 'A roda de espadas',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.CWALL);
      m.fillRect(1, 1, m.w - 2, m.h - 2, T.SAND);
      m.set(RODA.cx, RODA.cy, T.CWALL); // o eixo
      // cantos fechados: não há canto longe das lâminas
      for (const [x, y] of [[1, 1], [2, 1], [1, 2], [15, 1], [14, 1], [15, 2], [1, 11], [2, 11], [1, 10], [15, 11], [14, 11], [15, 10]]) m.set(x, y, T.CWALL);
    },
    npcs: [],
    portals: [],
  },

  nic_chumbo: {
    name: 'O caldeirão de chumbo',
    w: 15, h: 13,
    base: T.FEASTFLOOR, outside: T.HELLWALL, mood: 'boss', paixao: 'chumbo', dark: 'hell',
    peaceText: 'O chumbo esfriou',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.HELLWALL);
      m.fillRect(2, 2, m.w - 4, m.h - 4, T.FEASTFLOOR);
      for (const [x, y] of [[2, 2], [12, 2], [2, 10], [12, 10]]) m.set(x, y, T.HELLWALL);
    },
    npcs: [],
    portals: [],
  },

  nic_cemiterio: {
    name: 'O cemitério do oeste',
    w: 31, h: 22,
    base: T.GRASS, outside: T.TREE, mood: 'dark', paixao: 'cemiterio',
    peaceText: 'Os mortos dormem',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.TREE);
      m.fillRect(2, 2, m.w - 4, m.h - 3, T.GRASS);
      m.fillRect(14, 18, 3, 3, T.PATH);
      for (const [x, y] of [[3, 3], [27, 3], [3, 17], [27, 17], [11, 9], [20, 13]]) m.set(x, y, T.DEADTREE);
    },
    npcs: TUMULOS.map(([tx, ty], i) => ({
      id: `tumulo_${i}`, tx, ty, name: i === TUMULO_CERTO ? 'Uma lápide sem nome' : 'Uma lápide',
      kind: 'object', object: 'grave', talk: tumuloTalk(i),
    })),
    portals: [],
  },

  nic_templo: {
    name: 'O templo de Apolo',
    w: 21, h: 16, interior: true,
    base: T.PLASTER, outside: T.IWALL, mood: 'dark', paixao: 'templo',
    peaceText: 'Cinza e silêncio',
    generate(m) {
      m.fillRect(0, 0, m.w, m.h, T.IWALL);
      m.fillRect(1, 2, m.w - 2, m.h - 3, T.PLASTER);
      m.fillRect(8, 2, 5, 2, T.ROSEFLOOR); // o estrado do trono
      for (let y = 5; y < 15; y++) m.set(10, y, T.ROSEFLOOR);
    },
    stamps: [['column', 2, 4], ['column', 18, 4], ['column', 2, 10], ['column', 18, 10], ['lantern', 8, 12], ['lantern', 12, 12]],
    npcs: IDOLOS.map((ido, i) => ({
      id: `idolo_${i}`, tx: ido.tx, ty: ido.ty, name: `Ídolo de ${ido.nome}`,
      kind: 'object', object: 'column', talk: idoloTalk(i),
    })),
    portals: [],
  },
};

// ---------------------------------------------------------------------------
// ganchos chamados por main.js
// ---------------------------------------------------------------------------

export function paixaoEnter(world, id) {
  const f = world.flags;
  if (id === 'nic_carcere' && f.paixaoPreso && !f.visaoCarcere) {
    world.pendingDialogue = { scene: 'visaoCarcere', name: 'O cárcere', sprite: null };
  }
  if (id === 'nic_templo' && !f.temploAberto) {
    world.pendingDialogue = { scene: 'temploEntrada', name: 'Daciano', sprite: SP.daciano };
  }
}

// a Serpente caiu: em vez do epílogo, Jorge vai a Nicomédia (o Ato IV)
export function viagemPaixao(world) {
  world.pendingTravel = {
    to: 'nic_cidade', tx: 3, ty: 13,
    card: ['As Portas se fecharam.', 'Jorge podia ir para onde quisesse.', 'Ele foi a Nicomédia.'],
  };
}

// o epílogo, montado com o que o jogador fez
export function paginasEpilogo(f) {
  const pags = [
    { title: 'AS PORTAS', lines: [
      'Atrás do último suspiro da Serpente, as grandes Portas fecharam-se para sempre.',
      'O poço da praça de Silena voltou a dar água limpa.',
    ] },
    { title: 'NICOMÉDIA', lines: [
      'Jorge rasgou o edito na praça e não sacrificou. A roda partiu-se, o chumbo esfriou,',
      'um morto levantou-se e o templo ardeu. Junto ao muro velho, no dia 23 de abril,',
      f.oracaoFinal === 'perdao' ? 'ele rezou pelos que o matavam, e a espada desceu.'
        : f.oracaoFinal === 'amigos' ? 'ele rezou pelos amigos que ficavam, e a espada desceu.'
          : 'ele pediu que fosse ouvido quem o invocasse no perigo, e a espada desceu.',
    ] },
    { title: 'OS QUE O SEGUIRAM', lines: [
      f.atanasioMorto ? 'Atanásio, o mago que preparara o veneno, morreu antes dele, junto ao mesmo muro.' : 'Atanásio voltou ao deserto e passou o resto da vida copiando livros com Serapião.',
      'Alexandra morreu a caminho da execução, encostada numa parede, sem esperar a espada.',
      f.demetrioVolta ? 'Demétrio ficou de pé diante dele até o fim e foi o primeiro a contar o que viu.'
        : f.demetrioCaiu ? 'Demétrio estava na escolta. Ninguém sabe o que ele fez depois.' : 'Demétrio levou a notícia à guarnição de Sebaste.',
    ] },
    { title: 'DACIANO', lines: [
      f.dacianoDesonrado ? 'Despedido da corte pela carta que Atanásio guardara, Daciano voltou para casa.'
        : 'Daciano voltou do muro para casa, satisfeito com o dia.',
      'No caminho, o fogo caiu do céu sobre o carro dele e sobre os guardas.',
      f.cartaDaciano === 'queimada' ? 'Jorge tinha queimado a prova contra ele. Ninguém precisou dela.' : 'Não sobrou nada para enterrar.',
    ] },
    { title: 'LIDA', lines: [
      'Os amigos levaram o corpo para Lida, na Palestina, a terra da mãe dele.',
      'Onde o sangue caiu no caminho, dizem, nasceram rosas.',
    ] },
    { title: 'ANTIOQUIA, 1098', lines: [
      'Quase oito séculos depois, diante dos muros de Antioquia, um exército cansado',
      f.demetrioVolta || f.demetrioRedimido
        ? 'viu descer dos montes cavaleiros de branco. À frente, Jorge, Teodoro e Demétrio.'
        : 'viu descer dos montes cavaleiros de branco. À frente, Jorge e Teodoro.',
    ] },
    { title: 'A LENDA ÁUREA', rose: true,
      lines: ['Onde seu sangue caiu, floresceu uma rosa.'],
      credits: [
        'Jorge e o Dragão: um conto da Legenda Áurea e das hagiografias',
        'arte: Ninja Adventure Pack (CC0) · feito em JavaScript puro',
        'FIM',
      ] },
  ];
  if (f.augureDestino || f.silenaBatizada) {
    pags.splice(1, 0, { title: 'SILENA', lines: [
      'A cidade inteira desceu ao rio, e Sabra entrou na água primeiro.',
      'Onde se sorteava o tributo, plantou-se um jardim.',
    ] });
  }
  return pags;
}
