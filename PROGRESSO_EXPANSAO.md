# Progresso da expansão

Plano: "São Jorge: plano de expansão" (fases F0 a F10). A "fase 1" já entregue
juntou F0 e F1 (Silena). Aqui seguem F2 a F10, uma por vez, cada uma com o
teste de fumaça ampliado, commit e push.

- Branch: `claude/expansao-fases` (criada de `claude/fase-1-silena`, 3c2ba68)
- Última fase concluída: **F10, balanceamento, revisão de texto e ponta a ponta** (hash: `git log --oneline --grep "^F10"`). O plano está completo.
- Teste: `CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs` → 912 ok, 0 falha, 0 erro; `tests/balanco.mjs` → curva dentro das faixas
- Próxima fase: nenhuma no plano. Sugestão: jogar de verdade para medir as horas e calibrar as faixas do balanço
- Histórico: F2 em 1546d72 (198 ok), F3 em 0e96d0e (243 ok), F4 em e8d0905 (356 ok), F5 em 47b7a1e (453 ok), F6 em e0f878d (572 ok), F7 em 9c88cdc (670 ok), F8 em bfc0c21 (776 ok), F9 em f10c84c (896 ok), F10 em 9b30766 (910 ok)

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

### F6, o Ato IV (a Paixão)
- `src/paixao.js`: seis mapas (`nic_cidade`, `nic_carcere`, `nic_roda`,
  `nic_chumbo`, `nic_cemiterio`, `nic_templo`), as cenas e as regras das provas
  (entram em `world.rule`, como as galerias).
- Fluxo: a queda da Serpente arma `endingT`; ao expirar, se `!paixaoFeita`,
  Jorge vai a Nicomédia com letreiro. Alexandra (a dama de véu) combina a entrada
  dos amigos; Demétrio redimido volta ao grupo (`demetrioVolta`). Rasgar o edito
  na coluna prende Jorge e o desarma (`desarmado`: ataque e golpe pesado
  bloqueados, milagres liberados).
- Cárcere: a visão do Senhor na primeira noite; Quirino, o carcereiro, leva às
  provas na ordem (`etapaPaixao`); Alexandra visita entre as provas.
- A roda de espadas: quatro raios que giram cada vez mais rápido e lascas do
  eixo; Jorge só desvia enquanto um amigo sabota o eixo (Atanásio 30 s,
  Demétrio 34 s, Sabra 38 s).
- O chumbo: o calor tira 9 de vida por segundo, metade sem o Jejum aprendido;
  o Jejum de Antão anula o calor; bolhas estouram perto de Jorge; 30 s.
  Gancho novo `world.rule.onCast` em `tryCast`.
- O cemitério: vinte lápides, a certa é a 13. As erradas dão o rumo (Atanásio,
  o Anjo ou a intuição) e metade solta um imundo. O Anjo brilha perto da certa.
  O morto ressuscitado pede batismo; se Atanásio está no grupo, Daciano o acusa
  e ele morre mártir (`atanasioMorto`).
- O templo: Diocleciano em pessoa, cansado e com medo. Cinco ídolos respondem
  com a voz do demônio e soltam um possesso cada; vencidos, o fogo do céu.
  Com `cartaDaciano === 'guardada'`, Diocleciano lê a carta e despede Daciano
  (`dacianoDesonrado`). Alexandra confessa e morre no caminho.
- O muro: a última oração (invocação, perdão ou amigos), Demétrio ao lado ou de
  olhos baixos na escolta, Sabra e o Anjo. Depois, o epílogo.
- Epílogo montado por `paginasEpilogo(flags)`: Portas, Silena, Nicomédia (com a
  oração), os que o seguiram, Daciano (fogo do céu na volta, varia com a carta),
  Lida e as rosas, Antioquia 1098 (Demétrio só se voltou ou foi redimido),
  créditos. O pós-jogo devolve as armas.
- `party.js`: Demétrio entra também por `demetrioVolta`.

### F7, os capítulos opcionais
- `src/capitulos.js`: seis mapas novos e quatro destinos nas Estradas
  (`CAPITULO_NODES`, ligados a Jardim, Sebaste, Ermo e Núrsia).
