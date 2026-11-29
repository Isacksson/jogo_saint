// Ato II (Fase F5): o caminho pelas cidades do Império depois de Silena.
//
// Os editos de Diocleciano funcionam como relógio: cada bênção recebida nas
// fossas aproxima o quarto edito, e as cidades mudam junto (pregoeiros,
// preços, falas). Aqui vivem também Atanásio e os dois copos, a queda de
// Demétrio e o caminho de volta dele, a revelação de Rafael, as escolhas de
// cada cidade e as virtudes de Jorge, derivadas do que ele fez.
//
// Tudo é derivado de flags, como as missões: saves antigos abrem coerentes.

const J = (t) => ({ who: 'Jorge', t });
const DEM = (t) => ({ who: 'Demétrio', sprite: 'jorge:28:-6', t });
const ATA = (t) => ({ who: 'Atanásio', sprite: 'anastacio:220:-8', t });
const RAF = (t) => ({ who: 'Rafael', sprite: 'espirito:200:10', t });
const SIM = (t) => ({ who: 'Prefeito Símaco', sprite: 'teodoro', t });
const CAL = (t) => ({ who: 'Calínica', sprite: 'mira:20:-6', t });
const CAS = (t) => ({ who: 'Cassiano', sprite: 'teodoro', t });

export const HUBS = ['sebaste', 'porto_luzia', 'ermo_antao', 'tesouro', 'jardim_ines', 'nursia'];

// ---------------------------------------------------------------------------
// os editos
// ---------------------------------------------------------------------------

const BENCAOS_II = ['setas', 'luz', 'jejum', 'fogo', 'cordeiro', 'vade'];

// quantas bênçãos do Ato II Jorge já recebeu (o relógio dos editos)
export function bencaosII(f) {
  return BENCAOS_II.filter((id) => f.milagres?.[id]).length;
}

// 1 a 4: o primeiro edito vale desde Sebaste; cada bênção traz o seguinte
export function editoNivel(f) {
  return 1 + Math.min(3, bencaosII(f));
}

export const EDITOS = [
  null,
  'os que se disserem cristãos serão riscados das legiões, seus bens tomados, seus nomes lançados aos registros.',
  'todo bispo, presbítero e diácono será preso, e as Escrituras serão entregues ao fogo.',
  'os clérigos presos que sacrificarem aos deuses serão soltos; os que recusarem, castigados até que cedam.',
  'todos, em todas as cidades, homens, mulheres e crianças, sacrificarão e provarão das libações, sob pena de morte.',
];

const ORDINAL = [null, 'Primeiro', 'Segundo', 'Terceiro', 'Quarto'];

// o que cada pregoeiro diz depois de ler, por cidade
const PREGOEIRO_FECHO = {
  sebaste: [
    null,
    '"Primeiro edito, soldado. Dizem que virão outros. Eu só leio o que me mandam ler."',
    '"Prenderam o capelão da guarnição ontem. Ele me deu bom-dia como sempre. Eu não respondi."',
    '"Soltaram dois padres hoje. Saíram de cabeça baixa, sem olhar para ninguém. Os outros continuam lá dentro."',
  ],
  porto_luzia: [
    null,
    '"Os capitães já riscaram os cristãos das tripulações. Os barcos saem com meia gente."',
    '"Queimaram no cais os livros do presbítero. Papiro molhado de sal custa a pegar fogo. Ficaram horas soprando."',
    '"O bispo de Porto não sacrificou. O diácono dele, sim. Os dois estão na mesma rua, em casas diferentes."',
  ],
  ermo_antao: [
    null,
    '"Mandaram-me ler isto no deserto. Para quem? Para os escorpiões?" Ele olha as celas dos eremitas e baixa a voz.',
    '"Os eremitas não têm livros, dizem. Sabem tudo de cor. Como se queima uma coisa que se sabe de cor?"',
    '"Ofereceram a liberdade ao velho Paulo se ele queimasse um grão. Ele riu. Disse que nunca foi tão livre."',
  ],
  tesouro: [
    null,
    '"O prefeito Símaco ficou com três casas de cristãos só esta semana. Diz que é para guardar."',
    '"O diácono Justo está na lista. O prefeito ainda não mandou buscá-lo. Acho que tem medo do fogo dele."',
    '"Quem sacrifica recebe um certificado com selo. O prefeito cobra pelo selo. Cobra até da apostasia."',
  ],
};

function pregoeiroTalk(hub) {
  return (f) => {
    const n = editoNivel(f);
    if (n >= 4) {
      return [
        'O pregoeiro tem o rolo do quarto edito na mão e não o abre.',
        '"Este eu não leio. Que mandem outro. Minha mãe tinha uma cruz pequena no pescoço, debaixo da túnica. Eu sabia e nunca disse a ninguém."',
        '"Diz lá: todos sacrificarão, sob pena de morte. Todos. A minha mãe também, se fosse viva."',
      ];
    }
    return [
      `"${ORDINAL[n].toUpperCase()} EDITO DO DIVINO IMPERADOR DIOCLECIANO, AUGUSTO: ${EDITOS[n]}"`,
      PREGOEIRO_FECHO[hub][n],
    ];
  };
}

// os preços sobem com o medo: comida e remédio escondidos a cada edito
const PRECO_MULT = { 1: 1, 2: 1.1, 3: 1.2, 4: 1.35 };
export function precoEdito(world) {
  const f = world.flags;
  let m = PRECO_MULT[editoNivel(f)] || 1;
  // a recompensa da denúncia: o selo do prefeito abre preço no Tesouro
  if (f.escriturasDestino === 'denunciadas' && world.mapId === 'tesouro') m *= 0.8;
  return m;
}

// ---------------------------------------------------------------------------
// virtudes de Jorge
// ---------------------------------------------------------------------------
// Cada virtude reúne até três atos. O nível (0 a 3) baixa em 10% o custo de
// Fé do milagre que lhe corresponde.

