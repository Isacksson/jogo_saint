# Progresso da expansão

Plano: "São Jorge: plano de expansão" (fases F0 a F10). A "fase 1" já entregue
juntou F0 e F1 (Silena). Aqui seguem F2 a F10, uma por vez, cada uma com o
teste de fumaça ampliado, commit e push.

- Branch: `claude/expansao-fases` (criada de `claude/fase-1-silena`, 3c2ba68)
- Última fase concluída: **F5, Ato II** (hash: `git log --oneline --grep "^F5"`)
- Teste: `CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs` → 453 ok, 0 falha, 0 erro
- Próxima fase: **F6, a Paixão em Nicomédia** (as mortes de Alexandra e de Atanásio, a coda de Antioquia)
- Histórico: F2 em 1546d72 (198 ok), F3 em 0e96d0e (243 ok), F4 em e8d0905 (356 ok), F5 em 47b7a1e (453 ok)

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

### F5, o Ato II
- `src/atoii.js`: o módulo do ato. Os editos de Diocleciano são o relógio:
  `editoNivel` = 1 + bênçãos do Ato II (até 4). Pregoeiros de Sebaste, Porto,
  Ermo e Tesouro leem o edito do momento e comentam a cidade; no quarto, se
  recusam a ler. Preços das lojas sobem 10%, 20% e 35% (`precoEdito`). A
  chegada a uma cidade anuncia o edito novo.
- Ordem não linear (`roads.js`): as Setas abrem Porto, Ermo e Tesouro juntos;
  Luz, Jejum e Fogo juntos abrem o Jardim e Núrsia.
- Atanásio: depois da segunda bênção, um mercador de vinho aparece na primeira
  cidade visitada com dois copos envenenados. Beber os dois com o sinal da cruz
  o converte; a carta de Daciano é guardada ou queimada (`cartaDaciano`).
- A queda de Demétrio: no Tesouro, Símaco prende Calínica e os meninos (Ápio e
  Nilo) e Demétrio queima incenso. A volta tem três passos contados em
  `demetrioRedencao`: socorrer a família (60 denários, ou Marcelino), levar o
  cinto de tribuno a Cassiano e defendê-lo diante dele. Com dois ou mais,
  `demetrioRedimido`: ele vai a Nicomédia antes de Jorge (para a F6).
- Rafael: depois do Cordeiro, o Anjo da Guarda conta Tobias e Asmodeu
  (paráfrase de Tobias 6 a 12) e diz o nome; comenta cada cidade uma vez.
- Escolhas por cidade: Marcelino vai ao Tesouro ou a Silena; Caríton esconde
  os rolos do bispo de Porto (levar ao copista Serapião no Ermo, denunciar por
  80 denários e preço de amigo no Tesouro, ou deixar com ele, e o quarto edito
  os queima); o Ancião de manto verde faz três atos estranhos no Ermo (calar
  as três vezes dá o Manto Verde) e o terceiro leva aos órfãos de Porto.
- Virtudes de Jorge (sete, de 0 a 3), derivadas do que ele fez; cada grau
  baixa 10% a Fé do milagre correspondente. A última porta de cada galeria
  grava a virtude contrária ao pecado (`VIRTUDE_GALERIA`).
- Gente nova com falas por edito: Valéria e Tício (Sebaste), Nereu (Porto),
  Eunice (Tesouro), Lívia e Bassiano (Jardim), Ambrósio e Cláudia (Núrsia).
- Diário: cinco missões novas e a página das virtudes; a lista rola.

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
- F5: a filha de Demétrio virou dois filhos (Ápio e Nilo), porque o grupo já
  dizia "meus meninos" e Ágata é nome da vinhateira do Jardim. O Ancião não é
  nomeado; os três atos seguem a estrutura da história do sábio que anda com
  um discípulo impaciente. As virtudes valem só como desconto de Fé por ora.
- Formação de no máximo dois. Com só dois no grupo até a F5, o menu de troca
  aparece quando Atanásio entrar.

## Notas para quem continuar
- Fases F3 a F10 estão no plano (Claude Docs 0316f5f3-a163-48f0-9c3d-687f3f76a4d6).
- Para a F6: `demetrioRedimido`, `cartaDaciano`, `marcelinoDestino`,
  `defendeuDemetrio` e `virtudes(f)` estão prontos para o julgamento em
  Nicomédia; `atanasioMorto` tira Atanásio do grupo.
- Ao criar sala com placas pesadas, lembre que `Beast` empaca sozinha sobre placa pesada.
