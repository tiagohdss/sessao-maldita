/* Sessão Maldita — tela: janelas de carta, história, fim de jogo e regras */
'use strict';

/* ---------------- janelas ---------------- */
function modal(build, cls) {
  return new Promise(res => {
    preview(null);
    const m = el('div', 'modal ' + (cls || ''));
    const box = el('div', 'mbox');
    m.appendChild(box);
    const close = (v) => { m.remove(); res(v); };
    build(box, close);
    document.body.appendChild(m);
    const first = box.querySelector('button'); if (first) first.focus();
  });
}
/* Janelas sincronizadas: aparecem em todos os PCs; qualquer um pode fechar */
let MOD = null;          // anfitrião: { M, res }
let shownModal = null;   // { seq, el }
function syncedModal(M) {
  M.seq = ++seq; M.restrict = restrictOn();
  return new Promise(res => { MOD = { M, res }; showModalView(M); broadcastNow(); });
}
function closeSynced(i) {
  if (!MOD) return;
  const r = MOD.res; MOD = null; hideModalView(); broadcastNow(); r(i);
}
// alguém caiu ou voltou: quem pode clicar na janela aberta muda (o anfitrião cobre quem está fora)
function refreshModal() { if (MOD && shownModal && MOD.M.buttons.some(b => b.owner)) showModalView(MOD.M); }
function hideModalView() { if (shownModal) { shownModal.el.remove(); shownModal = null; } }
function showModalView(M) {
  hideModalView(); preview(null);
  const m = el('div', 'modal ' + ({ card: 'cardm', sealed: 'sealedm', story: 'storym', end: 'endm ' + (M.win ? 'win' : 'lose') }[M.kind] || '') + (M.title === 'FASE 2!' ? ' fase2m' : /CHEFÃO/.test(M.title || '') ? ' chefem' : ''));
  const box = el('div', 'mbox'); m.appendChild(box);
  const wrap = el('div', 'mcard');
  const img = (id) => wrap.appendChild(Object.assign(el('img', 'big'), { src: C[id].img }));
  if (M.kind === 'card') {
    box.appendChild(el('div', 'mtitle', esc(M.title)));
    img(M.id);
    wrap.appendChild(el('div', 'mtext', '<h3>' + esc(C[M.id].name) + '</h3>' + (M.text ? '<p>' + esc(M.text) + '</p>' : '')));
  } else if (M.kind === 'sealed') {
    const c = C[M.id];
    box.appendChild(el('div', 'sealtrig', '✉ CARTA SELADA — ' + esc(c.trigger)));
    img(M.id);
    wrap.appendChild(el('div', 'mtext sealed', '<h2>' + esc(c.title) + '</h2><p>' + esc(c.body) + '</p>'));
  } else if (M.kind === 'story') {
    box.appendChild(el('div', 'mtitle', '🎬 ' + esc(G.film.name)));
    img(G.film.cover);
    wrap.appendChild(el('div', 'mtext story', G.film.story.map(p => '<p>' + esc(p) + '</p>').join('') + '<p class="setupsum">' + esc(setupSummary()) + '</p>'));
  } else if (M.kind === 'end') {
    box.appendChild(el('div', 'mtitle ' + (M.win ? 'win' : 'lose'), M.win ? '🏆 VITÓRIA!' : '💀 A FITA VENCEU'));
    if (M.card) img(M.card);
    wrap.appendChild(el('div', 'mtext sealed', '<h2>' + esc(M.title) + '</h2><p>' + esc(M.text).replace(/\n/g, '<br>') + '</p><p class="setupsum">' + esc(G.film.name) + ' · ' + G.round + ' rodadas · ' + G.heroes.filter(h => h.borrao).length + ' Borrão(ões)</p>'));
  }
  box.appendChild(wrap);
  const btns = el('div', 'pbtns');
  M.buttons.forEach((b, i) => {
    const bt = el('button', 'btn ' + (b.style || ''), esc(b.label));
    if (b.local === 'rules') bt.addEventListener('click', rules);
    else if (canMe(b.owner, M.restrict)) bt.addEventListener('click', () => act({ t: 'modal', i, s: M.seq }));
    else { bt.disabled = true; bt.title = 'Só ' + (b.owner || 'o anfitrião') + ' pode clicar aqui'; if (b.owner) bt.innerHTML = esc(b.label) + '<small> ⏳ ' + esc(b.owner) + ' decide</small>'; }
    btns.appendChild(bt);
  });
  box.appendChild(btns);
  if (M.kind === 'end' && isClient()) box.appendChild(el('div', 'pwait', '⏳ Esperando o anfitrião: jogar de novo ou voltar à sala.'));
  document.body.appendChild(m);
  shownModal = { seq: M.seq, el: m };
}
async function showCard(id, title, text, opts) {
  const list = opts && opts.length ? opts : [{ label: 'Continuar', value: true }];
  const i = await syncedModal({ kind: 'card', id, title, text: text || '', buttons: list.map(o => ({ label: o.label, style: o.style || '', owner: o.owner ? o.owner.player : null })) });
  return list[i].value;
}
function showSealed(id) {
  return syncedModal({ kind: 'sealed', id, buttons: [{ label: 'Continuar', style: 'gold' }] });
}
function story() {
  return syncedModal({ kind: 'story', buttons: [{ label: '📜 Ver as regras', style: 'ghost', local: 'rules' }, { label: '▶ Apagar as luzes e começar', style: 'gold' }] });
}
function setupSummary() {
  const d = { primeira: 'Primeira Sessão (3 Ações)', normal: 'Normal (2 Ações)', pesadelo: 'Pesadelo (1 Ação, chefões +1 ❤ por jogador)' }[G.opt.diff];
  const m = { grupo: 'Grupo', solo: 'Solo (2 heróis)', dupla: 'Dupla Turbinada (4 heróis)' }[G.opt.mode];
  return 'Modo: ' + m + ' · ' + G.J + ' heróis · Dificuldade: ' + d + ' · Cada Rolo: ' + TABLE.rolo[G.J] + ' cartas + chefão · Revele ' + TABLE.reveal[G.J] + ' por turno.';
}
async function endScreen(e) {
  const acts = ['stay', 'menu', 'again'];
  let v = acts[await syncedModal({ kind: 'end', win: e.win, title: e.title, text: e.text, card: e.card || null,
    buttons: [{ label: 'Ver a mesa', style: 'ghost' }, { label: '🏠 Voltar ao menu', style: 'ghost' }, { label: '🔁 Jogar de novo (mesma configuração)', style: 'gold' }] })];
  if (v === 'stay') v = await perguntar({ owner: null, title: e.win ? 'Fim de jogo: VITÓRIA!' : 'Fim de jogo: a Fita venceu.', options: [{ label: '🏠 Menu', value: 'menu', style: 'ghost' }, { label: '🔁 Jogar de novo', value: 'again', style: 'gold' }] });
  if (v === 'again') startGame(G.opt);
  else if (v === 'menu') showSetup();
}
function fatal(err) {
  modal((box, close) => {
    box.appendChild(el('div', 'mtitle lose', 'Ops! O projetor engasgou.'));
    box.appendChild(el('pre', 'err', esc(err && err.stack || err)));
    const b = el('button', 'btn', 'Voltar ao menu'); b.addEventListener('click', () => { close(); showSetup(); });
    box.appendChild(b);
  });
}