export const VIRTUDES = [
  { id: 'humildade', nome: 'Humildade', milagre: 'raio',
    atos: [(f) => f.prolDaciano === 'franco', (f) => f.cartaDaciano === 'queimada', (f) => f.marcelinoDestino === 'silena'] },
  { id: 'paciencia', nome: 'Paciência', milagre: 'setas',
    atos: [(f) => f.iraSilencio, (f) => f.ancianoPaciente, (f) => f.defendeuDemetrio === true] },
  { id: 'caridade', nome: 'Caridade', milagre: 'luz',
    atos: [(f) => f.invejaCaridade, (f) => f.escriturasDestino === 'salvas', (f) => f.familiaDemetrio === 'ajudada'] },
  { id: 'temperanca', nome: 'Temperança', milagre: 'jejum',
    atos: [(f) => f.gulaJejum, (f) => f.escriturasDestino && f.escriturasDestino !== 'denunciadas', (f) => f.atanasioNoGrupo] },
  { id: 'generosidade', nome: 'Generosidade', milagre: 'fogo',
    atos: [(f) => f.avarezaGenerosa, (f) => (f.esmolaPobres || 0) > 0, (f) => f.familiaPagou] },
  { id: 'castidade', nome: 'Castidade', milagre: 'cordeiro',
    atos: [(f) => f.luxuriaPura, (f) => f.rafaelRevelado, (f) => f.orfaosAvisados] },
  { id: 'diligencia', nome: 'Diligência', milagre: 'vade',
    atos: [(f) => f.preguicaDiligente, (f) => f.cintoEntregue, (f) => f.paiolAberto] },
];

export function virtudeNivel(f, v) {
  return v.atos.filter((a) => !!a(f)).length;
}

export function virtudes(f) {
  return VIRTUDES.map((v) => ({ ...v, nivel: virtudeNivel(f, v) }));
}

// fração do custo de Fé que o milagre ainda cobra (1 = cheio)
export function custoVirtude(f, milagreId) {
  const v = VIRTUDES.find((x) => x.milagre === milagreId);
  return v ? 1 - 0.1 * virtudeNivel(f, v) : 1;
}

// a última porta de cada galeria grava a virtude contrária ao pecado
export const VIRTUDE_GALERIA = {
  ira: 'iraSilencio', inveja: 'invejaCaridade', gula: 'gulaJejum',
  avareza: 'avarezaGenerosa', luxuria: 'luxuriaPura', preguica: 'preguicaDiligente',
};

// ---------------------------------------------------------------------------
// Demétrio: a queda e o caminho de volta
// ---------------------------------------------------------------------------

// 0 a 3: a família socorrida, o cinto levado a Cassiano, a defesa diante dele
export function demetrioRedencao(f) {
  return [f.familiaDemetrio === 'ajudada', f.cintoEntregue, f.defendeuDemetrio === true]
    .filter(Boolean).length;
}

function quedaDemetrioScene() {
  return [
    'Na praça do Tesouro, os guardas do prefeito cercam uma mulher e dois meninos. Diante deles fumega um altar portátil de bronze.',
    SIM('Tribuno Demétrio! Chegou carta de Nicomédia. O governador Daciano manda lembrar que tens família.'),
    SIM('Calínica, não é? E os meninos. Vieram na carroça do correio, junto com os sacos de trigo.'),
    DEM('Calínica... Ápio, Nilo. Olhem para mim. Ninguém vai encostar em vocês.'),
    SIM('Ninguém, tribuno. Basta um grão de incenso ao gênio do imperador. Um grão, e voltam contigo para casa.'),
    J('Demétrio, olha para mim. Deus guarda os teus filhos melhor do que eu ou tu.'),
    DEM('E se não guardar, Jorge? Tu não tens filhos. Tu não sabes o que é isto.'),
    'Demétrio caminha até o altar. A mão dele treme. O grão cai na brasa e sobe em fumaça branca, devagar, como se não tivesse pressa.',
    SIM('Viste? Não doeu nada. Soltem a mulher. A casa e os bens do tribuno ficam com o Império, como manda o primeiro edito.'),
    CAL('Demétrio... a casa? E agora, onde dormimos?'),
    DEM('Não me sigas, Jorge. Não há lugar para mim ao teu lado. Vai.'),
    { set: { demetrioCaiu: true } },
    'Demétrio deixou o grupo. Ele foi sentar-se sozinho junto ao muro, a oeste da praça.',
  ];
}

function demetrioCaidoTalk(f) {
  if (!f.cintoComJorge && !f.cintoEntregue) {
    return [
      'Demétrio está sentado no chão, de costas para o muro, sem o elmo. O cinto de tribuno está no colo dele.',
      DEM('Ainda sinto o cheiro do incenso nas mãos. Lavei três vezes no chafariz.'),
      J('Pedro negou três vezes, e o Senhor lhe perguntou três vezes se o amava.'),
      DEM('Pedro chorou. Eu nem isso consigo.'),
      DEM('Leva o meu cinto. Um soldado que queimou incenso não o merece. Entrega-o a Cassiano, em Sebaste. Ele vai saber o que fazer com ele.'),
      { set: { cintoComJorge: true } },
      '✦ Jorge leva o cinto militar de Demétrio.',
    ];
  }
  const r = demetrioRedencao(f);
  if (r >= 2) {
    return [
      DEM('Calínica me disse uma coisa ontem: que a vida não acabou no altar do prefeito. Que ainda posso escolher o que faço com o resto.'),
      DEM('Vou a Nicomédia antes de ti. Lá estão os meus irmãos de armas, e lá eu devo a minha resposta. Se o Senhor quiser, me encontras na praça.'),
      { set: { demetrioRedimido: true } },
    ];
  }
  if (f.cintoEntregue) {
    return [
      DEM('Cassiano ficou com o cinto? Então ainda tenho um nome em algum lugar.'),
      f.familiaDemetrio === 'ajudada'
        ? DEM('E os meninos comem. Tu fizeste por mim o que eu não fiz.')
        : DEM('Calínica dorme no pórtico do diácono com os meninos. Eu não consigo nem olhar para ela.'),
    ];
  }
  return [DEM('Levaste o cinto a Sebaste? Não tenhas pressa. Já perdi tudo o que tinha de perder.')];
}

