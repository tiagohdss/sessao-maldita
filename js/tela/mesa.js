/* Sessão Maldita — tela: desenho geral da mesa */
'use strict';

/* ---------------- renderização: a mesa ---------------- */
let focusI = 0;        // herói que aparece grande, embaixo
let quick = null;      // clique direto no monstro = atacar esse monstro
let before = null;     // como a mesa estava no desenho anterior (para animar o que mudou)
let infoOpen = false;
const born = {};       // carta que acabou de chegar na mão

function render() {
  if (!G) return;
  const rects = oldRects();
  focusI = pickFocus();
  renderTop(); renderInfo(); renderHeroes(); renderPrompt(); renderMudo(); renderLog(); renderPiles(); renderFeed(); renderStage(); desenhaMira();
  animateChanges(rects);
  runQuick();
  scheduleBroadcast();
}

// heróis que são meus neste PC
function isMine(h) { return NET.role === 'local' || h.player === (isClient() ? NET.myName : hostName()); }
function pickFocus() {
  const ref = P && (P.pickHand ? P.pickHand.hero : P.playable ? P.playable.hero : null);
  if (ref !== null && ref !== undefined && P && canMe(P.owner) && (isMine(G.heroes[ref]) || NET.role === 'host')) return ref;
  if (NET.role === 'local') return G.cur ? G.cur.i : 0;
  const mine = G.heroes.filter(isMine);
  if (!mine.length) return G.cur ? G.cur.i : 0;
  if (G.cur && isMine(G.cur)) return G.cur.i;
  return mine.some(h => h.i === focusI) ? focusI : mine[0].i;
}

function chip(html, cls, tip) { return '<span class="chip ' + (cls || '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + html + '</span>'; }

function renderTop() {
  const r = Math.min(G.roloIdx, 2);
  const parts = ['<b class="filmname">' + esc(G.film.name) + '</b>'];
  let dots = ''; for (let i = 0; i < 3; i++) dots += '<i class="' + (i < G.roloIdx ? 'done' : i === r ? 'now' : '') + '">' + (i < G.roloIdx ? '✔' : i + 1) + '</i>';
  parts.push('<span class="reels" title="Rolo ' + (r + 1) + ' de 3 · Rodada ' + G.round + '">🎞️ ' + dots + '</span>');
  if (feature('cartaz')) {
    let s = ''; for (let i = 1; i <= 5; i++) s += i <= G.stars ? '★' : '☆';
    parts.push(chip('<span class="stars">' + s + '</span>', G.stars >= 3 ? 'hot' : '', 'PROCURADOS! Quanto mais estrelas, mais fortes os monstros.'));
  }
  if (feature('relogio')) parts.push(chip('🕰️ <b>' + G.clock + 'h</b>/12', G.clock >= 9 ? 'hot' : '', 'Relógio do Doutor: se bater 12h, a Fita vence.'));
  if (feature('cofre')) parts.push(chip('💰 ' + G.cofre.length, G.cofre.length >= 4 ? 'hot' : '', 'Cofre do Don: com 4 ou mais cartas, o Don Ratone ganha PROTEÇÃO.'));
  if (G.sapatos && G.sapatos.active) parts.push(chip('👠 ' + G.sapatos.beats + '/3', 'good', 'Batidas dos Sapatos de Prata'));
  const m = G.missions.find(x => x.rolo === r + 1);
  if (m) parts.push(chip('🎯 ' + esc(cname(m.id)) + (m.status === 'cumprida' ? ' ✔' : m.status === 'falhou' ? ' ✘' : ''), m.status === 'cumprida' ? 'good' : m.status === 'falhou' ? 'bad' : 'mission', C[m.id].text));
  if (NET.role === 'host') parts.push(chip('🌐 ' + NET.conns.filter(c => c.open).length, '', 'Amigos conectados na sala ' + NET.code + '. Para remover alguém, abra 🔎.'));
  if (NET.role === 'client' && !(NET.conn && NET.conn.open)) parts.push(chip('⚠ Sem conexão', 'hot'));
  if (NET.role === 'client' && !G.heroes.some(isMine)) parts.push(chip('👀 Assistindo', 'hot'));
  $('#topinfo').innerHTML = parts.join('');
}

/* tudo que não precisa ficar na tela o tempo todo */
function renderInfo() {
  const b = $('#info'); b.classList.toggle('on', infoOpen);
  if (!infoOpen) return;
  b.innerHTML = '<h3>Detalhes da mesa</h3>';
  const line = (a, v) => b.appendChild(el('div', 'iline', '<span>' + a + '</span><b>' + v + '</b>'));
  line('Rodada', G.round);
  line('Cartas no Rolo', G.boss ? 'chefão em cena' : curRolo().length);
  line('Sobras da Fita', G.sobras.length);
  line('Monte de Ações', G.deck.length);
  line('Descarte de Ações', G.actDiscard.length);
  if (G.hpBonus) line('Criaturas novas', '+' + G.hpBonus + ' ❤');
  if (G.lastAct) line('Último Ato', 'ativo');
  if (G.sapatos) line('👠 Sapatos', esc(G.heroes[G.sapatos.holder].name) + (G.sapatos.active ? '' : ' (dormindo)'));
  [['coragem', '🦁 Coragem'], ['coracao', '❤️ Coração'], ['cerebro', '🧠 Cérebro']].forEach(([k, n]) => { if (G.dons[k] !== null) line(n, esc(G.heroes[G.dons[k]].name)); });
  if (NET.role !== 'local') line('🌐 Sala', esc(NET.role === 'host' ? NET.code : NET.joinCode));
  if (NET.role === 'host') { b.appendChild(el('h3', '', 'Pessoas na sala')); b.appendChild(listaPessoas()); }
  if (G.missions.length) b.appendChild(el('h3', '', 'Missões'));
  G.missions.forEach(m => b.appendChild(el('div', 'imission ' + m.status, '<b>Rolo ' + m.rolo + ' · ' + esc(cname(m.id)) + (m.status === 'cumprida' ? ' ✔' : m.status === 'falhou' ? ' ✘' : '') + '</b><br>' + esc(C[m.id].text))));
  if (G.cofre.length) {
    b.appendChild(el('h3', '', 'Cofre do Don'));
    const row = el('div', 'irow'); G.cofre.forEach(k => row.appendChild(cardImg(k, 'tiny'))); b.appendChild(row);
  }
  if (G.discard.length) {
    b.appendChild(el('h3', '', 'Última carta da Fita'));
    const row = el('div', 'irow'); row.appendChild(cardImg(G.discard[G.discard.length - 1], 'tiny')); b.appendChild(row);
  }
}

function renderPiles() {
  const p = $('#piles'); p.innerHTML = '';
  if (G.boss) { p.classList.add('off'); return; }
  p.classList.remove('off');
  const n = curRolo().length;
  const box = el('div', 'pile'); box.title = 'Cartas que faltam neste Rolo. A última é o chefão!';
  box.appendChild(Object.assign(el('img', 'card back'), { src: 'img/back.jpg', draggable: false }));
  box.appendChild(el('div', 'count', String(n)));
  p.appendChild(box);
  p.appendChild(el('div', 'plabel', n <= 1 ? 'o chefão é o próximo!' : 'até o chefão'));
}
