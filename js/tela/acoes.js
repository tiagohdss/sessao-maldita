/* Sessão Maldita — tela: caixa do que fazer agora, registro e Cinema Mudo */
'use strict';

/* ---------- o que fazer agora ---------- */
function renderPrompt() {
  const p = $('#prompt'); p.innerHTML = '';
  if (!P) { p.className = 'idle'; return; }
  const s = P, main = !!s.playable, mine = s.vote ? s.options.some(o => canMe(o.owner)) : canMe(s.owner);
  p.className = 'active' + (mine ? '' : ' waiting') + (main ? ' main' : '');
  const txt = el('div', 'pt');
  const opts = s.options.map((o, i) => ({ o, i })).filter(x => canMe(x.o.owner));
  if (main && mine) {
    const todo = [];
    if (opts.some(x => x.o.kind === 'attack')) todo.push('clique num monstro para atacar (ou arraste seu herói até ele)');
    if (s.playable.cards.length) todo.push('arraste uma carta azul até o alvo');
    if (opts.some(x => x.o.kind === 'ability')) todo.push('use um poder (clique ou arraste)');
    const t = todo.join(', '); const hn = G.heroes[s.playable.hero];
    txt.innerHTML = '<div class="ptitle">' + (NET.role === 'local' ? 'Vez de ' + esc(hn.name) : isMine(hn) ? 'Sua vez!' : 'Você joga por ' + esc(hn.name)) + '</div><div class="ptxt">' + (t ? t[0].toUpperCase() + t.slice(1) + '.' : 'Nada mais a fazer: termine o turno.') + '</div>';
  } else if (main) {
    txt.innerHTML = '<div class="ptitle">Vez de ' + esc(s.owner) + '</div><div class="pwait">⏳ ' + esc(s.owner) + ' está jogando…</div>';
  } else {
    txt.appendChild(el('div', 'ptitle', esc(s.title)));
    if (s.vote) {   // carta rosa: só quem tem a carta decide
      txt.classList.add('voto'); if (s.text) txt.appendChild(el('div', 'ptxt aviso', esc(s.text)));
      const eu = s.vote.filter(n => canMe(n)), outros = s.vote.filter(n => !canMe(n));
      if (mine) txt.appendChild(el('div', 'ptxt', NET.role === 'local' && G.multiPlayer ? 'Decide: ' + eu.map(esc).join(', ') + '.' : 'Só você decide: use ou recuse.'));
      if (outros.length) txt.appendChild(el('div', 'pwait', '⏳ Esperando ' + outros.map(esc).join(', ') + ' decidir se ajuda…'));
    } else if (mine && s.hint) txt.appendChild(el('div', 'phint', s.hint));
    else if (mine && opts.some(x => x.o.card)) txt.appendChild(el('div', 'ptxt', 'Clique na carta rosa que está brilhando, ou receba o golpe.'));
    else if (mine && s.text) txt.appendChild(el('div', 'ptxt', esc(s.text)));
    if (!mine && !s.vote) txt.appendChild(el('div', 'pwait', !s.owner ? '⏳ Esperando o anfitrião decidir…' : opts.length ? '⏳ ' + esc(s.owner) + ' decide. Mas você pode ajudar!' : '⏳ ' + esc(s.owner) + ' está decidindo…'));
  }
  if (toque || CEL()) txt.innerHTML = txt.innerHTML.replace(/Clique/g, 'Toque').replace(/clique/g, 'toque');
  p.appendChild(txt);
  if (s.cards && s.cards.length) {
    const row = el('div', 'pcards');
    s.cards.forEach(k => { const i = cardImg(k); i.addEventListener('click', () => zoom(k)); row.appendChild(i); });
    p.appendChild(row);
  }
  if (!opts.length) return;
  const btns = el('div', 'pbtns'), me = G.heroes[focusI];
  opts.forEach(({ o, i }) => {
    if (CEL() && main && o.kind === 'ability' && o.hero === me.i && PODER[me.key].includes(o.abil === 'fiapoPe' ? 'pe' : o.abil)) return;   // no celular o poder é usado no quadrinho dele, ao lado do herói
    let label = esc(o.label.replace(' (' + me.name + ')', '')), cls = o.style || '';
    if (main && o.kind === 'attack') { cls += ' round atk arrasta'; label = '<i>👊</i>Atacar<small>⚔ ' + esc((o.label.match(/\((\d+)\)/) || [])[1] || '') + esc((o.label.match(/×\d+/) || [''])[0]) + '</small>'; }
    if (main && o.kind === 'end') { cls += ' round fim'; label = 'Passar<small>a vez ➜</small>'; }
    const b = el('button', 'btn ' + cls, label);
    if (main && o.kind === 'ability') { b.classList.add('arrasta'); Object.assign(b.dataset, { poder: o.abil, op: i, nome: o.label.replace(/^✨ /, '').replace(/ \(.*$|:.*$/, '') }); }
    if (main && o.kind === 'end') b.title = 'Termina o turno e compra 1 Ação (se tiver menos de 3)';
    if (o.card) { b.addEventListener('mouseenter', () => { if (!toque) preview(o.card); }); segurar(b, () => verCarta(o.card)); b.addEventListener('mouseleave', () => preview(null)); }
    b.addEventListener('click', () => act({ t: 'opt', i, s: s.seq }));
    btns.appendChild(b);
  });
  p.appendChild(btns);
}

function renderLog() {
  const l = $('#log');
  l.classList.toggle('closed', !logOpen);
  if (!logOpen) return;
  const list = $('#loglist');
  list.innerHTML = G.log.slice(-160).map(e => '<div class="le l-' + e.cls + '">' + esc(e.msg) + '</div>').join('');
  list.scrollTop = list.scrollHeight;
}

function renderMudo() {
  const b = $('#mudo');
  if (!G.mudo || G.over) { b.classList.remove('on'); return; }
  b.classList.add('on');
  b.innerHTML = '<b>🎬 CINEMA MUDO!</b> Ninguém fala até a vez de ' + esc(G.heroes[G.mudo.owner].name) + '. Quem falou?';
  activeHeroes().forEach(h => {
    const bt = el('button', 'btn small ink', '🤐 ' + esc(h.name)); bt.title = h.name + ' falou: ganha 1 gota de Tinta';
    bt.addEventListener('click', () => act({ t: 'mudo', i: h.i }));
    b.appendChild(bt);
  });
}