function calinicaTalk(f, world) {
  if (f.familiaDemetrio === 'ajudada') {
    return [
      f.familiaPagou
        ? 'Calínica alugou um quarto em cima da oficina de uma tecelã. Os meninos dormem numa esteira nova.'
        : 'Calínica e os meninos estão escondidos na casa que Marcelino arranjou. Ela fala baixo, mas sorri.',
      CAL('Não sei como te pagar, Jorge. Rezo por ti e pelo pai deles, as duas coisas na mesma prece.'),
    ];
  }
  if (f.familiaDemetrio === 'recusada') {
    return [CAL('Dormimos no pórtico do diácono Justo. Ele divide o pão com a gente. Vai com Deus, soldado.')];
  }
  return [
    'Uma mulher ainda jovem segura dois meninos pelos ombros. Os três estão com a roupa da viagem.',
    CAL('O prefeito tomou a casa e o cofre. O que temos é o que trouxemos no corpo. Ápio está com febre desde a estrada.'),
    {
      ask: 'O que Jorge faz pela família de Demétrio?',
      opts: [
        { l: 'Dar 60 denários para um quarto e remédio', when: (fl, w) => w.player.gold >= 60, then: [
          { do: (w) => { w.player.gold -= 60; w.fx.text(w.player.x, w.player.y - 54, '−60 denários', '#f0d060'); } },
          { set: { familiaDemetrio: 'ajudada', familiaPagou: true } },
          CAL('Isto é um mês inteiro de pão. Não posso aceitar... (ela aceita, chorando) Deus te pague.'),
        ] },
        { l: 'Pedir a Marcelino que os esconda', when: (fl) => fl.marcelinoDestino === 'tesouro', then: [
          { set: { familiaDemetrio: 'ajudada' } },
          'Marcelino conhece uma viúva que tem um quarto vazio atrás do forno. Leva os três antes do anoitecer.',
          CAL('Um soldado cristão escondendo a mulher de um soldado que sacrificou. Que mundo é este, Jorge?'),
        ] },
        { l: '"Agora não tenho como ajudar."', then: [
          CAL('Eu entendo. Ninguém tem nada esta semana.'),
        ] },
      ],
    },
  ];
}

// Cassiano, em Sebaste, recebe o cinto e pergunta o que Jorge acha
function cassianoCinto() {
  return [
    J('Cassiano, trago o cinto de Demétrio. Ele queimou incenso no Tesouro, para salvar a família.'),
    CAS('Demétrio? O velho Demétrio do escudo do tamanho de uma porta?'),
    'Cassiano pesa o cinto na mão, a fivela de bronze gasta de tanto uso.',
    CAS('Na legião, isso se paga com o nome riscado da lista. Mas tu andaste com ele. Diz-me: ele merece perdão?'),
    {
      ask: 'O que Jorge responde?',
      opts: [
        { l: '"Merece. Ele caiu por amor aos filhos, não por medo de mim."', then: [
          { set: { defendeuDemetrio: true } },
          CAS('Então guardo o cinto na capela da guarnição, com o escudo de Marcelino. Quando ele voltar, estará aqui.'),
        ] },
        { l: '"Isso não cabe a mim decidir."', then: [
          { set: { defendeuDemetrio: false } },
          CAS('Cabe a quem, então? Bem. Guardo o cinto. Se ele vier buscá-lo, a gente conversa.'),
        ] },
      ],
    },
    { set: { cintoEntregue: true, cintoComJorge: false } },
  ];
}

// ---------------------------------------------------------------------------
// Atanásio e os dois copos
// ---------------------------------------------------------------------------

function atanasioTalk(f) {
  if (f.atanasioRecusou) {
    return [
      'O mercador de vinho ainda está ali, com os dois copos de barro na tábua.',
      '"Voltaste com sede, soldado? Os dois copos esperam. Vinho de Quios, por conta da casa."',
      ...atanasioCopos(),
    ];
  }
  return [
    'Um mercador de barba tingida acena da sombra de um toldo. Diante dele, uma tábua com dois copos de barro.',
    '"Soldado! Vinho de Quios para quem guarda o Império. Dois copos, por conta da casa. Um para a sede, outro para a estrada."',
    'O vinho de um copo é mais escuro que o do outro.',
    ...atanasioCopos(),
  ];
}

function atanasioCopos() {
  return [
    {
      ask: 'Os dois copos:',
      opts: [
        { l: 'Fazer o sinal da cruz e beber os dois', then: [
          'Jorge traça a cruz sobre os copos e bebe o primeiro, depois o segundo. O vinho é amargo e não faz mais nada.',
          'O mercador fica branco. Derruba o banco ao se levantar.',
          ATA('O primeiro devia te roubar o juízo. O segundo devia parar o teu coração antes do anoitecer. Eu mesmo os preparei.'),
          ATA('Sou Atanásio. Leio selos e misturo venenos para Daciano há vinte anos, e nunca nenhum falhou. Nunca.'),
          J('Não é o teu veneno que falhou, Atanásio. É que existe alguém mais forte que ele.'),
          ATA('Então quero conhecê-lo. Quero o que tu tens, seja lá o que for. E não volto para Nicomédia de mãos vazias: volto contigo.'),
          'Atanásio tira da manga uma carta dobrada, com o selo do governador.',
          ATA('A ordem de Daciano. "Que o tribuno Jorge não volte da Líbia. A paga, em Nicomédia, ao mago Atanásio." Com a letra dele.'),
          {
            ask: 'O que fazer com a carta de Daciano?',
            opts: [
              { l: 'Guardar: será prova diante do imperador', then: [
                { set: { cartaDaciano: 'guardada' } },
                J('Guarda-a bem. Um dia, diante de Diocleciano, ela vai falar por nós.'),
                ATA('Vai falar. Mas os imperadores escutam pouco o que não querem ouvir.'),
              ] },
              { l: 'Queimar: não quero provar nada contra ele', then: [
                { set: { cartaDaciano: 'queimada' } },
                'Jorge aproxima a carta da lamparina do toldo. O selo de cera escorre antes do papiro pegar.',
                J('Daciano não é meu inimigo, Atanásio. Os inimigos estão nas fossas.'),
                ATA('Vinte anos com ele e nunca vi ninguém queimar uma prova. Tu és um homem estranho, tribuno.'),
              ] },
            ],
          },
          { set: { atanasioNoGrupo: true } },
          '✝ Atanásio juntou-se ao grupo. Diante de um altar (P), escolhe quem caminha contigo.',
        ] },
        { l: '"Não bebo com quem não conheço."', then: [
          { set: { atanasioRecusou: true } },
          '"Prudente. Os prudentes vivem muito." Ele cobre os copos com um pano. "Volta quando tiveres sede."',
        ] },
      ],
    },
  ];
}

