// F8: sistemas de profundidade.
//
// Seis peças que dão corpo ao caminho entre as histórias:
//   1. Dons do equipamento: itens Consagrados carregam um dom, e cada dom
//      muda o combate e dá a Jorge um golpe próprio ao acender a Fúria.
//   2. O Anjo come relíquias menores e, na terceira, escolhe um ramo
//      (guerreiro, curandeiro ou guardião), que cresce a cada relíquia.
//   3. Montaria: Alvo, o cavalo branco de Silena, corre nos mapas abertos
//      e encurta as estradas.
//   4. Colecionáveis: doze pergaminhos, sete ícones e o bestiário.
//   5. Minijogos: a urna de Eustáquio (lógica), os dados de Glicério (sorte) e
//      as bigas de Calínico (escolhas na pista).
//   6. Dia e noite: o relógio anda nos mapas abertos, as bancas fecham e
//      gente da noite aparece.
//
// Tudo é guardado em `world.flags`, então o save existente já cobre.

// ---------- 6. relógio ----------

export const SEG_POR_HORA = 20;        // 24 h = 8 minutos de jogo ao ar livre
export const hora = (f) => (f.hora ?? 8);
export const noite = (f) => { const h = hora(f); return h >= 20 || h < 5; };
const fmtHora = (h) => `${String(Math.floor(h)).padStart(2, '0')}h`;

// mapa aberto: nem interior, nem escuro, nem galeria
export function aoArLivre(def, id) {
  return !!def && !def.interior && !def.dark && !def.semRelogio && !String(id).startsWith('galeria');
}

export function avancarRelogio(world, dt, def) {
  if (world.relogioParado || !aoArLivre(def, world.mapId)) return;
  const f = world.flags;
  const antes = noite(f);
  f.hora = (hora(f) + dt / SEG_POR_HORA) % 24;
  if (antes !== noite(f)) {
    world.fx.text(world.player.x, world.player.y - 80,
      noite(f) ? 'Anoitece. As bancas fecham.' : 'Amanhece sobre a estrada.', '#c8d0e8');
  }
}

// viagem pela estrada: meio dia a pé, menos a cavalo
export function horasDeViagem(f) { return f.montado ? 2 : 5; }
export function viajar(world) {
  const f = world.flags;
  f.hora = (hora(f) + horasDeViagem(f)) % 24;
}

export function renderNoite(ctx, cam, world, VIEW_W, VIEW_H) {
  const h = hora(world.flags);
  // crepúsculo de 18 a 20, aurora de 5 a 7
  let a = 0;
  if (h >= 20 || h < 5) a = 0.5;
  else if (h >= 18) a = (h - 18) / 2 * 0.5;
  else if (h < 7) a = (7 - h) / 2 * 0.5;
  if (a <= 0) return;
  const p = world.player;
  const x = p.x - cam.x, y = p.y - cam.y - 20;
  const r = 200 + raioFarol(p) * 0.6;
  const g = ctx.createRadialGradient(x, y, 40, x, y, r);
  g.addColorStop(0, `rgba(10, 14, 40, ${a * 0.25})`);
  g.addColorStop(1, `rgba(10, 14, 40, ${a})`);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}

export function renderRelogio(ctx, world, VIEW_W, VIEW_H, def) {
  const f = world.flags;
  ctx.save();
  ctx.font = '12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(VIEW_W - 150, VIEW_H - 24, 144, 18);
  ctx.fillStyle = noite(f) ? '#b8c8f0' : '#f0d890';
  const fora = aoArLivre(def, world.mapId) ? '' : ' (abrigo)';
  const cav = world.player.montado ? ' · a cavalo' : '';
  ctx.fillText(`${noite(f) ? '☾' : '☀'} ${fmtHora(hora(f))}${fora}${cav}`, VIEW_W - 12, VIEW_H - 11);
  ctx.restore();
}

// banca fechada: o mercador conversa, mas não vende; Jorge pode esperar o dia
export const lojaFechada = () => [
  '"A banca dorme, cavaleiro. Os pesos e as medidas também precisam de descanso."',
  { ask: 'Esperar o amanhecer?', opts: [
    { l: 'Sentar-se num banco e esperar o dia.', then: [
      { do: (w) => { w.flags.hora = 6; } },
      'Jorge cochila encostado ao muro. Acorda com o galo e com o mercador a abrir as tábuas.',
    ] },
    { l: 'Seguir pela noite.', then: ['"Cuidado com quem anda de lanterna apagada."'] },
  ] },
];

// ---------- 1. dons ----------

export const DONS = {
  daniel: { nome: 'Boca dos leões', desc: 'A cada 6 s, o primeiro golpe recebido não fere.', golpe: 'Rugido de Daniel', cor: '#e8c060' },
  farol: { nome: 'Farol de Lucila', desc: 'A luz de Jorge alcança mais longe no escuro e na noite.', golpe: 'Facho do farol', cor: '#f8f0b0' },
  cedro: { nome: 'Raiz de cedro', desc: 'Jorge não é empurrado pelos golpes.', golpe: 'Tronco que não verga', cor: '#90b070' },
  brasa: { nome: 'Brasa do altar', desc: 'Na Fúria, a espada fere duas vezes e meia.', golpe: 'Brasa de Isaías', cor: '#f07040' },
  muralha: { nome: 'Muralha de Neemias', desc: 'Na Fúria, a defesa sobe quatro pontos.', golpe: 'Pedra do muro', cor: '#c0b8a8' },
  vigilia: { nome: 'Vigília', desc: 'Com pouca vida, Jorge se recompõe devagar.', golpe: 'Lâmpada acesa', cor: '#f0d8a0' },
  zelo: { nome: 'Zelo', desc: 'A Fúria enche um quarto mais depressa.', golpe: 'Chicote do Templo', cor: '#e07060' },
  lua: { nome: 'Luar', desc: 'Ao acender a Fúria, toda a Fé volta.', golpe: 'Rastro de prata', cor: '#e8eef8' },
};

