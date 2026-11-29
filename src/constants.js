// Constantes globais do jogo

export const TILE = 16;          // tamanho do tile em pixels de arte
export const SCALE = 3;          // fator de ampliação na tela
export const TILE_PX = TILE * SCALE;

export const VIEW_W = 960;
export const VIEW_H = 540;

// Tipos de tile
export const T = {
  GRASS: 0,
  PATH: 1,
  WATER: 2,
  TREE: 3,
  ROCK: 4,
  FLOWER: 5,
  SAND: 6,
  MUD: 7,       // lama do pântano
  POISON: 8,    // charco envenenado (sólido)
  DEADTREE: 9,  // árvore morta
  ROOF: 10,     // telhado de casa
  WALL: 11,     // parede de casa
  DOOR: 12,     // porta de casa (decorativa)
  STONE: 13,    // piso das catacumbas
  CWALL: 14,    // parede das catacumbas
  GATE: 15,     // portão trancado
  BONES: 16,    // ossadas no piso
  HELLWALL: 17, // rocha das fossas
  HELLFLOOR: 18,// cinzas das fossas
  LAVA: 19,     // fogo líquido (sólido)
  STAIRS: 20,   // escada descendo
  ENVYFLOOR: 21,// pedra esverdeada da Fossa da Inveja
  FEASTFLOOR: 22,// salão dourado da Fossa da Gula
  TREASURE: 23, // piso com moedas da Fossa da Avareza
  ROSEFLOOR: 24,// piso de pétalas da Fossa da Luxúria
  SLOTHFLOOR: 25,// pedra tomada de musgo da Fossa da Preguiça
  // Fase 1 (interiores e peças de puzzle)
  WOOD: 26,     // assoalho de tábuas dos interiores
  PLASTER: 27,  // piso de lajota clara (palácio, templo)
  IWALL: 28,    // parede caiada de interior
  FURN: 29,     // pegada de móvel (sólido; o móvel é desenhado como cenografia)
  BLOCK: 30,    // bloco de pedra empurrável
  SEAL: 31,     // porta de pedra lacrada por mecanismo
  // Fase 2 (ferramentas do grupo)
  CRACK: 32,    // muro rachado: o Aríete de Demétrio derruba
  HEAVY: 33,    // bloco pesado: só se empurra com Demétrio no grupo
  RUNE: 34,     // selo escrito: o Grimório de Atanásio desfaz
  // Fase 4 (galerias das fossas)
  CHASM: 35,    // abismo sem fundo (sólido): só a ponte o atravessa
  BRIDGE: 36,   // ponte de tábuas: não aguenta bolsa cheia (Avareza)
  PETALS: 37,   // pétalas caídas: Jorge pisa, o Cordeiro recusa (Luxúria)
  SLEEP: 38,    // pedra adormecida: só desliza quando o sino toca (Preguiça)
  LAMB: 39,     // o Cordeiro da galeria, que escorrega até topar em algo
};

// Tiles que bloqueiam movimento
export const SOLID = new Set([
  T.WATER, T.TREE, T.ROCK, T.POISON, T.DEADTREE,
  T.ROOF, T.WALL, T.DOOR, T.CWALL, T.GATE,
  T.HELLWALL, T.LAVA,
  T.IWALL, T.FURN, T.BLOCK, T.SEAL,
  T.CRACK, T.HEAVY, T.RUNE,
  T.CHASM, T.SLEEP, T.LAMB,
]);

export const PLAYER_SPEED = 150; // px de tela por segundo
