# Testes

`smoke.mjs` roda o jogo de verdade no Node, sem navegador, e confere:

- o Prólogo inteiro (infância, fuga, Nicomédia, edito, Daciano, o sonho com Miguel);
- todos os mapas carregam sem erro e nenhum NPC nasce dentro de parede ou árvore;
- a missão principal de Silena do começo ao fim (urna, registro do templo, rei,
  alavancas da casa do áugure, chefe Tarquício e a escolha do destino dele);
- as missões paralelas (ovelha de Zenão, filho do ferreiro, Nicanor);
- os quebra-cabeças das catacumbas (braseiros em ordem e blocos nas placas);
- o dragão domado, o batismo de Silena e o diário com as cinco missões cumpridas;
- o grupo (Fase F2): Sabra e Demétrio entram, lutam sozinhos, caem e se levantam
  (poção e altar), o menu do altar grava táticas, e o paiol de Sebaste se resolve
  com o Aríete (granito e muro rachado) e o Cinto (a mula Teimosa);
- as galerias das fossas (Fase F4): as 36 salas resolvidas uma a uma com a regra
  de cada pecado (barulho, reflexo, miragem, peso, sedução, torpor), as escolhas
  dos pobres de Lourenço e as portas abertas depois do chefe.
- o Ato II (Fase F5): os quatro editos nos pregoeiros e nos preços, as estradas
  em qualquer ordem, Atanásio e os dois copos, os rolos de Porto, os três atos
  do Ancião, a queda e a volta de Demétrio, Rafael, as virtudes e o diário que rola;
- o Ato IV (Fase F6): a ida a Nicomédia depois da Serpente, o edito rasgado,
  Jorge desarmado, as quatro provas (roda, chumbo, cemitério, templo), as mortes
  de Atanásio e de Alexandra, o muro, o epílogo que muda com as escolhas e a
  volta a Silena;
- os capítulos opcionais (Fase F7): a cinza, as pegadas e os bolos de Daniel na
  Babilônia, o peixe e a fumaça de Tobias, Rafael e Lucila curada, o dragão do
  Líbano, as cartas e o sepulcro de Lida, as estradas e o diário;
- os sistemas de profundidade (Fase F8): os sete dons e o golpe da Fúria, as
  relíquias e o ramo do Anjo, Alvo e a montaria, os pergaminhos, os ícones e o
  bestiário, as urnas, os dados e as bigas, o relógio, a noite e as bancas;
- o pós-jogo (Fase F9): as plantas dos 77 andares, a moça do poço, a descida
  no nível 1, os tesouros azuis e vermelhos, os ecos dos Príncipes, a morte e a
  corda que devolvem a jornada, a Lua e a Lança de Prata;
- a ponta a ponta (Fase F10): toda fala de todo NPC, com a jornada vazia e com
  a jornada cheia, sem valor vazio, aspas soltas ou espaço sobrando; o diário
  inteiro; salvar e carregar com dons e marcas do pós-jogo; salvar no meio do
  poço, carregar o mesmo andar e subir com a jornada de volta.

`balanco.mjs` mede a curva de dificuldade com os números do próprio jogo: soma a
experiência dos mapas na ordem da história, monta o Jorge do nível esperado com
o equipamento típico de cada trecho e calcula, em cada chefe e em cada andar do
poço, o tempo para vencer (combo leve, metade do tempo batendo) e quantos golpes
Jorge aguenta. Termina com código 1 se algum ponto sair das faixas do arquivo.
É uma estimativa: não conta esquiva, milagres, Fúria nem o grupo.

```
CANVAS_MODULE_DIR=~/canvas-harness node tests/balanco.mjs
```

## Como rodar

O harness desenha num canvas real do `@napi-rs/canvas`. Ele não fica no
repositório: instale numa pasta à parte e aponte com `CANVAS_MODULE_DIR`.

```
mkdir -p ~/canvas-harness && cd ~/canvas-harness && npm i @napi-rs/canvas
cd /caminho/do/jogo_saint
CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs
```

Passe uma pasta como argumento para guardar capturas de tela das cenas
principais (praça, diálogo, palácio, porão, catacumbas, diário):

```
CANVAS_MODULE_DIR=~/canvas-harness node tests/smoke.mjs /tmp/capturas
```

O teste termina com código 1 se alguma verificação falhar ou se o jogo lançar
erro em algum quadro.
