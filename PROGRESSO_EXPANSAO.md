# Progresso da expansão

Plano: "São Jorge: plano de expansão" (fases F0 a F10). A "fase 1" já entregue
juntou F0 e F1 (Silena). Aqui seguem F2 a F10, uma por vez, cada uma com o
teste de fumaça ampliado, commit e push.

- Branch: `claude/expansao-fases` (criada de `claude/fase-1-silena`, 3c2ba68)
- Última fase concluída: **F3, o prólogo** (hash: `git log --oneline --grep "^F3"`)
- Teste: `CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs` → 243 ok, 0 falha, 0 erro
- Próxima fase: **F4, fossas com puzzles**
- Histórico: F2 em 1546d72 (198 ok)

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

## Adaptações em relação ao plano
- Jorge é o único controlado (decisão do usuário). "Sabra e Demétrio jogáveis"
  virou: lutam por IA e cada um empresta uma ferramenta pela tecla T.
- Os companheiros não são alvo direto dos inimigos (eles miram Jorge); levam
  dano de contato quando encostam num maligno. Simples e estável.
- F3: o plano não dá anos; o jogo evita datas exatas no letreiro ("muitos anos
  depois") para não inventar cronologia. Jorge menino é o mesmo sprite, menor.
- Formação de no máximo dois. Com só dois no grupo até a F5, o menu de troca
  aparece quando Atanásio entrar.

## Notas para quem continuar
- Fases F3 a F10 estão no plano (Claude Docs 0316f5f3-a163-48f0-9c3d-687f3f76a4d6).
- Atanásio já existe em `COMPANIONS`; falta a entrada dele (F5, as duas taças).
- `demetrioCaiu` tira Demétrio do grupo (queda em Tesouro, F5); `atanasioMorto` (F6).
- Ao criar sala com placas pesadas, lembre que `Beast` empaca sozinha sobre placa pesada.
