// O grupo de Jorge: menu do altar, conversas de estrada e as entradas de
// Sabra e Demétrio (Fase F2 do plano de expansão).
//
// Sabra entra em Silena, depois do batismo, quando Jorge a chama. Demétrio,
// velho companheiro de Jorge na guarda de Nicomédia, comanda a coorte que
// trouxe o edito a Forte Sebaste; entra pela própria vontade e pede ajuda
// para reabrir o paiol desabado. O paiol (sebaste_paiol) é a sala que ensina
// as duas ferramentas: o Cinto de Sabra conduz a mula Teimosa até a placa
// pesada, o Aríete de Demétrio derruba o muro rachado e empurra o bloco
// de granito.

import { T } from './constants.js';
import { COMPANIONS, TACTICS, roster, formation, setFormation, tacticOf } from './party.js';

const J = (t) => ({ who: 'Jorge', t });
const SAB = (t) => ({ who: 'Sabra', sprite: COMPANIONS.sabra.sprite, t });
const DEM = (t) => ({ who: 'Demétrio', sprite: COMPANIONS.demetrio.sprite, t });
const ATA = (t) => ({ who: 'Atanásio', sprite: COMPANIONS.atanasio.sprite, t });
const SPEAK = { sabra: SAB, demetrio: DEM, atanasio: ATA };

// ---------- Sabra entra no grupo (acrescentado à fala dela após o batismo) ----------
export function sabraJoinSteps(f) {
  if (f.sabraNoGrupo) return [];
  return [{
    ask: 'Jorge olha para a estrada do leste.',
    opts: [
      { l: 'Vem comigo, Sabra.', then: [
        J('A estrada do leste é longa. Uma funda certeira vale por três lanças. Vem comigo.'),
        'Eu? Meu pai vai dizer que uma princesa não anda atrás de soldado.',
        '(Ela já está amarrando a sandália.) Meu pai diz muita coisa. Na urna, foi o meu nome que saiu. Na estrada, quem escolhe sou eu.',
        'Levo a funda e o cinto da minha mãe. Ela laçava cabritos na serra antes de ser rainha. Ensinou-me tudo.',
        { set: { sabraNoGrupo: true } },
        { do: (w) => w.fx.text(w.player.x, w.player.y - 70, 'Sabra entra no grupo! (T: o Cinto)', '#f0a8b8') },
      ] },
      { l: 'Fica e cuida de Silena.', then: [
        J('Silena precisa de quem a conheça. Fica.'),
        'Se mudares de ideia, sabes onde moro. Uma princesa pode esperar. Já esperei três luas pela morte.',
      ] },
    ],
  }];
}

// ---------- Demétrio, em Forte Sebaste ----------
export function demetrioTalk(f) {
  if (f.demetrioNoGrupo) return ['(Demétrio já marcha contigo.)'];
  const intro = f.demetrioConheceu ? [] : [
    'Jorge da Capadócia! Por Marte... (Ele se corrige, envergonhado.) Por Deus. Ainda me escapa, depois de tantos anos de quartel.',
    J('Demétrio. A última vez que te vi, dividíamos o mesmo pão na guarda de Nicomédia.'),
    'E agora eu trago o edito que tu rasgarias. Daciano me deu a coorte e a ordem: Sebaste primeiro, depois as cidades da costa.',
    { set: { demetrioConheceu: true } },
  ];
  return [
    ...intro,
    f.sebasteLivre
      ? 'Marcelino está solto e eu não vi nada. Juro que não vi. Meus homens também não viram.'
      : 'Prenderam Marcelino, e eu assinei a guarda. Vinte anos de farda, Jorge, e nunca uma assinatura me pesou tanto.',
    {
      ask: 'O que dizes a Demétrio?',
      opts: [
        { l: 'Larga a coorte e vem comigo.', then: [
          J('Deixa a coorte com o teu segundo. Vem comigo. Precisamos de um escudo que não se dobra.'),
          'Minha mulher e meus dois meninos moram a duas ruas do palácio de Daciano. Sabes o que isso quer dizer.',
          '(Ele bate o punho no peito, o velho gesto da guarda.) Quer dizer que não posso voltar atrás com as mãos sujas. Vou contigo, enquanto puder.',
          'Mas antes, o paiol. A caserna do meio desabou por dentro na noite do edito. Lá ficaram o escudo de Marcelino e as rações da guarnição.',
          'Há um bloco de granito que nem quatro homens movem e um muro que racha mas não cai. E a mula Teimosa, que ninguém consegue tirar de lá.',
          { set: { demetrioNoGrupo: true } },
          { do: (w) => w.fx.text(w.player.x, w.player.y - 70, 'Demétrio entra no grupo! (T: o Aríete)', '#e8d8a0') },
        ] },
        { l: 'Por que obedeces a Daciano?', then: [
          J('Tu crês no mesmo Deus que eu. Por que carregas o edito de Daciano?'),
          'Porque quem carrega o edito ainda pode carregá-lo devagar. Se eu largar, mandam outro, e o outro corre.',
          '(Ele desvia os olhos.) É o que digo a mim mesmo todas as manhãs.',
        ] },
        { l: 'Até logo, velho amigo.', then: [] },
      ],
    },
  ];
}