- Babilônia, as ruínas de Bel (Dn 14): Baruc conta a história; o sátrapa
  Artabano aposta; a cinza peneirada no templo selado mostra de manhã as
  pegadas até a parede leste (desenhadas pela `BelRule`), onde E abre a porta
  dos sacerdotes. Escolha: poupar ou não os setenta. O dragão do poço (NPC
  `kind: 'dragon'`) morde quem chega sem os bolos de piche, gordura e cabelo;
  com eles, rompe-se. Prêmio: Dente do Dragão de Bel (`dom: 'daniel'`).
- O Tigre e Ecbátana: um Tobias de agora, descendente do antigo. O peixe
  (escolha certa: agarrar pelas guelras), o coração e o fígado queimados na casa
  de Raguel soltam três ecos de Asmodeu; vencidos, o anjo se revela Rafael se
  ainda não se revelou no Jardim. O fel cura Lucila no Porto (`aplicarCapitulos`),
  que dá o Escudo do Farol (`dom: 'farol'`).
- O Líbano: aldeia de cedreiros e a caverna do pico com `DragaoLibano`
  (760 de vida). Morrendo, diz que as Portas têm mais de uma boca
  (`portasBocas`). Couraça de Cedro (`dom: 'cedro'`); alcova atrás de rocha
  rachada com a Lança do Caçador de Berito.
- Lida: Policrônia lê uma carta de Jorge por conversa (`CARTAS`, liberadas pela
  jornada); o canteiro Zenão levanta o sepulcro em quatro etapas
  (`etapaSepulcro`); a roseira plantada floresce depois da Paixão; a última
  carta e Sabra aparecem no pós-jogo.
- Diário: quatro missões novas (`bel`, `tobias`, `libano`, `lida`).

### F8, os sistemas de profundidade
Tudo em `src/profundidade.js`, ligado ao jogador, ao anjo, aos itens, aos
inimigos e ao laço principal.
- Dons: sete (`DONS`). Daniel (o primeiro golpe a cada 6 s não fere), Farol
  (luz mais larga no escuro e na noite), Cedro (sem empurrão), Brasa (dano 2,5x
  na Fúria), Muralha (+4 de defesa na Fúria), Vigília (cura lenta com pouca
  vida) e Zelo (Fúria enche 25% mais rápido). Todo Consagrado sorteado traz o
  dom da sua peça (`DOM_POR_PECA`). Ao acender a Fúria, cada dom equipado soma
  ao "golpe do dom", um estouro em volta de Jorge. O inventário mostra o dom.
- Relíquias menores: 5% dos inimigos e todo chefe deixam uma. O Anjo as acolhe;
  na terceira, Jorge escolhe o ramo (guerreiro, curandeiro, guardião), que sobe
  de grau a cada relíquia nova até 10 (`bonusAnjo`).
- Alvo, o cavalo branco: Basílio, em Silena, o entrega depois do dragão. H
  monta e desmonta nos mapas abertos (1,75x de velocidade); golpear salta da
  sela; dentro de casa ele espera fora. A estrada leva 2 h a cavalo e 5 a pé.
- Colecionáveis: doze pergaminhos em jarros (um por cidade ou capítulo), sete
  ícones das virtudes atrás do fogo das fossas e na Garganta (+5 de Fé cada) e
  o bestiário, que se preenche ao vencer cada tipo de inimigo. Tudo no diário.
- Minijogos: as urnas de Eustáquio em Silena (três charadas de lógica em que só
  uma inscrição é verdadeira; prêmio Pérola de Eustáquio, dom Zelo), os dados de
  Glicério em Sebaste (sorte; três vitórias dão o Escudo do Guarda do Lago, dom
  Muralha) e as bigas de Calínico no Porto (três trechos de pista; vence quem lê
  o que o rival faz; prêmio Couraça do Auriga, dom Vigília).
- Dia e noite: uma hora a cada 20 s ao ar livre; de noite a tela escurece em
  volta de Jorge, as bancas fecham (pode-se esperar o amanhecer) e aparecem
  Estácio (fala da Lua e do poço, gancho da F9), Melânia (entregar ou perdoar)
  e Cirilo (explica os dons).