// dom de um Consagrado sorteado, pela peça
export const DOM_POR_PECA = { arma: 'brasa', escudo: 'muralha', armadura: 'vigilia', medalha: 'zelo' };

export function domsDe(player) {
  const s = new Set();
  for (const it of Object.values(player.equip || {})) if (it?.dom && DONS[it.dom]) s.add(it.dom);
  return s;
}
export const temDom = (player, id) => domsDe(player).has(id);

export const raioFarol = (player) => (temDom(player, 'farol') ? 90 : 0);
export const bonusFuria = (player) => (temDom(player, 'zelo') ? 0.25 : 0);
export const multFuria = (player) => (temDom(player, 'brasa') ? 2.5 : 2);
export const defesaDom = (player) => (player.furyTime > 0 && temDom(player, 'muralha') ? 4 : 0);

// chamado em takeDamage, antes de tirar a vida: devolve o dano final
export function danoRecebido(player, dmg, world) {
  if (temDom(player, 'daniel') && !(player.danielT > 0)) {
    player.danielT = 6;
    world.fx.text(player.x, player.y - 58, 'A boca do leão se fecha!', DONS.daniel.cor);
    return 0;
  }
  return dmg;
}

// chamado a cada quadro do jogador
export function atualizarDons(player, dt) {
  if (player.danielT > 0) player.danielT -= dt;
  if (temDom(player, 'vigilia') && player.alive && player.hp < player.hpMax * 0.35) {
    player.hp = Math.min(player.hpMax, player.hp + 1.2 * dt);
  }
}

// ao acender a Fúria: um golpe por dom equipado, em volta de Jorge
export function golpeDoDom(player, world) {
  const doms = [...domsDe(player)];
  if (!doms.length) return 0;
  const dano = 14 + player.level * 2 + doms.length * 4;
  const raio = 120 + (doms.includes('farol') ? 40 : 0);
  let n = 0;
  for (const e of world.enemies) {
    if (!e.alive || e.isDummy) continue;
    const dx = e.x - player.x, dy = e.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > raio) continue;
    const kb = doms.includes('cedro') ? 560 : 300;
    e.takeDamage(dano, (dx / d) * kb, (dy / d) * kb, world);
    n++;
  }
  if (doms.includes('lua')) player.faith = player.faithMax;
  const dom = DONS[doms[0]];
  world.fx.burst(player.x, player.cy, dom.cor, 30, 260);
  world.fx.text(player.x, player.y - 82, doms.map((d) => DONS[d].golpe).join(' · '), dom.cor);
  return n;
}

export function textoDom(it) {
  return it?.dom && DONS[it.dom] ? `Dom: ${DONS[it.dom].nome}. ${DONS[it.dom].desc}` : '';
}

// ---------- 2. relíquias e o ramo do Anjo ----------

export const CHANCE_RELIQUIA = 0.05;
export const RAMOS = {
  guerreiro: { nome: 'Guerreiro', desc: 'Raios de luz mais fortes e mais frequentes.' },
  curandeiro: { nome: 'Curandeiro', desc: 'Cura Jorge desde já, e cada vez mais.' },
  guardiao: { nome: 'Guardião', desc: 'O socorro do escudo vem antes e volta mais cedo.' },
};

// grau do ramo: 1 na escolha, +1 por relíquia depois, até 10
export const grauRamo = (f) => (f.anjoRamo ? Math.min(10, Math.max(1, (f.reliquias || 0) - 2)) : 0);

export function bonusAnjo(f) {
  const g = grauRamo(f);
  const r = f.anjoRamo;
  return {
    dano: r === 'guerreiro' ? 2 * g : 0,
    cd: r === 'guerreiro' ? Math.max(0.9, 2.2 - 0.12 * g) : 2.2,
    cura: r === 'curandeiro' ? 0.6 + 0.25 * g : 0,
    guarda: r === 'guardiao',
    guardaCd: r === 'guardiao' ? Math.max(18, 45 - 2.5 * g) : 45,
    guardaLimiar: r === 'guardiao' ? 0.35 : 0.25,
  };
}

export const RELIQUIAS_NOMES = [
  'um fio do manto de um mártir', 'um grão de incenso do altar de Silena', 'uma lasca da cruz de um eremita',
  'um elo de corrente de Pedro', 'um botão de rosa seca', 'uma conta de rosário de osso',
  'uma gota de óleo de lâmpada', 'uma pedrinha do Jordão', 'uma pena branca caída', 'uma fivela de sandália',
];