// ---------- conversas de estrada, no altar ----------
function sabraBanter(f) {
  if (f.serpenteDerrotada) return [SAB('As Portas fecharam. E tu ainda olhas para Nicomédia. (Ela segura tua mão.) Não vou pedir que fiques.')];
  if (f.demetrioNoGrupo && !f.sabraDemetrio) {
    return [
      SAB('Teu amigo romano ronca como um boi e reza como um menino. Gosto dele.'),
      DEM('Ouvi isso, princesa.'),
      SAB('Era para ouvir.'),
      { set: { sabraDemetrio: true } },
    ];
  }
  if (f.milagres?.setas) return [SAB('A Corda de Sebastião... meu cinto ao lado dela parece brinquedo. Mas brinquedo também prende cabrito.')];
  if (f.sebasteLivre) return [SAB('Marcelino me pareceu tão sereno atrás das grades. Eu tremi a vida inteira por causa de uma urna.')];
  return [
    SAB('Nunca tinha passado do lago. Do outro lado do pântano o mundo é tão grande, Jorge.'),
    SAB('Se eu ficar para trás, chama. Se eu cair, um gole de poção me põe de pé, ou uma prece num altar.'),
  ];
}

function demetrioBanter(f) {
  if (f.serpenteDerrotada) return [DEM('Se voltares a Nicomédia, eu volto contigo. Meus meninos estão lá. Rezo para não ter de escolher entre eles e tu.')];
  if (f.sabraNoGrupo && !f.demetrioSabra) {
    return [
      DEM('A princesa acerta uma pedra no olho de um possesso a trinta passos. Eu, com trinta passos, mal acerto o chão.'),
      SAB('Por isso carregas um escudo do tamanho de uma porta.'),
      { set: { demetrioSabra: true } },
    ];
  }
  if (f.paiolAberto) return [DEM('O escudo de Marcelino está contigo agora. Ele vai gostar de saber que não ficou debaixo de entulho.')];
  return [
    DEM('Na guarda de Nicomédia tu eras o único que lia antes de dormir. Os salmos, lembro. Eu achava que era poesia de mulher.'),
    DEM('Agora sei de cor o vinte e três. Não contes a ninguém.'),
  ];
}

function atanasioBanter() {
  return [ATA('Leio selos como outros leem cartas. Antes eu os escrevia para Daciano. Agora os desfaço para ti.')];
}

const BANTER = { sabra: sabraBanter, demetrio: demetrioBanter, atanasio: atanasioBanter };

// o menu do grupo diante de um altar (tecla P)
export function partyMenu(world) {
  const f = world.flags;
  const r = roster(f);
  if (!r.length) {
    return [
      'Jorge reza sozinho. Ninguém marcha ao lado dele, por ora.',
    ];
  }
  const back = { do: (w, d) => { d.queue.unshift(...partyMenu(w).slice(1)); } };
  const form = formation(f);
  const names = form.map((id) => COMPANIONS[id].name).join(' e ');
  return [
    `Diante do altar, o grupo se reúne: ${names}.`,
    {
      ask: 'O que Jorge decide?',
      opts: [
        ...form.map((id) => ({
          l: `Tática de ${COMPANIONS[id].name} (${TACTICS[tacticOf(f, id)]})`,
          then: [{
            ask: `Como ${COMPANIONS[id].name} deve lutar?`,
            opts: Object.entries(TACTICS).map(([k, label]) => ({
              l: label,
              then: [
                { do: (w) => { w.flags.taticas = { ...(w.flags.taticas || {}), [id]: k }; } },
                SPEAK[id](tacticLine(id, k)),
                back,
              ],
            })),
          }],
        })),
        {
          l: 'Mudar a formação',
          when: () => r.length > 2,
          then: [{
            ask: 'Quem fica de fora desta vez?',
            opts: r.map((out) => ({
              l: `Deixar ${COMPANIONS[out].name} à espera`,
              then: [
                { do: (w) => setFormation(w.flags, r.filter((id) => id !== out)) },
                `${COMPANIONS[out].name} acena e fica para trás, a uma légua do grupo.`,
                back,
              ],
            })),
          }],
        },
        ...form.map((id) => ({
          l: `Conversar com ${COMPANIONS[id].name}`,
          then: [...BANTER[id](f), back],
        })),
        { l: 'Seguir viagem', then: [{ end: true }] },
      ],
    },
  ];
}