// ---------------------------------------------------------------------------
// Rafael
// ---------------------------------------------------------------------------

function rafaelScene() {
  return [
    'Na saída da Fossa da Luxúria, o Anjo da Guarda para diante de Jorge. Pela primeira vez, ele não brilha: parece um rapaz de estrada, de sandálias gastas.',
    RAF('Vencemos Asmodeu. Não é a primeira vez que eu o vejo de perto, Jorge. Chegou a hora de te dizer o meu nome.'),
    RAF('Eu sou Rafael, um dos sete que estão diante do Senhor. Há muito tempo andei com um moço de Nínive, Tobias, filho de Tobit.'),
    RAF('Eu me chamava Azarias, então. Ele achou que eu era só um parente pobre que conhecia o caminho da Média.'),
    RAF('No rio Tigre, um peixe saltou para lhe morder o pé. Mandei que o pegasse e guardasse o fel, o coração e o fígado.'),
    RAF('Em Ecbátana vivia Sara, e Asmodeu tinha matado os sete homens que se casaram com ela, um a cada noite de núpcias.'),
    RAF('Tobias queimou o coração e o fígado na brasa, e os dois rezaram antes de dormir. Asmodeu fugiu da fumaça até o Alto Egito, e lá eu o amarrei.'),
    RAF('Depois, com o fel, Tobias abriu os olhos do pai, que estava cego havia anos.'),
    J('Tu esperaste todo esse tempo para me contar?'),
    RAF('Tobias também só soube no fim da viagem. Anjo que diz o nome cedo demais vira lenda, e lenda não carrega ninguém pelo braço.'),
    RAF('Agora sabes. Quando eu te chamar pelo nome, chama-me pelo meu.'),
    { set: { rafaelRevelado: true } },
    '✝ O Anjo da Guarda revelou seu nome: Rafael.',
  ];
}

// uma palavra de Rafael na primeira chegada a cada cidade, depois da revelação
const RAFAEL_COMENTA = {
  sebaste: 'Rafael: "Os soldados daqui rezam de olhos abertos. Aprenderam isso no turno da noite."',
  porto_luzia: 'Rafael: "O mar me lembra o Tigre. Cuidado com o que salta da água."',
  ermo_antao: 'Rafael: "Aqui o silêncio é de verdade. Ouve."',
  tesouro: 'Rafael: "Esta cidade conta tudo, menos o que vale."',
  jardim_ines: 'Rafael: "Asmodeu andou por aqui antes de descer. As rosas ainda têm medo dele."',
  nursia: 'Rafael: "Os monges cantam as horas como Tobit contava as moedas: com cuidado e sem pressa."',
  silena: 'Rafael: "Silena crê agora. Uma cidade que crê ainda precisa de quem lhe varra a praça."',
};

// ---------------------------------------------------------------------------
// escolhas de cada cidade
// ---------------------------------------------------------------------------

// Sebaste: Marcelino, livre, pergunta para onde ir
function marcelinoTalk(orig) {
  return (f, world) => {
    if (!f.sebasteLivre || f.marcelinoDestino) return orig(f);
    return [
      ...orig(f),
      '"Não posso ficar. Amanhã alguém lembra que eu fugi, e quem paga é Cassiano."',
      {
        ask: 'Para onde Jorge manda Marcelino?',
        opts: [
          { l: 'Ao Tesouro, ajudar o diácono Justo com os pobres', then: [
            { set: { marcelinoDestino: 'tesouro' } },
            '"O diácono de Lourenço. Lá o edito aperta mais, e um braço a mais faz falta. Vou."',
          ] },
          { l: 'A Silena, ensinar a igreja nova', then: [
            { set: { marcelinoDestino: 'silena' } },
            '"Uma cidade inteira que desceu ao rio e não sabe rezar o Pai-Nosso inteiro. Ensino o que eu sei, que é pouco."',
          ] },
        ],
      },
    ];
  };
}

function marcelinoTesouroTalk(f) {
  if (f.demetrioCaiu && f.familiaDemetrio !== 'ajudada') {
    return ['"Soube do tribuno. Se a família dele precisar de um teto, fala com a mulher dele. Eu conheço uma viúva com um quarto vazio atrás do forno."'];
  }
  return [
    'Marcelino carrega sacos de trigo para o pórtico do diácono, sem a farda.',
    '"O diácono Justo diz que eu carrego como quem marcha. Estou aprendendo a carregar como quem serve."',
  ];
}