export function comerReliquia(world) {
  const f = world.flags, p = world.player;
  f.reliquias = (f.reliquias || 0) + 1;
  const nome = RELIQUIAS_NOMES[(f.reliquias - 1) % RELIQUIAS_NOMES.length];
  const quem = f.rafaelRevelado ? 'Rafael' : 'O Anjo';
  if (!f.anjo) {
    world.fx.text(p.x, p.y - 54, `Relíquia: ${nome}.`, '#d8e8ff');
    return;
  }
  world.fx.text(p.x, p.y - 54, `${quem} acolhe ${nome}.`, '#d8e8ff');
  world.fx.burst(p.x, p.y - 50, '#d8e8ff', 12, 120);
  if (f.reliquias >= 3 && !f.anjoRamo && !world.dlgAtivo) {
    world.pendingDialogue = { scene: 'ramoAnjo', name: quem, sprite: null };
  }
}

const escolherRamo = (id) => ({
  l: `${RAMOS[id].nome}: ${RAMOS[id].desc}`,
  then: [{ set: { anjoRamo: id } }, `A luz do Anjo muda de cor. Agora ele é ${RAMOS[id].nome.toLowerCase()}, e cada relíquia nova o fará crescer nesse caminho.`],
});

// ---------- 3. montaria ----------

export const MONTARIA_VEL = 1.75;

export function alternarMontaria(world, def) {
  const p = world.player, f = world.flags;
  if (!f.cavalo) return false;
  if (p.montado) { p.montado = false; f.montado = false; world.fx.text(p.x, p.y - 58, 'Jorge desmonta.', '#e8e0d0'); return true; }
  if (!aoArLivre(def, world.mapId)) {
    world.fx.text(p.x, p.y - 58, 'Alvo não passa por aqui. Fica esperando lá fora.', '#c8b8a0');
    return false;
  }
  if (f.desarmado) { world.fx.text(p.x, p.y - 58, 'Os soldados levaram Alvo.', '#c8b8a0'); return false; }
  p.montado = true; f.montado = true;
  world.fx.text(p.x, p.y - 58, 'Jorge monta Alvo.', '#f8f0e0');
  return true;
}

// ao trocar de mapa: dentro de casa, Alvo fica do lado de fora
export function montariaAoEntrar(world, def) {
  const p = world.player;
  p.montado = !!(world.flags.montado && world.flags.cavalo && aoArLivre(def, world.mapId) && !world.flags.desarmado);
}