### F9, o pós-jogo: o Poço dos Sussurros e a Lua
Tudo em `src/poco.js`.
- Depois da Paixão, a moça do poço senta na borda do poço da praça de Silena e
  oferece a descida. A jornada fica guardada (`flags.pocoGuarda`): Jorge desce
  no nível 1, sem equipamento, com três poções.
- 77 andares por semente (`planta(n, semente)`): salas ligadas em cadeia, a
  escada na sala mais distante da entrada. Cada descida usa semente nova e
  esquece os andares da anterior (`world.esquecerMapas`).
- O bando cresce com o andar (imundos e serpes no início; invejosos,
  possessos, chefes, carcereiros e áugures mais fundo), com vida, dano e
  experiência escalados. Ninguém carrega chave nem dispara cena da jornada.
- A cada 7 andares, o eco de um Príncipe (Amon, Leviatã, Belzebu, Mamon,
  Asmodeu, Belfegor, a Serpente e três Cavaleiros) guarda a
  escada. Depois dele, e no andar 1, há uma corda para subir.
- Tesouros: dois vermelhos por andar (somem na volta) e um azul em cerca de um
  terço dos andares e em todo andar de Príncipe (sobe com Jorge, com dom).
- Morrer, subir pela corda ou terminar na Lua devolve a jornada inteira, mais
  o que era azul.
- A Lua: cinza e prata, a Terra no céu, as pegadas de Alvo nas manchas. O
  dragão fugido (2600 de vida desde a F10) espera. Vencido, a moça do poço se revela a
  Lua, fala da devoção brasileira sem mudar o martírio, e dá a Lança de Prata
  (dom novo, Luar: a Fúria devolve toda a Fé).
- Diário: a missão `poco`, com o andar mais fundo e os azuis trazidos.
- Os prêmios únicos foram postos na faixa dos itens da superfície: o azul
  (`valorAzul`) começa abaixo do Consagrado e só o alcança no fundo, a Lança
  de Prata vale 11 (a melhor arma do jogo), e os prêmios dos minijogos da F8
  foram corrigidos (Pérola 60, Escudo do Guarda 6, Couraça do Auriga 40).
- Dois NPCs da F8 trocaram de nome para não repetir gente que já existia:
  o das urnas é Eustáquio e o auriga é Calínico.

### F10, balanceamento, revisão de texto e ponta a ponta
- `tests/balanco.mjs` (novo): mede a curva com os números reais. Ordem da
  história, experiência dos mapas somada, Jorge do nível esperado com o
  equipamento típico do trecho, tempo para vencer cada chefe e golpes que ele
  aguenta, e o mesmo para cada andar do poço. Faixas: de 10 a 110 segundos e
  de 5 a 45 golpes; cada chefe do caminho principal dura pelo menos metade do
  anterior.
- O que a medição mostrou e o que mudou: os chefes caíam em 7 a 14 segundos e
  a curva oscilava (o Cavaleiro da Morte durava menos que Mamon). Vida nova:
  Guerra 480, Conquista 520, Fome 640, Morte 760, Amon 520, Leviatã 620,
  Belzebu 700, Mamon 780, Asmodeu 860, Belfegor 940, Arauto 1100, Serpente
  Antiga 1300, dragão do Líbano 1000, Tarquício 560 e o dragão da Lua 2600.
  Agora a curva sobe de 10 s (Tarquício, Guerra) a 20 s (a Serpente), com
  Jorge aguentando de 9 a 13 golpes dos chefes. O dano dos chefes não mudou.
- No poço, o eco do Príncipe deixou de ter sempre metade da vida: começa com
  85% e chega inteiro ao fundo (`fatorPrincipe`), de 10 s no andar 7 a 24 s no
  49. O nível esperado na Lua é 23.
- Erro corrigido no motor: a variação dos ladrilhos usava módulo negativo à
  esquerda e acima do mapa, e o quadro quebrava (o laço do jogo parava) quando a
  câmera passava da borda de um mapa pequeno.
