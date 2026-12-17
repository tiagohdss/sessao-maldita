/* Sessão Maldita — tela inicial: sala de espera, menu e começo da partida */
'use strict';

const NA_WEB = /^http/.test(location.protocol);   // aberto por um link, e não pela pasta

/* ---------------- sala de espera ---------------- */
function isFreeName(n) { return /^Jogador \d$/.test(n) && !connectedNames().includes(n); }
function seatGuest(name) {
  let idx = S.names.indexOf(name);
  if (idx < 0) { idx = S.names.findIndex((n, i) => i > 0 && isFreeName(n)); if (idx > 0) S.names[idx] = name; }
  if (idx > 0 && S.mode === 'grupo') S.n = Math.max(S.n, idx + 1);
  fixPicks();
}
function unseatGuest(name) {
  const idx = S.names.indexOf(name); if (idx <= 0) return;
  if (S.mode === 'grupo') {
    S.names.splice(idx, 1); S.names.push('Jogador 6');
    if (idx < S.n) { S.picks.splice(idx, 1); S.n = Math.max(2, S.n - 1); }
    S.names = S.names.map((n, i) => i > 0 && isFreeName(n) ? 'Jogador ' + (i + 1) : n);
  } else {
    S.picks = S.picks.map((p, i) => seatPlayer(i) === idx ? null : p);
    S.names[idx] = 'Jogador ' + (idx + 1);
  }
  // quem estava só assistindo ganha o lugar que vagou
  connectedNames().filter(n => !S.names.includes(n)).forEach(seatGuest);
  fixPicks();
}
function syncSeats() {
  if (NET.role !== 'host') return;
  const on = connectedNames();
  NET.left.filter(n => !on.includes(n)).forEach(unseatGuest); NET.left = [];
  on.forEach(seatGuest);
}
function sendLobby() {
  const d = {}; ['film', 'mode', 'n', 'diff', 'rpFinal', 'mirim', 'names', 'picks'].forEach(k => { d[k] = S[k]; });
  sendAll({ type: 'lobby', S: d, code: NET.code });
}
function guestPick(conn, d) {
  const name = conn.metadata.name;
  const err = G ? 'A partida já começou.' : !Number.isInteger(d.seat) || d.seat < 0 || d.seat >= seatCount() || S.names[seatPlayer(d.seat)] !== name ? 'Esse lugar não é seu.' : applyPick(d.seat, d.hero);
  if (err) { conn.send({ type: 'ev', ev: 'toast', msg: err, ms: 1800 }); if (!G) sendLobby(); return; }
  renderSetup();
}
function renderLobby() {
  G = null; P = null; hideModalView(); preview(null);
  const y = window.scrollY;
  showScreen('wait'); fixPicks();
  if (NET.advance) { NET.advance = false; S.active = nextSeat(); }
  const f = FILMS[S.film];
  $('#setup').innerHTML = '';
  const w = $('#wait'); w.innerHTML = '';
  const box = el('div', 'lobby');
  box.appendChild(el('div', 'shead', '<h1>SESSÃO MALDITA</h1>'));
  const info = el('div', 'ssec linfo');
  info.appendChild(Object.assign(el('img'), { src: C[f.cover].img }));
  info.appendChild(el('div', '', '<h2>' + esc(f.name) + '</h2><div>' + esc(f.sub) + '</div><p>' +
    { grupo: '👥 Grupo com ' + S.n + ' jogadores', solo: '🧍 Solo', dupla: '👯 Dupla Turbinada' }[S.mode] + ' · ' +
    { primeira: '🍿 Primeira Sessão', normal: '🎬 Normal', pesadelo: '💀 Pesadelo' }[S.diff] + '</p><div>🌐 Sala <b>' + esc(NET.joinCode) + '</b> · você é <b>' + esc(NET.myName) + '</b>. O anfitrião escolhe o filme e começa a sessão.</div>'));
  box.appendChild(info);
  const sec = el('div', 'ssec', '<h2>Escolha o seu herói</h2>');
  if (mySeats().length) { const sb = el('button', 'btn small gold', '🎲 Herói surpresa'); sb.addEventListener('click', surprise); sec.firstChild.appendChild(sb); }
  heroPicker(sec, renderLobby);
  box.appendChild(sec);
  const go = el('div', 'go');
  const rb = el('button', 'btn ghost', '📜 Regras deste filme'); rb.addEventListener('click', rules);
  const b = el('button', 'btn ghost', 'Sair da sala'); b.addEventListener('click', () => location.reload());
  go.append(rb, b); box.appendChild(go);
  box.appendChild(el('div', 'startmsg', '⏳ ' + esc(startProblem() || 'Tudo pronto! Esperando o anfitrião começar…')));
  w.appendChild(box);
  window.scrollTo(0, y);
}