export function desenharCavalo(ctx, x, y, facing, t, moving) {
  const passo = moving ? Math.sin(t * 14) * 3 : 0;
  const dir = facing === 'left' ? -1 : 1;
  const lado = facing === 'left' || facing === 'right';
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8c0b0';
  // pernas
  const pernas = lado ? [-16, -8, 8, 16] : [-9, -4, 4, 9];
  pernas.forEach((dx, i) => {
    const o = i % 2 ? passo : -passo;
    ctx.fillRect(x + dx - 2, y - 10, 4, 14 + o * 0.4);
  });
  // corpo
  ctx.fillStyle = '#f4f0e8';
  ctx.beginPath();
  if (lado) ctx.ellipse(x, y - 14, 22, 10, 0, 0, Math.PI * 2);
  else ctx.ellipse(x, y - 14, 12, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // pescoço e cabeça
  if (lado) {
    ctx.beginPath();
    ctx.ellipse(x + dir * 22, y - 26, 6, 11, dir * 0.5, 0, Math.PI * 2);
    ctx.ellipse(x + dir * 30, y - 33, 8, 5, dir * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d0c0';
    ctx.fillRect(x + dir * 18 - 2, y - 36, 4, 12); // crina
    ctx.fillRect(x - dir * 24 - 2, y - 16, 4, 14); // cauda
  } else if (facing === 'down') {
    ctx.beginPath(); ctx.ellipse(x, y - 6, 6, 9, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---------- 4. colecionáveis ----------

export const PERGAMINHOS = [
  { id: 'p_silena', map: 'silena', tx: 5, ty: 26, titulo: 'Carta de Policrônia',
    texto: 'Filho, se esta carta te achar, é porque Silena guardou o que eu escondi. Teu pai dizia que a coragem é medo que rezou. Reza, Jorge. E come direito.' },
  { id: 'p_capadocia', map: 'capadocia', tx: 16, ty: 18, titulo: 'Rol da guarnição',
    texto: 'Lista de soldados da terceira coorte. O último nome foi escrito com outra tinta, mais firme: Jorge, filho de Gerôncio, de Lida. Ao lado, alguém riscou "rapaz demais" e escreveu "tribuno".' },
  { id: 'p_sebaste', map: 'sebaste', tx: 27, ty: 19, titulo: 'Os quarenta do lago',
    texto: 'Eram quarenta soldados, e a ordem foi passar a noite no lago gelado até negarem. Um fugiu para o banho quente da margem. O guarda que vigiava tirou a capa e entrou na água no lugar dele. Ficaram quarenta.' },
  { id: 'p_porto', map: 'porto_luzia', tx: 15, ty: 24, titulo: 'Diário de bordo',
    texto: 'Terceiro dia de calmaria. O velho Dositeu conta que um profeta passou três dias numa baleia e saiu falando com mais juízo. Os rapazes riem. Eu não rio. Também quero sair deste barco com mais juízo.' },
  { id: 'p_ermo', map: 'ermo_antao', tx: 28, ty: 14, titulo: 'Regra do eremita',
    texto: 'Senta na tua cela e ela te ensinará tudo. Quando o demônio te disser que já és santo, varre o chão. Quando disser que nunca o serás, varre o chão também.' },
  { id: 'p_tesouro', map: 'tesouro', tx: 36, ty: 21, titulo: 'Recibo do diácono',
    texto: 'O prefeito exigiu os tesouros da Igreja em três dias. No terceiro, o diácono trouxe os cegos, os coxos e as viúvas. "Eis os tesouros." O recibo nunca foi assinado.' },
  { id: 'p_jardim', map: 'jardim_ines', tx: 11, ty: 15, titulo: 'Canção do jardim',
    texto: 'O cordeiro não pergunta o preço da lã. O lírio não discute com o vento. Eu tenho doze anos e um só noivo, e Ele não me compra com anéis.' },
  { id: 'p_nursia', map: 'nursia', tx: 31, ty: 17, titulo: 'Horas de Núrsia',
    texto: 'Primeiro sino, oração. Segundo sino, enxada. Terceiro sino, leitura. Quem ouve o sino e corre é monge. Quem ouve e se vira para o outro lado da palha é humano. O abade perdoa os dois e toca de novo.' },
  { id: 'p_lida', map: 'lida', tx: 23, ty: 13, titulo: 'A pedra de Lida',
    texto: 'Aqui um pescador da Galileia disse a um paralítico de oito anos de cama: levanta e arruma o teu leito. Ele arrumou. Os velhos de Lida mostram a pedra onde o leito ficou. Os meninos sobem nela para parecer mais altos.' },
  { id: 'p_babilonia', map: 'babilonia', tx: 22, ty: 13, titulo: 'Tábua do jardineiro',
    texto: 'Jogaram o velho Daniel na cova dos leões e selaram a pedra. De manhã o rei correu, sem comer, sem dormir. Os leões estavam deitados como cães ao pé da lareira. O jardineiro anota: naquela noite as rosas abriram.' },
  { id: 'p_libano', map: 'libano', tx: 3, ty: 5, titulo: 'O corte dos cedros',
    texto: 'Um rei de Jerusalém pediu cedros para a casa do seu Deus. Os lenhadores de Tiro desceram estes montes com as toras amarradas em jangadas. A floresta ainda cheira a templo quando chove.' },
  { id: 'p_nicomedia', map: 'nic_cidade', tx: 36, ty: 16, titulo: 'O edito rasgado',
    texto: 'Pregaram o edito na coluna ao amanhecer. Antes do meio-dia um tribuno da Capadócia o arrancou e o rasgou em quatro. Os guardas não sabiam se o prendiam ou se o saudavam. Prenderam. Depois, em segredo, saudaram.' },
];

export const ICONES = [
  { id: 'i_ira', map: 'fossa_ira', tx: 17, ty: 13, virtude: 'Mansidão', texto: 'Moisés de mãos erguidas, sem espada, e o mar obedecendo.' },
  { id: 'i_inveja', map: 'fossa_inveja', tx: 18, ty: 14, virtude: 'Caridade fraterna', texto: 'José de túnica rasgada abraçando os irmãos que o venderam.' },
  { id: 'i_gula', map: 'fossa_gula', tx: 8, ty: 10, virtude: 'Temperança', texto: 'Elias no deserto, um pão e um jarro, e o anjo dizendo: levanta e come, o caminho é longo.' },
  { id: 'i_avareza', map: 'fossa_avareza', tx: 19, ty: 14, virtude: 'Generosidade', texto: 'A viúva com duas moedas, e o Templo inteiro atrás dela, menor do que ela.' },
  { id: 'i_luxuria', map: 'fossa_luxuria', tx: 18, ty: 14, virtude: 'Castidade', texto: 'Susana no jardim, olhando para o céu e não para os velhos.' },
  { id: 'i_preguica', map: 'fossa_preguica', tx: 21, ty: 12, virtude: 'Diligência', texto: 'Rute respigando atrás dos ceifeiros, o feixe às costas, o sol a pino.' },
  { id: 'i_soberba', map: 'garganta', tx: 19, ty: 16, virtude: 'Humildade', texto: 'Um menino com cinco pães e dois peixes, e cinco mil sentados na relva.' },
];

// cada ícone guardado alarga a Fé de Jorge
export const FE_POR_ICONE = 5;
export const feIcones = (f) => Object.keys(f.icones || {}).length * FE_POR_ICONE;

const lerPergaminho = (pg) => (f) => {
  const ja = f.pergaminhos?.[pg.id];
  return [
    { do: (w) => { w.flags.pergaminhos = { ...(w.flags.pergaminhos || {}), [pg.id]: true }; } },
    { t: `${pg.titulo}. ${pg.texto}`, who: ja ? 'Pergaminho lido' : 'Pergaminho' },
    ja ? 'Jorge enrola o pergaminho de novo e o devolve ao jarro.'
      : `Jorge copia o pergaminho no diário. (${Object.keys(f.pergaminhos || {}).length + 1} de ${PERGAMINHOS.length})`,
  ];
};

const guardarIcone = (ic) => (f) => (f.icones?.[ic.id]
  ? ['O nicho está vazio. O ícone segue com Jorge.']
  : [
      `Atrás do fogo, num nicho que o pecado não alcançou, um ícone pequeno: ${ic.texto}`,
      { do: (w) => {
        w.flags.icones = { ...(w.flags.icones || {}), [ic.id]: true };
        w.player.refreshStats();
        w.player.faith = Math.min(w.player.faithMax, w.player.faith + FE_POR_ICONE);
      } },
      `Ícone da ${ic.virtude}. A Fé de Jorge cresce. (${Object.keys(f.icones || {}).length + 1} de ${ICONES.length})`,
    ]);

export const BESTIARIO = {
  Imundo: ['Imundo', 'Espírito menor que anda em bando. Teme o sinal da cruz e a água benta.'],
  ImundoChefe: ['Chefe dos imundos', 'Mais gordo de pecado, mais lento para morrer.'],
  Amon: ['Amon, da Ira', 'Bate primeiro e pensa nunca. Cansa depois do terceiro golpe.'],
  Invejoso: ['Invejoso', 'Copia o que vê. Olha para ti como quem mede a roupa alheia.'],
  Cobrador: ['Cobrador', 'Cobra juros de quem lhe passa perto.'],
  Pretendente: ['Pretendente', 'Promete o que não tem e pede o que não merece.'],
  Leviata: ['Leviatã', 'A Inveja feita mar. Suas ondas trazem de volta o que foi jogado fora.'],
  Possesso: ['Possesso', 'Um homem que já não manda em si. Não o odeies: ele ainda está lá dentro.'],
  Carcereiro: ['Carcereiro', 'Guarda chaves que não abrem nada que preste.'],
  CavaleiroGuerra: ['Cavaleiro da Guerra', 'Montado num cavalo vermelho, corta a paz da terra.'],
  CavaleiroConquista: ['Cavaleiro da Conquista', 'Arco na mão, coroa na cabeça, vence para vencer.'],
  CavaleiroFome: ['Cavaleiro da Fome', 'Traz uma balança e pesa o pão por grama.'],
  CavaleiroMorte: ['Cavaleiro da Morte', 'Cavalo amarelado. O Hades vai atrás dele a pé.'],
  Arauto: ['Arauto', 'Anuncia o que vem pior.'],
  Belzebu: ['Belzebu, da Gula', 'Senhor das moscas. Nunca está satisfeito, nem com a própria fome.'],
  Mamon: ['Mamon, da Avareza', 'Conta moedas que não pode levar.'],
  Asmodeu: ['Asmodeu, da Luxúria', 'O mesmo que Rafael prendeu no Egito. Detesta o cheiro de peixe queimado.'],
  Belfegor: ['Belfegor, da Preguiça', 'Inventa máquinas para não ter de rezar.'],
  Serpe: ['Serpe', 'Cria pequena de dragão. Cospe, morde, foge.'],
  Dragao: ['O Dragão de Silena', 'Comia ovelhas, depois moças. Jorge o venceu com uma lança e um laço de cinto.'],
  DragaoLua: ['O dragão fugido para a Lua', 'Na devoção do Brasil, fugiu de Jorge para a Lua. Jorge foi atrás, e as manchas são os rastros.'],
  DragaoLibano: ['Dragão do Líbano', 'Dorme sobre os cedros cortados. Guarda as ruínas de uma floresta que já foi templo.'],
  SerpenteAntiga: ['A Serpente Antiga', 'A do jardim. Fala baixo e sabe o teu nome.'],
  Tentacao: ['Tentação', 'Tem o rosto do que mais desejas e a voz de quem mais amas.'],
  SerpenteFinal: ['A Serpente Final', 'A última cabeça. Morre, mas não sem antes falar.'],
  Augure: ['Áugure', 'Lê o futuro nas tripas dos pássaros. Erra sempre a parte que importa.'],
};

export function registrarFera(world, e) {
  if (e.isDummy) return;
  const nome = e.constructor?.name;
  if (!nome || !BESTIARIO[nome]) return;
  const f = world.flags;
  f.bestiario = f.bestiario || {};
  const novo = !f.bestiario[nome];
  f.bestiario[nome] = (f.bestiario[nome] || 0) + 1;
  if (novo) world.fx.text(e.x, e.y - 70, `Bestiário: ${BESTIARIO[nome][0]}`, '#c8b890');
}

// ---------- 5. minijogos ----------

// a urna de Eustáquio: três urnas, uma pérola, só uma inscrição diz a verdade
export const URNAS = [
  { a: 'A pérola está aqui.', b: 'A pérola não está aqui.', c: 'A pérola não está na primeira.', certa: 'b' },
  { a: 'A pérola não está na do meio.', b: 'A pérola está na última.', c: 'A pérola está nesta.', certa: 'a' },
  { a: 'A pérola está na primeira.', b: 'A pérola está na primeira.', c: 'A pérola não está na do meio.', certa: 'c' },
];
const URNA_ROT = { a: 'Abrir a primeira urna.', b: 'Abrir a urna do meio.', c: 'Abrir a última urna.' };
const PRECO_URNA = 5;

function eustaquioTalk(f) {
  if (f.eustaquioVencido) return ['"Ganhaste as três. Agora as urnas só guardam pó, e eu guardo o orgulho de ter perdido para alguém que pensa."'];
  const r = f.urnaRodada || 0;
  const u = URNAS[r];
  const abrir = (k) => ({
    l: URNA_ROT[k],
    then: k === u.certa
      ? [
          { do: (w) => { w.flags.urnaRodada = r + 1; if (r + 1 >= URNAS.length) w.flags.eustaquioVencido = true; } },
          'A pérola rola na palma de Jorge.',
          ...(r + 1 >= URNAS.length
            ? ['"Três de três! Toma, que um homem assim precisa de uma medalha que o faça zangar-se com mais pressa."',
                { item: { slot: 'medalha', rarity: 2, name: 'Pérola de Eustáquio', value: 60, dom: 'zelo' } }]
            : ['"Bem pensado. Volta e eu preparo outra rodada, mais difícil."', { gold: PRECO_URNA * 3 }]),
        ]
      : ['Só pó. Eustáquio sorri sem maldade.', '"Lê de novo. Só uma diz a verdade, e as outras duas mentem com cara séria."'],
  });
  return [
    '"Eustáquio, guardião das urnas. Três urnas, uma pérola. Em cada tampa há uma frase, e só uma das três diz a verdade."',
    { ask: `Rodada ${r + 1} de 3. Primeira: "${u.a}" Meio: "${u.b}" Última: "${u.c}"`, opts: [
      { l: `Pagar ${PRECO_URNA} denários e escolher.`, when: (_f, w) => w.player.gold >= PRECO_URNA, then: [
        { do: (w) => { w.player.gold -= PRECO_URNA; } },
        { ask: 'Qual urna?', opts: ['a', 'b', 'c'].map(abrir) },
      ] },
      { l: 'Agora não.', then: ['"As urnas esperam. Elas têm mais paciência do que eu."'] },
    ] },
  ];
}

// os dados de Glicério: dois dados para cada um, quem somar mais leva
export const APOSTA_DADOS = 10;
const d6 = () => 1 + Math.floor(Math.random() * 6);

function glicerioTalk(f) {
  if (f.glicerioPremio) {
    return ['"Já te dei o escudo, e já me deste a lição. Jogo agora só com os meus netos, e deixo eles ganharem."'];
  }
  return [
    '"Glicério, veterano da guarnição. Eu vigiava o lago naquela noite dos quarenta. Desde então jogo dados para esquecer, e nunca esqueço."',
    { ask: `Uma rodada? Aposta de ${APOSTA_DADOS} denários. (Vitórias: ${f.dadosVitorias || 0} de 3)`, opts: [
      { l: 'Jogar.', when: (_f, w) => w.player.gold >= APOSTA_DADOS, then: [
        { do: (w, d) => {
          const j = d6() + d6(), g = d6() + d6();
          w.flags.dadosUltimo = { j, g };
          const passos = [`Jorge tira ${j}. Glicério tira ${g}.`];
          if (j > g) {
            w.player.gold += APOSTA_DADOS;
            w.flags.dadosVitorias = (w.flags.dadosVitorias || 0) + 1;
            passos.push(`"Ganhaste. Levas ${APOSTA_DADOS} denários meus."`);
            if (w.flags.dadosVitorias >= 3) {
              w.flags.glicerioPremio = true;
              passos.push('"Três vezes. Aquele guarda que entrou no lago também tinha sorte assim, só que a gastou toda de uma vez. Leva o meu escudo velho. Eu não preciso mais dele."',
                { item: { slot: 'escudo', rarity: 2, name: 'Escudo do Guarda do Lago', value: 6, dom: 'muralha' } });
            }
          } else if (j < g) {
            w.player.gold -= APOSTA_DADOS;
            passos.push('"Perdeste. Os dados não têm fé, cavaleiro, só cantos."');
          } else {
            passos.push('"Empate. Ninguém paga, ninguém chora."');
          }
          d.queue.unshift(...passos);
        } },
      ] },
      { l: 'Não jogo a dinheiro.', then: ['"Fazes bem. Eu é que não sei parar."'] },
    ] },
  ];
}

// as bigas de Calínico: três trechos de pista, uma escolha em cada
export const PISTA = [
  { aviso: 'Primeira curva, fechada, com areia solta. Calínico abre largo para não derrapar.',
    pontos: { dentro: 2, fora: 1, chicote: 0 }, ruim: 'Os cavalos tropeçam na areia com o chicote.' },
  { aviso: 'Segunda curva. Calínico corta por dentro e fecha a corda.',
    pontos: { dentro: 0, fora: 2, chicote: 1 }, ruim: 'As rodas batem nas de Calínico e a biga quase vira.' },
  { aviso: 'A reta final, longa e lisa. Os cavalos de Calínico espumam.',
    pontos: { dentro: 1, fora: 1, chicote: 2 }, ruim: '' },
];
const OPCAO_PISTA = { dentro: 'Pela corda, por dentro.', fora: 'Por fora, mais largo.', chicote: 'Estalar o chicote.' };
export const PONTOS_VITORIA = 5;
const PRECO_BIGA = 10;

function trecho(i, soma) {
  if (i >= PISTA.length) {
    return soma >= PONTOS_VITORIA
      ? [{ do: (w) => { w.flags.bigasVitorias = (w.flags.bigasVitorias || 0) + 1; } },
          'A biga de Jorge cruza a marca meio cavalo à frente. O porto inteiro grita.',
          { do: (w, d) => {
            if (!w.flags.bigasPremio) {
              w.flags.bigasPremio = true;
              d.queue.unshift('"Ninguém me vencia desde o tempo do meu pai. Leva a couraça do auriga. Ela não pesa, e não deixa o corpo desistir."',
                { item: { slot: 'armadura', rarity: 2, name: 'Couraça do Auriga', value: 40, dom: 'vigilia' } });
            } else {
              w.player.gold += PRECO_BIGA * 3;
              d.queue.unshift(`"De novo! Toma ${PRECO_BIGA * 3} denários e para de me humilhar diante do porto."`);
            }
          } }]
      : [{ do: (w) => { w.flags.bigasDerrotas = (w.flags.bigasDerrotas || 0) + 1; } },
          'Calínico cruza a marca primeiro e acena com o chicote.',
          '"Corrida não se ganha no braço. Se ganha olhando o que o outro faz na curva."'];
  }
  const t = PISTA[i];
  return [t.aviso, { ask: `Trecho ${i + 1} de 3.`, opts: Object.keys(OPCAO_PISTA).map((k) => ({
    l: OPCAO_PISTA[k],
    then: [...(t.pontos[k] === 0 && t.ruim ? [t.ruim] : []), ...trecho(i + 1, soma + t.pontos[k])],
  })) }];
}

function calinicoTalk(f) {
  return [
    f.bigasPremio
      ? '"Outra corrida, tribuno? Eu treinei. Os cavalos também."'
      : '"Calínico, auriga do porto. Corro bigas desde que aprendi a andar. Pagas a entrada e tentas me passar em três trechos."',
    { ask: `Correr contra Calínico? Entrada de ${PRECO_BIGA} denários.`, opts: [
      { l: 'Correr.', when: (_f, w) => w.player.gold >= PRECO_BIGA, then: [
        { do: (w) => { w.player.gold -= PRECO_BIGA; } },
        ...trecho(0, 0),
      ] },
      { l: 'Só olhar os cavalos.', then: ['"Olha bem. Os de dentro são os mais nervosos."'] },
    ] },
  ];
}

// ---------- NPCs que este módulo espalha pelos mapas ----------

function basilioTalk(f) {
  if (f.cavalo) {
    return ['"Alvo está contigo agora. Aperta H para montar quando estiveres ao ar livre, e H de novo para descer. Dentro de casa ele espera do lado de fora, como todo cavalo educado."'];
  }
  if (!f.dragaoDerrotado) {
    return [
      '"Basílio, cavalariço do rei. Este é Alvo, o cavalo branco. Não deixa ninguém montar desde que o dragão começou a rondar."',
      '"Diz-se que ele espera um cavaleiro. Eu acho que ele só espera a cidade respirar de novo."',
    ];
  }
  return [
    '"Tu! Alvo bateu o casco a manhã inteira desde que o dragão caiu. Ele nunca fez isso."',
    'O cavalo branco encosta a cabeça no peito de Jorge e fica ali.',
    '"Ele escolheu. Não sou eu quem vai discutir com um cavalo."',
    { set: { cavalo: true } },
    'Alvo agora segue Jorge. Aperta H para montar ao ar livre: corre mais e encurta as estradas.',
  ];
}

function estacioTalk(f) {
  return [
    '"Estácio. Olho as estrelas porque elas são as únicas que não mentem para o rei."',
    f.estacioOuvido
      ? '"A Lua desceu mais um palmo esta noite. Ela desce sempre na direção do poço velho, fora dos muros."'
      : '"Vês a Lua? Os velhos dizem que ela era uma moça que guardava um poço de sussurros. Quando a cidade dorme, ela desce para ouvir o que os mortos dizem lá dentro."',
    { set: { estacioOuvido: true } },
  ];
}

function melaniaTalk(f) {
  if (f.melaniaPresa) return [];
  if (f.melaniaPerdoada) return ['"Ainda roubo, tribuno. Mas só pão, e só para dar. É quase um ofício honesto."'];
  return [
    'Uma mulher de capuz larga uma bolsa que não é dela.',
    '"Não grites. Chamo-me Melânia. Roubo dos ricos do forte para os filhos dos quarenta, que ficaram sem pai."',
    { ask: 'O que Jorge faz?', opts: [
      { l: 'Entregá-la aos guardas.', then: [
        { set: { melaniaPresa: true } },
        'Os guardas a levam sem pressa e entregam uma recompensa a Jorge sem olhar para ele.',
        { gold: 20 },
      ] },
      { l: 'Deixá-la ir, e devolver a bolsa.', then: [
        { set: { melaniaPerdoada: true } },
        '"Tens cara de soldado e coração de padre. Toma, isto eu comprei, juro."',
        { potions: 2 },
      ] },
    ] },
  ];
}

function ciriloTalk(f) {
  return [
    '"Cirilo, pastor. De noite os lobos contam as ovelhas melhor do que eu."',
    f.ciriloOuvido
      ? '"Os dons das armas consagradas acordam com a Fúria. Eu vi um soldado acender-se como fogueira na guerra dos godos."'
      : '"Dizem que as armas abençoadas guardam um dom. Quando o cavaleiro perde a paciência santa, o dom salta para fora como um cão solto. Experimenta, com a Fúria cheia."',
    { set: { ciriloOuvido: true } },
  ];
}

const pessoa = (id, tx, ty, name, sprite, talk, when) => ({ id, tx, ty, name, sprite, talk, when });
const objeto = (id, tx, ty, name, object, talk, when) => ({ id, tx, ty, name, kind: 'object', object, talk, when });

export const NPCS_PROFUNDIDADE = {
  silena: [
    pessoa('eustaquio', 8, 15, 'Eustáquio, o das urnas', 'teodoro:150:6', eustaquioTalk),
    pessoa('basilio', 4, 23, 'Basílio, o cavalariço', 'teodoro:40:-4', basilioTalk),
    pessoa('estacio', 5, 31, 'Estácio, o das estrelas', 'anastacio:220:-10', estacioTalk, noite),
  ],
  sebaste: [
    pessoa('glicerio', 29, 12, 'Glicério, o veterano', 'teodoro:10:-14', glicerioTalk),
    pessoa('melania', 35, 3, 'Melânia, de capuz', 'mira:280:-20', melaniaTalk, (f) => noite(f) && !f.melaniaPresa),
  ],
  porto_luzia: [pessoa('calinico', 18, 9, 'Calínico, o auriga', 'jorge:30:4', calinicoTalk)],
  capadocia: [pessoa('cirilo', 27, 18, 'Cirilo, o pastor', 'teodoro:100:-18', ciriloTalk, noite)],
};

export function aplicarProfundidade(MAP_DEFS) {
  const add = (map, def) => { if (MAP_DEFS[map]) (MAP_DEFS[map].npcs = MAP_DEFS[map].npcs || []).push(def); };
  for (const [map, list] of Object.entries(NPCS_PROFUNDIDADE)) list.forEach((d) => add(map, d));
  for (const pg of PERGAMINHOS) add(pg.map, objeto(pg.id, pg.tx, pg.ty, `Jarro com pergaminho: ${pg.titulo}`, 'jar', lerPergaminho(pg)));
  for (const ic of ICONES) add(ic.map, objeto(ic.id, ic.tx, ic.ty, `Nicho do ícone da ${ic.virtude}`, 'cross', guardarIcone(ic)));
}

export const PROF_SCENES = {
  ramoAnjo: (f) => [
    `${f.rafaelRevelado ? 'Rafael' : 'O Anjo'} guardou três relíquias, e a luz dele já não cabe numa forma só.`,
    { ask: 'Que caminho o Anjo deve seguir?', opts: Object.keys(RAMOS).map(escolherRamo) },
  ],
  lojaFechada,
};

// ---------- diário ----------

const lista = (ids, tab, nome) => ids.filter((id) => tab[id]).map(nome).join('; ');

export const PROF_QUESTS = [
  {
    id: 'alvo', title: 'Alvo, o cavalo branco',
    stages: [
      { when: (f) => f.dragaoDerrotado && !f.cavalo, text: () => 'Basílio, o cavalariço de Silena, diz que Alvo bate o casco desde que o dragão caiu. Ir vê-lo.' },
      { when: (f) => f.cavalo, done: true, text: () => 'Alvo segue Jorge. H monta e desmonta ao ar livre; a cavalo, as estradas levam menos horas.' },
    ],
  },
  {
    id: 'anjo_ramo', title: 'O caminho do Anjo',
    stages: [
      { when: (f) => (f.reliquias || 0) > 0 && !f.anjoRamo, text: (f) => `O Anjo acolheu ${f.reliquias} de 3 relíquias. Na terceira ele escolhe um caminho.` },
      { when: (f) => f.anjoRamo, text: (f) => `${RAMOS[f.anjoRamo].nome}, grau ${grauRamo(f)} de 10. ${RAMOS[f.anjoRamo].desc}` },
    ],
  },
  {
    id: 'pergaminhos', title: 'Pergaminhos do caminho',
    stages: [
      { when: (f) => Object.keys(f.pergaminhos || {}).length > 0,
        text: (f) => `${Object.keys(f.pergaminhos).length} de ${PERGAMINHOS.length}: ${lista(PERGAMINHOS.map((p) => p.id), f.pergaminhos, (id) => PERGAMINHOS.find((p) => p.id === id).titulo)}.` },
    ],
  },
  {
    id: 'icones', title: 'Ícones das virtudes',
    stages: [
      { when: (f) => Object.keys(f.icones || {}).length > 0,
        text: (f) => `${Object.keys(f.icones).length} de ${ICONES.length}: ${lista(ICONES.map((i) => i.id), f.icones, (id) => ICONES.find((i) => i.id === id).virtude)}. Cada um soma ${FE_POR_ICONE} à Fé.` },
    ],
  },
  {
    id: 'bestiario', title: 'Bestiário',
    stages: [
      { when: (f) => Object.keys(f.bestiario || {}).length > 0,
        text: (f) => Object.entries(f.bestiario).map(([k, n]) => `${BESTIARIO[k]?.[0] || k} (${n})`).join('; ') + '.' },
    ],
  },
  {
    id: 'jogos', title: 'Jogos do caminho',
    stages: [
      { when: (f) => f.urnaRodada || f.dadosVitorias || f.bigasVitorias || f.bigasDerrotas,
        text: (f) => `Urnas de Eustáquio: ${f.urnaRodada || 0} de 3. Dados de Glicério: ${f.dadosVitorias || 0} vitórias. Bigas de Calínico: ${f.bigasVitorias || 0} vitórias.` },
    ],
  },
];