/* ---------------- regras ---------------- */
function rules() {
  const f = G ? G.film : FILMS[S.film];
  const feat = f.features || {};
  const J = G ? G.J : seatCount();
  let h = '<h2>Como se joga</h2>';
  h += '<p>Jogo <b>cooperativo</b>: todos contra a Fita. A Fita tem 3 Rolos; cada Rolo termina com um chefão. Derrubem os 3 chefões' + (f.secret ? ' (e a carta 11 secreta, se aparecer)' : '') + ' para vencer.</p>';
  h += '<p><b>Perdem</b> se mais da metade do grupo virar Borrão' + (feat.relogio ? ', ou se o Relógio do Doutor chegar a 12h' : '') + ((G ? G.opt : S).mirim.desmaio ? ', ou se todos estiverem caídos ou virados em Borrão ao mesmo tempo' : '') + '.</p>';
  h += '<h3>Turno (na ordem)</h3><ol>' +
    '<li><b>REVELE</b> cartas do Rolo (' + TABLE.reveal[J] + ' com ' + J + ' heróis). Criaturas entram no Palco; Cenas acontecem e são descartadas; o chefão para tudo. Com chefão no Palco, ninguém revela.</li>' +
    '<li><b>SUSTO!</b> Todos os monstros do Palco atacam você (criaturas na ordem em que entraram, depois o chefão).</li>' +
    '<li><b>REAJA:</b> 1 ataque normal (seu ⚔) + 1 Ação (carta azul) + habilidades, na ordem que quiser.</li>' +
    '<li><b>COMPRE</b> 1 Ação se tiver menos de 3 na mão. Limite de mão: 3.</li></ol>';
  h += '<h3>Tinta e Borrão</h3><p>Chegou a 0 ❤? Você <b>desmaia</b>: ganha 2 gotas de Tinta e volta com a Vida cheia. Com <b>5 gotas</b> vira <b>Borrão</b>: descarta a mão e passa a jogar pela Fita (revela cartas e escolhe quem leva o Susto). Se alguém tirar suas gotas até ficar com 3 ou menos, você volta.</p>';
  h += '<h3>Reações (cartas rosa)</h3><p>Podem ser jogadas fora do seu turno, quando o jogo perguntar. <b>Só quem tem a carta decide se usa</b>: o ataque espera a resposta dele, e ninguém pode recusar no lugar do outro. O mesmo vale para o Guarda-Costas do Bolacha' + ((G ? G.opt : S).mirim.desmaio ? ' (caído, ele não pode usar)' : '') + '.</p>';
  h += '<h3>Fim de um Rolo</h3><p>Quando um chefão cai: as criaturas fogem, todos curam 2 ❤ e abre-se uma <b>Carta Selada</b> quando o jogo mandar. Chefões entram na <b>Fase 2</b> com metade da Vida.</p>';
  h += '<h3>Ajustes pelo nº de jogadores</h3><p>Chefão: Vida = coração × nº de heróis' + (f === FILMS.sh ? ' (com 4/5/6 jogadores, coração +1/+2/+3)' : ' (5-6 jogadores: coração +1)') + '. ' +
    (f === FILMS.sh ? 'Criaturas com 4+ jogadores: +1 ❤.' : 'Criaturas com 4+ jogadores: +1 de ataque; com 5-6: +1 ❤.') + '</p>';
  if (f.missions) h += '<h3>Missões</h3><ul>' + f.missions.map(m => '<li><b>Rolo ' + C[m].rolo + ' — ' + esc(C[m].name) + ':</b> ' + esc(C[m].text) + '</li>').join('') + '</ul>';
  if (feat.sapatos) h += '<h3>Sapatos de Prata e Dons</h3><p>' + esc(C['oz-12'].text) + ' Ficam com a Dorothy (ou com o herói com mais Vida). Se quem calça virar Borrão, passam para o herói com mais ❤.</p><p>' + esc(C['oz-13'].text) + ' — ganho ao fim do Rolo 1. ' + esc(C['oz-14'].text) + ' — ao fim do Rolo 2. ' + esc(C['oz-15'].text) + ' — pela Selada.</p>';
  if (feat.cofre) h += '<h3>Cofre do Don</h3><p>Ações roubadas vão para o Cofre. Com 4 ou mais cartas no Cofre, o Don Ratone tem PROTEÇÃO (−1 de dano em cada golpe). Quando o Leão de Chácara ou a Madame Gorgonzola caem, o Cofre devolve as Ações aos heróis.</p>';
  if (feat.cartaz) h += '<h3>Cartaz de PROCURADOS!</h3><p>' + esc(C['csl-12'].text) + ' Começa com ★★ em 4+ jogadores.</p>';
  if (feat.relogio) h += '<h3>Relógio do Doutor</h3><p>' + esc(C['sh-12'].text) + ' Começa em 0h (2-3 jog.), 2h (4), 4h (5) ou 6h (6).</p><h3>Poder em Dupla</h3><p>' + esc(C['sh-15'].text) + ' (1x por rodada para o grupo todo).</p><h3>Armadilhas</h3><p>' + esc(C['sh-13'].text) + '</p>';
  if (f === FILMS.rp) h += '<h3>Rolo Proibido</h3><p>As cartas do Rolo Proibido entram misturadas na Fita do jogo base. No final <b>Proibido</b>, a chefona final é Madame Nanquim.</p>';
  h += '<h3>Dicas da tela</h3><ul><li>Passe o mouse numa carta para ver em tamanho grande; botão direito amplia.</li><li>As mãos são abertas: o jogo é cooperativo, combinem as jogadas!</li><li>Na sua vez, clique direto num monstro para atacá-lo, ou arraste o seu herói (ou o botão 👊 Atacar) até ele.</li><li>Arraste a carta azul ou o poder do herói até o monstro ou o herói: quem pode ser alvo acende. Sem alvo: solte na mesa. Para desistir, solte fora.</li><li>Carta rosa brilhando: dá para reagir com ela, é só clicar.</li><li>📋 abre o registro de tudo que aconteceu; 🔎 mostra missões, pilhas e detalhes.</li></ul>';
  modal((box, close) => {
    box.appendChild(el('div', 'rules', h));
    const b = el('button', 'btn', 'Fechar'); b.addEventListener('click', () => close());
    const btns = el('div', 'pbtns'); btns.appendChild(b); box.appendChild(btns);
  }, 'rulesm');
}