function marcelinoSilenaTalk(f) {
  if (!f.marcelinoPresente) {
    return [
      'Marcelino ensina um grupo de crianças a fazer o sinal da cruz, uma de cada vez, com paciência de sargento.',
      '"Jorge! Olha esta praça. Há um ano davam gente ao dragão aqui. Hoje discutem quem segura a vela na missa."',
      '"Os pescadores me deram isto para quem passasse pela estrada. Leva, que tu passas mais que todos."',
      { potions: 2 },
      { set: { marcelinoPresente: true } },
    ];
  }
  return ['"Ensinei o Pai-Nosso a vinte crianças. Dezenove sabem. A vigésima é filha do pregoeiro e prefere gritar."'];
}

// Porto: Caríton esconde os rolos do bispo
const seloCopistas = { slot: 'medalha', rarity: 2, name: 'Selo dos Copistas', value: 90 };

function caritonTalk(f) {
  if (f.escriturasDestino === 'denunciadas') {
    return ['A mesa do cambista está vazia. Um vizinho cospe no chão quando Jorge passa.'];
  }
  if (f.escriturasDestino === 'queimadas') {
    return ['A mesa de Caríton está virada. Dizem que os guardas acharam o baú de cedro e queimaram tudo no cais. Dele, ninguém fala.'];
  }
  if (f.escriturasDestino === 'salvas') {
    return ['"Os rolos estão no deserto?" Caríton fecha os olhos. "Então o bispo pode morrer em paz, quando chegar a hora. Eu também."'];
  }
  if (f.escriturasDestino === 'levando') {
    return ['"Leva-os depressa. Os copistas do Ermo vivem nas celas ao sul do poço. Procura o irmão Serapião."'];
  }
  if (f.escriturasDestino === 'ficam') {
    return [
      '"Continuo com eles. Durmo em cima do baú, como um cão."',
      ...caritonEscolha(),
    ];
  }
  return [
    'Caríton, o cambista, conta moedas com mãos rápidas. Debaixo da mesa há um baú de cedro com cadeado novo.',
    '"Soldado. Não me olhes assim. Sim, é o que estás pensando."',
    '"O bispo de Porto me pediu para guardar os rolos do Evangelho e as cartas de Paulo. Quem procuraria Escrituras debaixo da mesa de um cambista?"',
    '"O segundo edito dá oitenta denários por Escrituras entregues. Tu és soldado do Império. Vais ganhar oitenta denários hoje?"',
    { set: { caritonConheceu: true } },
    ...caritonEscolha(),
  ];
}

function caritonEscolha() {
  return [
    {
      ask: 'O que Jorge faz com os rolos de Caríton?',
      opts: [
        { l: 'Levar os rolos aos copistas do Ermo de Antão', then: [
          { set: { escriturasDestino: 'levando' } },
          '"No deserto? Ninguém vai queimar areia. Leva-os ao irmão Serapião. Ele copia de noite, à luz de lamparina."',
          '✦ Jorge leva os rolos de Porto, enrolados num manto velho.',
        ] },
        { l: 'Denunciar Caríton aos guardas', then: [
          { set: { escriturasDestino: 'denunciadas' } },
          { gold: 80 },
          'Os guardas levam o baú e o cambista. O decurião entrega a Jorge oitenta denários e uma tabuinha com o selo do prefeito Símaco.',
          '"Com isto, os mercadores do Tesouro te fazem preço de amigo." Ele ri. "Amigo do prefeito, quero dizer."',
        ] },
        { l: '"Guarda-os tu. Ninguém vai saber por mim."', then: [
          { set: { escriturasDestino: 'ficam' } },
          '"Não vai saber por ti. Mas vai saber." Caríton olha o pregoeiro do outro lado da rua.',
        ] },
      ],
    },
  ];
}

function serapiaoTalk(f) {
  if (f.escriturasDestino === 'levando') {
    return [
      J('Irmão Serapião? Caríton, o cambista de Porto, manda isto. Os rolos do bispo.'),
      'O velho copista desenrola o primeiro rolo com as duas mãos, devagar, como quem tira um menino do berço.',
      '"O Evangelho segundo Lucas, inteiro. As cartas aos Coríntios. Meu Deus, a carta aos Romanos."',
      '"Vamos fazer três cópias de cada um e esconder em três lugares. O fogo do imperador não chega a três lugares ao mesmo tempo."',
      { set: { escriturasDestino: 'salvas' } },
      { item: seloCopistas },
      '"Leva o selo da nossa cela. Quem o mostrar a um cristão do deserto vai achar pão e água."',
    ];
  }
  if (f.escriturasDestino === 'salvas') {
    return ['"Já vamos na segunda cópia de Lucas. Os eremitas brigam por quem lê em voz alta no fim da tarde."'];
  }
  return [
    'Um monge velho, de dedos manchados de tinta, raspa um pergaminho com uma pedra-pomes.',
    '"Copiamos o que salvam das cidades. Desde o segundo edito, quase nada chega. Os livros queimam mais depressa do que a gente escreve."',
  ];
}

// Ermo: o Ancião de manto verde e os três atos estranhos
const folhaVerde = { slot: 'armadura', rarity: 2, name: 'Manto Verde do Ancião', value: 45 };

export const ANCIAO_POS = [[20, 12], [26, 16], [18, 21], [24, 9]];
// depois de cada ato o ancião muda de lugar no deserto
const MUDA_ANCIAO = { do: (w) => w.npcs.find((n) => n.id === 'anciao')?.place(w.flags) };

function anciaoAto(texto, protesto) {
  return [
    texto,
    {
      ask: 'O que Jorge faz?',
      opts: [
        { l: protesto, then: [
          { do: (w) => { w.flags.ancianoQuestoes = (w.flags.ancianoQuestoes || 0) + 1; } },
          '"Eu não te disse que não terias paciência comigo?" O ancião continua o que fazia.',
        ] },
        { l: 'Calar e esperar.', then: [
          'Jorge fica calado. O ancião não olha para ele, mas parece contente.',
        ] },
      ],
    },
  ];
}