- Revisão de texto automática no teste de fumaça: cerca de 2000 falas de todos
  os NPCs, com a jornada vazia e cheia, sem valor vazio, aspas soltas ou espaço
  antes de pontuação. Nenhum defeito encontrado.
- Ponta a ponta: salvar e carregar com dons, pergaminhos e marcas do pós-jogo;
  salvar no meio do poço, carregar o mesmo andar com a mesma planta e subir
  com a jornada de volta.
- Um teste instável foi resolvido: um denário caído no chão de Sebaste mudava a
  conta dos dados de Glicério.
- Duração: não dá para medir horas de jogo sem gente jogando. A estimativa de
  15 horas do plano não foi verificada. O conteúdo foi de 24 mapas na v0.2 para
  57 fora do poço (mais os 76 andares), 24 missões no diário e 250 NPCs.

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
- F6: a Legenda Áurea fala em vários dias de tormento; o jogo condensa em quatro
  provas jogáveis e não mostra sangue. O carcereiro ganhou nome (Quirino). A
  ressurreição no cemitério segue a vida oriental de Jorge; o fogo sobre Daciano
  fica no epílogo. Sem armas, Jorge vence pelos milagres e pelos amigos.
- F7: Daniel e Tobias viveram séculos antes de Jorge, então os capítulos usam
  gente do tempo dele que repete as histórias (Baruc conta, Jorge refaz; um
  Tobias descendente casa com uma Sara da mesma família), e Rafael diz que já
  fez aquele caminho. O ancião da Babilônia não se chama Azarias porque é o nome
  que Rafael usa no livro de Tobias. Os Dons ficam gravados nos itens
  (`dom`) e ganham efeito na F8. Nenhum capítulo dá companheiro novo: o grupo
  já tem quatro.
- F8: o plano pede "Doms" por item; ficaram sete dons fixos, um por peça nos
  sorteios, e três únicos dos capítulos. A montaria não tem mapa de estrada
  próprio: encurta a viagem na tela de estradas e corre nos mapas abertos. As
  bigas são uma corrida por escolhas, não em tempo real, para caber no motor.
  Os jarros de pergaminho lembram os de Qumran (liberdade poética).
- F9: os baús são tesouros no chão (azuis e vermelhos pela cor e pelo texto),
  porque o motor não tem baú que abre. O "Príncipe reduzido" usa a mesma
  classe do chefe da fossa, um pouco mais fraca no raso, e sem a cena de morte. A moça do
  poço não tem nome; ela é a Lua da devoção popular (decisão já tomada).
- Formação de no máximo dois. Com só dois no grupo até a F5, o menu de troca
  aparece quando Atanásio entrar.

## Notas para quem continuar
- Fases F3 a F10 estão no plano (Claude Docs 0316f5f3-a163-48f0-9c3d-687f3f76a4d6).
- Para a F6: `demetrioRedimido`, `cartaDaciano`, `marcelinoDestino`,
  `defendeuDemetrio` e `virtudes(f)` estão prontos para o julgamento em
  Nicomédia; `atanasioMorto` tira Atanásio do grupo.
- `window.getEnding()` e `window.inTransition()` ajudam nos testes.
- `world.relogioParado` congela o relógio nos testes.
- Para ajustar a dificuldade, rode `tests/balanco.mjs` antes e depois: ele
  aponta o chefe ou o andar que saiu da faixa.
- Ao criar sala com placas pesadas, lembre que `Beast` empaca sozinha sobre placa pesada.

### Correção depois da F10 (1 dez)

- Relato do jogo publicado: na corte de Diocleciano a porta do palácio não deixava entrar. Causa: sete portas de casa desenhadas sobre telhado ou muro (palácio e quartel de Nicomédia, casa da infância, paiol de Sebaste, casa de Raguel, porta do cárcere) ficavam sólidas. O teste de fumaça teleportava Jorge para dentro e não via o problema.
- `GameMap.abrirPortas` transforma toda porta de casa em chão ao montar o mapa. Testes novos: Jorge entra no palácio andando, e nenhuma porta de casa de nenhum mapa é sólida.