function tacticLine(id, k) {
  const lines = {
    sabra: {
      atacar: 'Pedra no olho de quem se mexer. Deixa comigo.',
      proteger: 'Fico às tuas costas. Quem chegar perto de ti, leva.',
      poupar: 'Guardo as pedras. Só atiro quando valer a pena.',
    },
    demetrio: {
      atacar: 'Escudo à frente, machado atrás. Como nos velhos tempos.',
      proteger: 'Não saio do teu lado. Que venham por mim primeiro.',
      poupar: 'Vou devagar. Um velho também cansa.',
    },
    atanasio: {
      atacar: 'Os frascos são para quebrar. Que quebrem nas cabeças deles.',
      proteger: 'Fico perto de ti, com os unguentos à mão.',
      poupar: 'Curo quem sangrar. O resto é com vocês.',
    },
  };
  return lines[id][k];
}

// ---------- o paiol de Forte Sebaste ----------
// Sala de 15×12. A oeste, o bloco de granito (T.HEAVY) sobre o trilho da
// placa A e a mula Teimosa; um muro rachado (x=9) separa a câmara leste, onde
// fica a placa B. O selo (fileira y=4, x=10..13) guarda o escudo de Marcelino.
// A placa A pede o granito (só Demétrio o move); a placa B pede peso de
// animal (só o Cinto de Sabra conduz Teimosa). As duas abaixadas abrem o selo.
export const PAIOL = {
  name: 'O paiol de Sebaste',
  w: 15, h: 12,
  floor: T.STONE,
  exit: { to: 'sebaste', tx: 15, ty: 10 },
  furniture: [
    ['barrel', 1, 2], ['crate', 2, 2], ['barrel', 1, 9], ['rack', 6, 2, 2, 1],
    ['crate', 13, 9], ['barrel', 12, 9],
  ],
  extra(m) {
    // o muro do meio, com o trecho rachado por onde se passa
    for (let y = 2; y <= 10; y++) m.set(9, y, T.IWALL);
    m.set(9, 6, T.CRACK);
    m.set(9, 7, T.CRACK);
    // a alcova do escudo, atrás do selo
    for (let x = 10; x <= 13; x++) m.set(x, 4, T.SEAL);
    // entulho do desabamento
    m.set(5, 9, T.ROCK);
    m.set(3, 5, T.ROCK);
  },
  beasts: [
    { id: 'teimosa', tx: 6, ty: 7, name: 'Teimosa', tint: 'sepia(0.9) saturate(0.6) brightness(0.55)' },
  ],
  puzzle: {
    floor: T.STONE,
    heavyBlocks: [[4, 6]],
    plates: [
      { tx: 4, ty: 3, id: 'a', heavy: true },
      { tx: 12, ty: 7, id: 'b', heavy: true },
    ],
    reset: [2, 9],
    doors: [{
      key: 'selo', tiles: [[10, 4], [11, 4], [12, 4], [13, 4]],
      open: (st) => st.plates.a && st.plates.b,
      msg: 'O granito e a mula pesam juntos. O selo do paiol range e se abre.',
    }],
    onSolve: {
      selo: (w) => { w.flags.paiolAberto = true; },
    },
  },
  treasures: [
    { tx: 11, ty: 2, item: { kind: 'equip', slot: 'escudo', rarity: 2, name: 'Escudo de Marcelino', value: 6 } },
    { tx: 12, ty: 3, item: { kind: 'gold', amount: 120 } },
  ],
  npcs: [
    {
      id: 'paiolPlaca', tx: 3, ty: 10, name: 'Inscrição no batente', kind: 'object', object: 'shelf',
      talk: () => [
        '"Duas pedras seguram a porta do paiol: o granito do monte e o peso vivo da carga. Quem quiser o escudo, que traga as duas."',
        J('O granito, só com Demétrio. A mula... Sabra saberia laçá-la.'),
      ],
    },
  ],
};