function renderSetup() {
  fixPicks(); preview(null);
  const y = window.scrollY;
  const foc = document.activeElement && document.activeElement.dataset.p, pos = foc !== undefined ? document.activeElement.selectionStart : 0;
  const root = $('#setup'); root.innerHTML = '';
  const head = el('div', 'shead', '<h1>SESSÃO MALDITA</h1><div class="tag">o jogo de cartas cooperativo — versão digital</div>');
  if (NA_WEB) head.appendChild(Object.assign(el('div'), { id: 'versao' }));
  root.appendChild(head); pintarVersao();

  // jogar online
  const sec0 = el('div', 'ssec online', '<h2>🌐 Jogar online (cada um no seu PC ou celular)</h2>');
  if (NET.role === 'host') {
    const names = NET.conns.filter(c => c.open).map(c => esc(c.metadata && c.metadata.name || 'convidado'));
    sec0.appendChild(el('div', 'room', 'Sala criada! Passe este código para os amigos: <span class="code">' + NET.code + '</span> <button class="btn small" id="copyCode">📋 Copiar</button>' +
      '<div class="connected">Conectados: <b>' + (names.length ? names.length : 'ninguém ainda… esperando os amigos') + '</b></div>' +
      '' + (NA_WEB ? '<button class="btn small gold" id="convite">📲 Mandar convite</button><br>' : '') + '<small>' + (NA_WEB ? 'Quem abrir o convite já cai com o código preenchido.' : 'Os amigos abrem o jogo, tocam em "Entrar na sala" e digitam o código.') + ' Você escolhe o filme e o modo; <b>cada um escolhe o próprio herói no aparelho dele</b>. Você é o <b>Jogador 1</b>.</small>'));
    if (names.length || NET.fora.length) sec0.querySelector('.connected').appendChild(listaPessoas());
    const rb = el('button', 'opt' + (S.restrict ? ' sel' : ''), (S.restrict ? '☑' : '☐') + ' Cada jogador só clica no próprio herói');
    rb.title = 'Vale durante a partida. Heróis de quem não está conectado ficam com o anfitrião.';
    rb.addEventListener('click', () => { S.restrict = !S.restrict; renderSetup(); });
    sec0.appendChild(rb);
    const wrong = names.length ? NET.conns.filter(c => c.open).map(c => (c.metadata && c.metadata.name) || '').filter(n => !S.names.slice(1, playerCount()).includes(n)) : [];
    if (S.restrict && wrong.length) sec0.appendChild(el('div', 'warnbox', '⚠ ' + wrong.map(esc).join(', ') + ' está sem lugar e vai só assistir. ' + (S.mode !== 'grupo' ? 'Para mais gente jogar, mude para o modo Grupo.' : S.n < 6 ? 'Para jogar, aumente o número de jogadores abaixo.' : 'A sala está cheia (máximo de 6 jogadores).')));
  } else {
    const row = el('div', 'onrow');
    const box1 = el('div', 'onbox', '<b>Sou o anfitrião</b><small>Você escolhe o filme e o modo; o jogo roda no seu aparelho, que precisa ficar com a tela aberta. <b>Se puder, crie a sala no PC.</b></small>');
    const cb = el('button', 'btn gold', '🎬 Criar sala'); cb.addEventListener('click', hostRoom); box1.appendChild(cb);
    const box2 = el('div', 'onbox', '<b>Vou entrar na sala de um amigo</b>');
    const nm = el('input', 'pname'); nm.placeholder = 'Seu nome'; nm.value = NET.myName || localStorage.getItem('sm_name') || '';
    const cd = el('input', 'pname code'); cd.placeholder = 'Código'; cd.maxLength = 5; cd.value = NET.joinCode || (NA_WEB && new URLSearchParams(location.search).get('sala') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    const jb = el('button', 'btn', '🔗 Entrar na sala');
    jb.addEventListener('click', () => joinRoom(cd.value, nm.value));
    cd.addEventListener('keydown', ev => { if (ev.key === 'Enter') jb.click(); });
    box2.append(nm, cd, jb);
    row.append(box1, box2); sec0.appendChild(row);
    sec0.appendChild(el('small', '', 'Precisa de internet só para conectar. Se for jogar no mesmo PC, ignore esta parte.'));
  }
  root.appendChild(sec0);

  // filmes
  const sec1 = el('div', 'ssec', '<h2>1. Escolham o filme</h2>');
  const films = el('div', 'films');
  Object.entries(FILMS).forEach(([k, f]) => {
    const b = el('div', 'film' + (S.film === k ? ' sel' : ''));
    b.appendChild(Object.assign(el('img'), { src: C[f.cover].img }));
    b.appendChild(el('div', 'fname', esc(f.name)));
    b.appendChild(el('div', 'fsub', esc(f.sub)));
    b.addEventListener('click', () => { S.film = k; renderSetup(); });
    films.appendChild(b);
  });
  sec1.appendChild(films);
  root.appendChild(sec1);

  // opções
  const sec2 = el('div', 'ssec', '<h2>2. Modo de jogo e dificuldade</h2>');
  const opts = el('div', 'opts');
  const group = (label, key, list, onchange) => {
    const g = el('div', 'ogroup', '<div class="olabel">' + label + '</div>');
    const row = el('div', 'orow');
    list.forEach(([v, t, tip]) => {
      const b = el('button', 'opt' + (S[key] === v ? ' sel' : ''), t);
      if (tip) b.title = tip;
      b.addEventListener('click', () => { S[key] = v; if (onchange) onchange(); renderSetup(); });
      row.appendChild(b);
    });
    g.appendChild(row); return g;
  };
  opts.appendChild(group('Modo', 'mode', [
    ['grupo', '👥 Grupo (2 a 6)', 'Cada jogador controla 1 herói.'],
    ['solo', '🧍 Solo', '1 jogador controla 2 heróis (regras do Modo Solo).'],
    ['dupla', '👯 Dupla Turbinada', '2 jogadores, 2 heróis cada (ordem A, C, B, D).'],
  ], () => { S.picks = []; S.active = 0; syncSeats(); }));
  if (S.mode === 'grupo') {
    const g = el('div', 'ogroup', '<div class="olabel">Jogadores</div>');
    const row = el('div', 'orow');
    [2, 3, 4, 5, 6].forEach(n => { const b = el('button', 'opt' + (S.n === n ? ' sel' : ''), String(n)); b.addEventListener('click', () => { S.n = n; renderSetup(); }); row.appendChild(b); });
    g.appendChild(row); opts.appendChild(g);
  }
  opts.appendChild(group('Dificuldade', 'diff', [
    ['primeira', '🍿 Primeira Sessão', 'Cada herói começa com 3 Ações.'],
    ['normal', '🎬 Normal', 'Cada herói começa com 2 Ações.'],
    ['pesadelo', '💀 Pesadelo', '1 Ação inicial e chefões com +1 no coração.'],
  ]));
  if (S.film === 'rp') opts.appendChild(group('Final do Rolo Proibido', 'rpFinal', [
    ['classico', 'Clássico (O Projecionista)'], ['proibido', 'Proibido (Madame Nanquim)'],
  ]));
  if (S.film === 'sh') {
    const g = el('div', 'ogroup', '<div class="olabel">Modo Mirim (crianças a partir de 5 anos)</div>');
    const row = el('div', 'orow');
    [['semTinta', 'Sem Tinta'], ['desmaio', 'Desmaio deitado (pula 1 turno)'], ['semArmadilha', 'Sem Armadilhas']].forEach(([k, t]) => {
      const b = el('button', 'opt' + (S.mirim[k] ? ' sel' : ''), (S.mirim[k] ? '☑ ' : '☐ ') + t);
      b.addEventListener('click', () => { S.mirim[k] = !S.mirim[k]; renderSetup(); });
      row.appendChild(b);
    });
    g.appendChild(row); opts.appendChild(g);
  }
  sec2.appendChild(opts);
  root.appendChild(sec2);

  // jogadores
  const sec3 = el('div', 'ssec', '<h2>3. Jogadores e heróis <button class="btn small gold" id="surp">🎲 Herói surpresa</button></h2>');
  const pl = el('div', 'players');
  for (let p = 0; p < playerCount(); p++) {
    const inp = el('input', 'pname'); inp.value = S.names[p]; inp.maxLength = 18;
    inp.dataset.p = p;
    if (NET.role === 'host' && p > 0 && connectedNames().includes(S.names[p])) { inp.disabled = true; inp.title = 'Este jogador está conectado: o nome é o que ele digitou.'; }
    inp.addEventListener('input', () => { S.names[p] = inp.value.trim() || ('Jogador ' + (p + 1)); refreshStart(); if (NET.role === 'host') sendLobby(); });
    const w = el('label', 'pl', 'Jogador ' + (p + 1) + ': '); w.appendChild(inp); pl.appendChild(w);
  }
  sec3.appendChild(pl);
  heroPicker(sec3, renderSetup);
  root.appendChild(sec3);

  const go = el('div', 'go');
  const rb = el('button', 'btn ghost', '📜 Regras deste filme'); rb.addEventListener('click', rules);
  const sb = el('button', 'btn gold big', '🎬 Começar a sessão'); sb.id = 'btnStart';
  sb.addEventListener('click', () => {
    if (startProblem()) { refreshStart(); return; }
    try { localStorage.setItem('sm_setup', JSON.stringify(S)); } catch (e) { }
    startGame({
      film: S.film, mode: S.mode, diff: S.diff, rpFinal: S.rpFinal, mirim: Object.assign({}, S.mirim),
      restrict: NET.role === 'host' && S.restrict, hostName: S.names[0] || 'Jogador 1',
      seats: S.picks.map((hero, i) => ({ hero, player: S.names[seatPlayer(i)] || ('Jogador ' + (seatPlayer(i) + 1)) })),
    });
  });
  go.append(rb, sb);
  root.appendChild(go);
  root.appendChild(Object.assign(el('div', 'startmsg'), { id: 'startMsg' }));
  refreshStart();
  $('#surp').addEventListener('click', surprise);
  const cc = $('#copyCode'); if (cc) cc.addEventListener('click', () => { navigator.clipboard && navigator.clipboard.writeText(NET.code); cc.textContent = '✔ Copiado'; });
  const cv = $('#convite'); if (cv) cv.addEventListener('click', () => {
    const url = location.origin + location.pathname + '?sala=' + NET.code;
    if (toque && navigator.share) navigator.share({ title: 'Sessão Maldita', text: 'Entra na minha sala: ' + NET.code, url }).catch(() => { });
    else if (navigator.clipboard) { navigator.clipboard.writeText(url); cv.textContent = '✔ Convite copiado'; } else prompt('Copie o convite:', url);
  });
  if (foc !== undefined) { const i = root.querySelector('input[data-p="' + foc + '"]'); if (i && !i.disabled) { i.focus(); i.setSelectionRange(pos, pos); } }
  window.scrollTo(0, y);
  if (NET.role === 'host') sendLobby();
}
function refreshStart() {
  const p = startProblem(); const b = $('#btnStart'), m = $('#startMsg');
  if (b) b.disabled = !!p;
  if (m) m.textContent = p ? '⏳ ' + p : '';
}

function showScreen(which) {
  if (which !== 'game') document.querySelectorAll('.seta, .fala').forEach(x => x.remove());
  if ($('#' + which).classList.contains('hidden')) window.scrollTo(0, 0);
  ['setup', 'game', 'wait'].forEach(k => $('#' + k).classList.toggle('hidden', k !== which));
  $('#btnSpeed').classList.toggle('hidden', isClient());
}
function showWait(msg) {
  G = null; P = null; hideModalView();
  showScreen('wait');
  const w = $('#wait'); w.innerHTML = '';
  w.appendChild(el('h1', '', 'SESSÃO MALDITA'));
  w.appendChild(el('div', 'waitmsg', msg));
  const b = el('button', 'btn ghost', 'Sair da sala'); b.addEventListener('click', () => location.reload());
  w.appendChild(b);
}

function showSetup() {
  G = null; P = null; pending = null; MOD = null;
  document.querySelectorAll('.modal').forEach(m => m.remove()); shownModal = null;
  showScreen('setup');
  syncSeats();
  renderSetup();
}

function startGame(cfg) {
  document.querySelectorAll('.modal').forEach(m => m.remove()); shownModal = null; MOD = null;
  pending = null; P = null;
  showScreen('game'); before = null; quick = null;
  newGame(JSON.parse(JSON.stringify(cfg)));
  render(); baixarCartas();
  runGame();
}
