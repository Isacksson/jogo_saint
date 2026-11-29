# Testes

`smoke.mjs` roda o jogo de verdade no Node, sem navegador, e confere:

- todos os mapas carregam sem erro e nenhum NPC nasce dentro de parede ou árvore;
- a missão principal de Silena do começo ao fim (urna, registro do templo, rei,
  alavancas da casa do áugure, chefe Tarquício e a escolha do destino dele);
- as missões paralelas (ovelha de Zenão, filho do ferreiro, Nicanor);
- os quebra-cabeças das catacumbas (braseiros em ordem e blocos nas placas);
- o dragão domado, o batismo de Silena e o diário com as cinco missões cumpridas.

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