function anciaoTalk(f) {
  const a = f.ancianoAto || 0;
  if (a === 0) {
    return [
      'Um velho de manto verde está sentado na areia, onde ontem não havia ninguém. Onde ele pisa, o chão fica úmido.',
      '"Queres andar comigo, soldado? Podes. Mas não me perguntes nada até que eu mesmo te explique."',
      ...anciaoAto(
        'Ele se levanta, vai até o poço dos eremitas e derrama na areia o cântaro de água que o irmão Hilário acabara de encher.',
        '"Essa água era dos eremitas! Por que a jogaste fora?"',
      ),
      { set: { ancianoAto: 1 } },
      MUDA_ANCIAO,
    ];
  }
  if (a === 1) {
    return [
      '"Ainda queres andar comigo?" Jorge assente.',
      ...anciaoAto(
        'Um menino passa correndo com uma tabuinha encerada debaixo do braço. O ancião o espanta com o cajado até que ele foge chorando para o lado do mar.',
        '"É uma criança! Que mal ela te fez?"',
      ),
      { set: { ancianoAto: 2 } },
      MUDA_ANCIAO,
    ];
  }
  if (a === 2) {
    return [
      '"Uma última vez, soldado."',
      ...anciaoAto(
        'Junto às celas em ruína, um muro velho está para cair. O ancião passa a tarde erguendo-o de novo, pedra sobre pedra, e não pede pão a ninguém.',
        '"Os eremitas nem te deram de comer, e tu levantas o muro deles de graça?"',
      ),
      { set: { ancianoAto: 3 } },
      MUDA_ANCIAO,
    ];
  }
  const q = f.ancianoQuestoes || 0;
  return [
    '"Agora eu explico, e depois nos separamos."',
    '"O cântaro: esta noite um delator pôs cicuta no poço. Ao amanhecer, Hilário teria dado de beber a todos os irmãos."',
    '"O menino: é filho do delator. Levava na tabuinha os nomes dos eremitas para o pretório de Porto. Correu para casa sem nome nenhum, e o pai vai pensar que um demônio lhe tomou as tabuinhas."',
    '"O muro: debaixo dele, um pescador de Porto enterrou moedas para os dois filhos, Teófilo e Ana. Hoje eles pedem esmola no cais. Se o muro caísse, os soldados achariam primeiro."',
    q === 0
      ? '"Andaste comigo três vezes sem perguntar nada. Isso é mais raro que água no deserto."'
      : `"Perguntaste ${q === 1 ? 'uma vez' : q === 2 ? 'duas vezes' : 'três vezes'}. Não é pecado perguntar. Mas quem espera vê mais longe."`,
    ...(q === 0 ? [{ item: folhaVerde }, '"Leva o meu manto. Ele não tem pressa, como eu."'] : []),
    { set: { ancianoPartiu: true, ancianoPaciente: q === 0 } },
    'Quando Jorge olha de novo, o lugar está vazio. A areia fica verde por um instante e depois volta a ser areia.',
  ];
}

const contaDeAna = { slot: 'medalha', rarity: 1, name: 'Conta de Vidro de Ana', value: 45 };

function orfaosTalk(f) {
  if (f.orfaosAvisados) {
    return ['Teófilo e Ana compraram uma rede. Ele puxa, ela conta os peixes. "Doze!" "Onze, que esse é siri."'];
  }
  if (f.ancianoPartiu) {
    return [
      J('Teófilo, Ana. O vosso pai deixou uma coisa para vós no Ermo de Antão, debaixo do muro novo das celas.'),
      'Os dois se olham. O menino não acredita. A menina já está de pé.',
      '"O pai sempre dizia que tinha guardado o mar para nós", diz Ana. "A gente achava que era maneira de falar."',
      { set: { orfaosAvisados: true } },
      { item: contaDeAna },
      'Ana põe na mão de Jorge uma conta de vidro azul. "Para te lembrares da gente."',
    ];
  }
  return [
    'Dois irmãos pequenos estão sentados na beira do cais, com uma tigela de madeira entre eles.',
    '"O pai saiu para pescar e o mar não devolveu. A mãe a gente nem lembra." Ana fala, Teófilo só olha.',
  ];
}

// ---------------------------------------------------------------------------
// gente das cidades: falas que mudam com os editos
// ---------------------------------------------------------------------------

function porEdito(...faixas) {
  // faixas: [falas do edito 1, 2, 3, 4]; repete a última se faltar
  return (f) => faixas[Math.min(faixas.length, editoNivel(f)) - 1];
}

