# Progresso da expansão

Plano: "São Jorge: plano de expansão" (fases F0 a F10). A "fase 1" já entregue
juntou F0 e F1 (Silena). Aqui seguem F2 a F10, uma por vez, cada uma com o
teste de fumaça ampliado, commit e push.

- Branch: `claude/expansao-fases` (criada de `claude/fase-1-silena`, 3c2ba68)
- Última fase concluída: **F4, as galerias das fossas** (hash: `git log --oneline --grep "^F4"`)
- Teste: `CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs` → 356 ok, 0 falha, 0 erro
- Próxima fase: **F5, Ato II** (Atanásio, a queda de Demétrio, Rafael, os editos)
- Histórico: F2 em 1546d72 (198 ok), F3 em 0e96d0e (243 ok), F4 em e8d0905 (356 ok)

## O que cada fase acrescentou

### F2, o grupo
- `src/party.js`: Companheiros com IA (seguem em formação, atacam, curam, golpe
  especial com a própria fúria), táticas (atacar, proteger, poupar), queda e
  levantamento (Q perto do caído gasta a poção; orar no altar levanta todos),
  criaturas laçáveis (Beast), ferramentas de campo na tecla T, HUD dos companheiros.
- `src/grupo.js`: menu do grupo no altar (tecla P), conversas de estrada,
  entrada de Sabra (Silena, depois do batismo) e de Demétrio (Forte Sebaste),
  o paiol de Sebaste (`sebaste_paiol`).
- Tiles novos: `T.CRACK` (muro rachado, Aríete), `T.HEAVY` (granito, só com
  Demétrio), `T.RUNE` (selo escrito, Grimório de Atanásio; usado a partir da F4/F5).
- `puzzles.js`: placas pesam com companheiros e criaturas; `heavy` aceita só
  bloco ou criatura; `heavyBlocks`.
- Missão nova no diário: "O paiol de Sebaste".
- Estado do grupo vive nas flags (`sabraNoGrupo`, `demetrioNoGrupo`,
  `atanasioNoGrupo`, `demetrioCaiu`, `atanasioMorto`, `formacao`, `taticas`),
  então saves antigos continuam válidos. A vida dos companheiros não é salva.

### F3, o prólogo
- `src/prologo.js`: a aldeia da infância (`prologo_infancia`, `prologo_casa`):
  Gerôncio, Policrônia, Teódulo (Salmo 23,1), Eufêmia, Cálias, Zósimo, a ovelha
  Nívea, a chegada dos soldados e a fuga para Lida. Nicomédia
  (`nicomedia_prologo`, `nicomedia_palacio`, `nicomedia_quartel`): treino com
  Demétrio (bonecos de palha), Fausto lê o primeiro edito, Daciano manda Jorge
  a Silena (escolha franco/evasivo em `prolDaciano`, para o Ato IV), a dama de
  véu (Alexandra) dá o Lenço de Púrpura, o sonho com Miguel.
- `src/icone.js`: quadros dourados no estilo de ícone (miguel, cinto, roda,
  rosas, muro) atrás do diálogo (`backdrop`).
- Viagem de capítulo com letreiro (`world.pendingTravel`), Jorge menino desenhado
  menor (`def.childhood`), bonecos de treino (`def.dummies`, inimigo `Boneco`),
  texto de paz por mapa (`def.peaceText`).
- Jornada nova começa no Prólogo; Esc na tela de título pula para a clareira.
  Todo save (feito em altar) marca `prologoFeito`.
- Diário: missão "Filho de Gerôncio".

### F4, as galerias das fossas
- `src/galerias.js`: seis galerias (`galeria_ira` ... `galeria_preguica`), cada
  uma com seis salas de 11×9 entre a entrada e a arena do chefe. Uma regra por
  pecado: Ira (barulho acorda a guarnição e recomeça a sala; pedras afundam na
  lava), Inveja (um duplo espelhado e um feixe com espelhos que giram), Gula
  (névoa com chão de fumaça; o jejum mostra o chão firme; comer cura e chama
  glutões; o Espelho revela a fumaça), Avareza (ponte que não aguenta 50
  denários, sacos de 25 nas lajes e nos pratos, cofres de esmola), Luxúria
  (vozes que trocam os passos; o Cordeiro escorrega e recusa pétalas),
  Preguiça (torpor: os possessos só andam quando Jorge anda; pedras adormecidas
  só cedem enquanto o sino ecoa, com toques contados por sala).
- Cada sala tem inscrição própria e cruz de recomeçar. Alcovas acima de algumas
  salas abrem com o instrumento da própria fossa (volta depois do chefe), com
  o Aríete de Demétrio ou com o Grimório de Atanásio. Tesouros novos nelas.
- Os pobres de Lourenço, à saída da Galeria da Avareza: devolvem as moedas
  dos cofres ou ficam com elas (`esmolaPobres`); 50 ou mais dão o Óbolo da Viúva.
- Ligação: os poços dos hubs e as escadas das fossas descem às galerias; a
  galeria sai na antecâmara da fossa, e a fossa volta à última sala. Vencido o
  chefe (`sealsBroken`), as portas da galeria ficam abertas.
- `puzzles.js` reescrito com peças genéricas (bloco, granito, pedra adormecida,
  Cordeiro), alavancas ligadas, cruz por sala, afundar peças e ganchos da regra
  (`world.rule`). Tiles novos: CHASM, BRIDGE, PETALS, SLEEP, LAMB.
- `main.js`: `world.rule` (update, interact, render, HUD, torpor dos inimigos,
  inimigos `dormant`), `world.spawnEnemy`. `player.js`: `invertT` e o Espelho
  pela regra. `party.js`: companheiros ignoram inimigos adormecidos.

## Adaptações em relação ao plano
- Jorge é o único controlado (decisão do usuário). "Sabra e Demétrio jogáveis"
  virou: lutam por IA e cada um empresta uma ferramenta pela tecla T.
- Os companheiros não são alvo direto dos inimigos (eles miram Jorge); levam
  dano de contato quando encostam num maligno. Simples e estável.
- F3: o plano não dá anos; o jogo evita datas exatas no letreiro ("muitos anos
  depois") para não inventar cronologia. Jorge menino é o mesmo sprite, menor.
- F4: o plano pede "uma regra por dungeon"; cada galeria é um mapa linear de
  seis salas em vez de puzzles espalhados pela fossa, para não mexer nas arenas
  dos chefes da v0.2. Só os instrumentos já obtidos entram no caminho principal;
  o da própria fossa abre só alcovas opcionais.
- Formação de no máximo dois. Com só dois no grupo até a F5, o menu de troca
  aparece quando Atanásio entrar.

## Notas para quem continuar
- Fases F3 a F10 estão no plano (Claude Docs 0316f5f3-a163-48f0-9c3d-687f3f76a4d6).
- Atanásio já existe em `COMPANIONS`; falta a entrada dele (F5, as duas taças).
- `demetrioCaiu` tira Demétrio do grupo (queda em Tesouro, F5); `atanasioMorto` (F6).
- Ao criar sala com placas pesadas, lembre que `Beast` empaca sozinha sobre placa pesada.