export const PESSOAS = {
  sebaste: [
    { id: 'valeria', tx: 7, ty: 13, name: 'Valéria, viúva de legionário', sprite: 'mira:40:-10',
      lines: porEdito(
        ['"Meu marido serviu vinte anos na Décima Segunda. Com o primeiro edito, cortaram a pensão porque ele foi enterrado com uma cruz."', '"Os mortos também são riscados das legiões, soldado. Tu sabias?"'],
        ['"Levaram o capelão. Ele enterrou o meu marido de graça. Hoje eu levo pão para ele na grade, de manhã cedo."'],
        ['"Ofereceram-me a pensão de volta. Era só queimar um grão em nome do meu marido. Eu disse que ele não ia gostar."'],
        ['"Amanhã é o meu dia de ir ao altar da praça. Já disse ao meu filho que, se eu não voltar, a cruz do pai fica com ele."'],
      ) },
    { id: 'ticio', tx: 16, ty: 13, name: 'Tício, escrivão dos registros', sprite: 'anastacio:120:6',
      lines: porEdito(
        ['Um escrivão magro copia nomes num rolo comprido.', '"Cada cristão vai para o registro. Nome, pai, cidade, bens. Eu escrevo bonito, pelo menos."'],
        ['"O registro já tem três rolos. Agora pedem também os nomes dos clérigos. O capelão foi o primeiro. Eu mesmo escrevi."'],
        ['"Agora anoto quem sacrificou, para soltar. A lista dos que saem é muito menor que a dos que entram."'],
        ['Tício queima os próprios rolos num braseiro, um a um, e não olha para ninguém.', '"Se o edito é para todos, para que serve a lista? Que procurem de porta em porta."'],
      ) },
  ],
  porto_luzia: [
    { id: 'cariton', tx: 14, ty: 11, name: 'Caríton, o cambista', sprite: 'anastacio:40:4',
      when: (f) => bencaosII(f) >= 1, talk: caritonTalk },
    { id: 'orfaos', tx: 27, ty: 17, name: 'Teófilo e Ana, órfãos', sprite: 'sabra:200:12', talk: orfaosTalk },
    { id: 'nereu', tx: 33, ty: 12, name: 'Nereu, o barqueiro', sprite: 'teodoro:180:-8',
      lines: porEdito(
        ['"Os capitães riscaram os cristãos das tripulações. Eu fiquei com o meu barco pequeno e com o mar inteiro."'],
        ['"De noite eu levo às ilhas quem foge do segundo edito. Um presbítero ontem. Vomitou a viagem toda e rezou a viagem toda."'],
        ['"Puseram guarda no cais. Agora eu levo só de dois em dois, e cobro de quem pode, para levar de graça quem não pode."'],
        ['"Afundaram dois barcos como o meu na semana passada. O meu está escondido atrás do farol, de quilha para cima."'],
      ) },
  ],
  ermo_antao: [
    { id: 'anciao', tx: 20, ty: 12, name: 'O Ancião de manto verde', sprite: 'teodoro:110:4',
      when: (f) => bencaosII(f) >= 1 && !f.ancianoPartiu,
      at: (f) => ANCIAO_POS[Math.min(3, f.ancianoAto || 0)], talk: anciaoTalk },
    { id: 'serapiao', tx: 5, ty: 21, name: 'Irmão Serapião, o copista', sprite: 'anastacio:60:-14', talk: serapiaoTalk },
  ],
  tesouro: [
    { id: 'calinica', tx: 6, ty: 11, name: 'Calínica', sprite: 'mira:20:-6',
      when: (f) => !!f.demetrioCaiu, talk: calinicaTalk },
    { id: 'demetrio_caido', tx: 8, ty: 15, name: 'Demétrio, sem o cinto', sprite: 'jorge:28:-20',
      when: (f) => !!f.demetrioCaiu && !f.demetrioRedimido, talk: demetrioCaidoTalk },
    { id: 'marcelino_tesouro', tx: 8, ty: 9, name: 'Marcelino', sprite: 'anastacio',
      when: (f) => f.marcelinoDestino === 'tesouro', talk: marcelinoTesouroTalk },
    { id: 'eunice', tx: 24, ty: 12, name: 'Eunice, a tecelã', sprite: 'mira:300:6',
      lines: porEdito(
        ['"O prefeito fica com as casas dos cristãos e manda os meus tecidos para as cortinas novas. Pagar, não paga."'],
        ['"Escondi no tear o evangeliário da minha mãe, entre os fios da urdidura. Quem vai desmanchar um tapete para procurar um livro?"'],
        ['"O certificado de sacrifício custa doze denários. Eu ganho isso em dez dias de tear. O prefeito cobra até da apostasia."'],
        ['"Teci hoje um manto de púrpura para o prefeito. Ele vai usar no dia do sacrifício geral. Eu não vou estar lá para ver."'],
      ) },
  ],
  jardim_ines: [
    { id: 'livia', tx: 5, ty: 14, name: 'Lívia, a menina das flores', sprite: 'sabra:60:14',
      lines: porEdito(
        ['"Eu faço coroas de rosa para as festas. Agora o pregoeiro diz que as festas são dos deuses. As rosas não sabem disso."'],
        ['"O padre daqui foi preso. Eu levo flores para a grade dele. Os guardas deixam, porque acham que é namoro."'],
        ['"Dizem que Inês, a de Roma, tinha treze anos. Eu tenho doze. Se um dia for a minha vez, quero estar penteada."'],
        ['"A minha mãe disse que amanhã a gente vai ao templo, todos. Eu fiz uma coroa de rosas brancas. Não é para Júpiter."'],
      ) },
    { id: 'bassiano', tx: 26, ty: 13, name: 'Bassiano, o guarda do portão', sprite: 'jorge:120:-4',
      lines: porEdito(
        ['"Mandaram revistar as carroças de quem entra. Achei um crucifixo num cesto de uvas. Pus de volta e não vi nada."'],
        ['"Agora querem que eu queime os livros que achar. Achei um ontem. Era de contas. Queimei com muito gosto."'],
        ['"O decurião me perguntou se eu sou cristão. Eu disse que sou guarda de portão. Ele não riu."'],
        ['"Amanhã eu fico no portão enquanto a vila sacrifica. Vou deixar aberto o lado do pomar. Quem quiser fugir, foge."'],
      ) },
  ],
  nursia: [
    { id: 'ambrosio', tx: 30, ty: 12, name: 'Irmão Ambrósio, o porteiro', sprite: 'anastacio:200:-12',
      lines: porEdito(
        ['"A regra manda receber todo hóspede como se fosse o próprio Cristo. Até os soldados do edito. Principalmente eles."'],
        ['"Os soldados vieram buscar os livros do coro. O abade deu-lhes de comer primeiro. Comeram tanto que dormiram."'],
        ['"Um dos monges saiu de noite e foi sacrificar na vila. Voltou de manhã e pediu para varrer o claustro. O abade deixou."'],
        ['"Não fecho a porta. Se vierem pelo quarto edito, vão nos achar cantando as horas. A gente não sabe fazer outra coisa."'],
      ) },
    { id: 'claudia', tx: 17, ty: 13, name: 'Cláudia, a peregrina', sprite: 'mira:240:-4',
      lines: porEdito(
        ['"Venho de Cesareia a pé, para ver o túmulo de um santo que ninguém sabe o nome. Os monges dizem que isso não importa."'],
        ['"Na estrada eu vi carroças cheias de livros indo para o fogo. Contei vinte e duas. Rezei uma Ave-Maria para cada uma."'],
        ['"Minha irmã sacrificou para soltar o marido. Ele saiu e não olha mais para ela. Eu vim pedir aos monges que rezem pelos dois."'],
        ['"Não volto para Cesareia. Lá já está escrito o meu nome. Aqui, pelo menos, quem me enterrar vai saber cantar."'],
      ) },
  ],
  silena: [
    { id: 'marcelino_silena', tx: 36, ty: 16, name: 'Marcelino', sprite: 'anastacio',
      when: (f) => f.marcelinoDestino === 'silena', talk: marcelinoSilenaTalk },
  ],
};

// o mercador de vinho (Atanásio disfarçado) espera na cidade onde apareceu
export const ATANASIO_POS = {
  sebaste: [20, 15], porto_luzia: [6, 15], ermo_antao: [22, 15],
  tesouro: [17, 12], jardim_ines: [18, 24], nursia: [22, 15],
};

// ---------------------------------------------------------------------------
// aplicação aos mapas (chamada por maps.js depois de montar MAP_DEFS)
// ---------------------------------------------------------------------------

export function aplicarAtoII(MAP_DEFS) {
  for (const hub of Object.keys(PREGOEIRO_FECHO)) {
    const p = MAP_DEFS[hub].npcs.find((n) => n.name === 'Pregoeiro Imperial');
    if (p) { p.id = `pregoeiro_${hub}`; p.talk = pregoeiroTalk(hub); }
  }
  const seb = MAP_DEFS.sebaste.npcs;
  const marc = seb.find((n) => n.name === 'Marcelino, o preso');
  if (marc) {
    const orig = marc.lines;
    marc.id = 'marcelino';
    marc.when = (f) => !f.marcelinoDestino;
    marc.talk = marcelinoTalk(orig);
  }
  const cas = seb.find((n) => n.name === 'Cassiano, soldado');
  if (cas) {
    const orig = cas.lines;
    cas.id = 'cassiano';
    cas.talk = (f) => {
      if (f.cintoComJorge && !f.cintoEntregue) return cassianoCinto();
      if (f.cintoEntregue) {
        return [CAS(f.defendeuDemetrio
          ? 'O cinto de Demétrio está na capela, com o escudo de Marcelino. Acendo uma lamparina para os dois toda noite.'
          : 'O cinto de Demétrio está guardado. Ninguém aqui fala dele, e ninguém risca o nome dele também.')];
      }
      return orig(f);
    };
  }
  const sim = MAP_DEFS.tesouro.npcs.find((n) => n.name === 'Prefeito Símaco');
  if (sim) {
    const orig = sim.lines;
    sim.id = 'simaco';
    sim.lines = (f) => (f.demetrioCaiu && !f.milagres?.fogo
      ? ['"O teu amigo tribuno foi sensato. Um grão, e a família está viva. Tu ainda podes ser sensato também, soldado."']
      : orig(f));
  }
  for (const hub of HUBS) {
    const [tx, ty] = ATANASIO_POS[hub];
    MAP_DEFS[hub].npcs.push({
      id: `atanasio_${hub}`, tx, ty, name: 'Mercador de vinho', sprite: 'anastacio:220:-8',
      when: (f) => f.atanasioLocal === hub && !f.atanasioNoGrupo, talk: atanasioTalk,
    });
  }
  for (const [hub, list] of Object.entries(PESSOAS)) MAP_DEFS[hub].npcs.push(...list);
}

// ---------------------------------------------------------------------------
// ganchos chamados por main.js
// ---------------------------------------------------------------------------

export const ATOII_SCENES = { quedaDemetrio: quedaDemetrioScene, rafael: rafaelScene };

// anuncia o edito novo, se o relógio andou desde a última vez
function anunciaEdito(world) {
  const f = world.flags;
  const n = editoNivel(f);
  if ((f.editoVisto || 1) >= n) return;
  f.editoVisto = n;
  // o quarto edito alcança também quem guardou os rolos sem decidir
  if (n >= 4 && f.escriturasDestino === 'ficam') f.escriturasDestino = 'queimadas';
  const p = world.player;
  world.fx.text(p.x, p.y - 138, `☩ ${ORDINAL[n]} edito de Diocleciano chegou às cidades`, '#e88060');
}

export function atoIIEnter(world, id) {
  const f = world.flags;
  anunciaEdito(world);
  // o mercador de vinho surge na primeira cidade depois da segunda bênção
  if (HUBS.includes(id) && !f.atanasioLocal && !f.atanasioNoGrupo && bencaosII(f) >= 2) {
    f.atanasioLocal = id;
  }
  // no Tesouro, o prefeito espera Demétrio com a carta de Daciano
  if (id === 'tesouro' && f.demetrioNoGrupo && !f.demetrioCaiu && f.milagres?.setas) {
    world.pendingDialogue = { scene: 'quedaDemetrio', name: 'Prefeito Símaco', sprite: 'teodoro' };
    return;
  }
  if (f.anjo && f.milagres?.cordeiro && !f.rafaelRevelado) {
    world.pendingDialogue = { scene: 'rafael', name: 'Rafael', sprite: 'espirito:200:10' };
    return;
  }
  if (f.rafaelRevelado && RAFAEL_COMENTA[id] && !f.rafaelViu?.[id]) {
    f.rafaelViu = { ...(f.rafaelViu || {}), [id]: true };
    const p = world.player;
    world.fx.text(p.x, p.y - 100, RAFAEL_COMENTA[id], '#b8d8f8');
  }
}

// depois de cada bênção: o edito seguinte; depois do Cordeiro, o nome do anjo
export function atoIIOnBlessing(world, miracle) {
  anunciaEdito(world);
  if (miracle === 'cordeiro' && world.flags.anjo && !world.flags.rafaelRevelado) {
    world.pendingDialogue = { scene: 'rafael', name: 'Rafael', sprite: 'espirito:200:10' };
  }
}
