/* Sessão Maldita — tela inicial: configuração guardada e escolha dos heróis */
'use strict';

/* ---------------- tela inicial ---------------- */
const S = {
  film: 'base', mode: 'grupo', n: 3, diff: 'normal', rpFinal: 'classico', extras: false,
  mirim: { semTinta: false, desmaio: false, semArmadilha: false },
  names: ['Jogador 1', 'Jogador 2', 'Jogador 3', 'Jogador 4', 'Jogador 5', 'Jogador 6'],
  picks: [], active: 0, restrict: true,
};
try { const saved = JSON.parse(localStorage.getItem('sm_setup') || 'null'); if (saved) Object.assign(S, saved); } catch (e) { }
S.picks = []; S.active = 0;   // cada sessão começa com os heróis livres

function seatCount() { return S.mode === 'solo' ? 2 : S.mode === 'dupla' ? 4 : S.n; }
function playerCount() { return S.mode === 'solo' ? 1 : S.mode === 'dupla' ? 2 : S.n; }
function seatPlayer(i) { if (S.mode === 'solo') return 0; if (S.mode === 'dupla') return i % 2; return i; }
function seatLabel(i) { if (S.mode === 'dupla') return ['A', 'C', 'B', 'D'][i]; if (S.mode === 'solo') return ['1', '2'][i]; return ''; }
function heroPool() {
  const f = FILMS[S.film];
  return f.heroes.slice(); // só os heróis do filme escolhido
}
function fixPicks() {
  const pool = heroPool(); const n = seatCount();
  S.picks = S.picks.slice(0, n).map(p => pool.includes(p) ? p : null);
  while (S.picks.length < n) S.picks.push(null);
  S.picks = S.picks.map((p, i) => p && S.picks.indexOf(p) === i ? p : null);
}

/* ---------------- escolha dos heróis ---------------- */
// de quem é o lugar: convidado só mexe no dele; o anfitrião mexe no dele e nos de quem não está conectado
function canEditSeat(i) {
  const name = S.names[seatPlayer(i)];
  if (isClient()) return name === NET.myName;
  if (NET.role === 'host') return seatPlayer(i) === 0 || !connectedNames().includes(name);
  return true;
}
function mySeats() { return S.picks.map((_, i) => i).filter(canEditSeat); }
function nextSeat() { const m = mySeats(); const e = m.find(i => !S.picks[i]); return e !== undefined ? e : m.includes(S.active) ? S.active : m.length ? m[0] : -1; }
function seatName(i) { return (seatLabel(i) ? 'Herói ' + seatLabel(i) : 'Lugar ' + (i + 1)) + ' — ' + S.names[seatPlayer(i)]; }
// aplica a escolha; devolve o motivo se não puder. Clicar no próprio herói solta ele.
function applyPick(seat, id) {
  if (!heroPool().includes(id) || !(seat >= 0 && seat < seatCount())) return 'Esse herói não está neste filme.';
  const owner = S.picks.indexOf(id);
  if (owner === seat) { S.picks[seat] = null; return null; }
  if (owner >= 0) return C[id].name + ' já foi escolhido por ' + S.names[seatPlayer(owner)] + '!';
  S.picks[seat] = id;
  return null;
}
function sendPick(seat, hero) { if (NET.conn && NET.conn.open) NET.conn.send({ type: 'pick', seat, hero }); }
function requestPick(id) {
  if (S.active < 0) { showToast('Você não tem um lugar nesta partida.', 1800); return; }
  const owner = S.picks.indexOf(id);
  if (owner >= 0 && owner !== S.active) { showToast(C[id].name + ' já foi escolhido por ' + S.names[seatPlayer(owner)] + '!', 1800); return; }
  if (isClient()) { NET.advance = owner < 0; sendPick(S.active, id); return; }
  applyPick(S.active, id);
  if (owner < 0) S.active = nextSeat();
  renderSetup();
}
// sorteia os lugares vazios que são meus; se não houver vazio, sorteia todos os meus de novo
function surprise() {
  const m = mySeats(); const empty = m.filter(i => !S.picks[i]);
  const targets = empty.length ? empty : m;
  const free = shuffle(heroPool().filter(id => !S.picks.includes(id) || (!empty.length && !isClient() && m.includes(S.picks.indexOf(id)))));
  if (!isClient()) targets.forEach(i => { S.picks[i] = null; });
  targets.forEach(i => { const id = free.pop(); if (!id) return; if (isClient()) sendPick(i, id); else S.picks[i] = id; });
  if (!isClient()) renderSetup();
}
function heroPicker(root, rerender) {
  if (!mySeats().includes(S.active)) S.active = nextSeat();
  const seats = el('div', 'seats');
  for (let i = 0; i < seatCount(); i++) {
    const mine = canEditSeat(i), cur = S.picks[i];
    const s = el('div', 'seat' + (S.active === i ? ' active' : '') + (mine ? '' : ' locked'));
    s.appendChild(el('div', 'slabel', esc(seatName(i))));
    if (cur) s.appendChild(cardImg(cur, 'seatcard'));
    s.appendChild(el('div', 'sname', cur ? esc(C[cur].name) : mine ? 'escolha um herói' : '⏳ escolhendo…'));
    if (mine) s.addEventListener('click', () => { S.active = i; rerender(); });
    seats.appendChild(s);
  }
  root.appendChild(seats);
  root.appendChild(el('div', 'ghint', S.active < 0 ? '👀 Você não tem um lugar nesta partida: vai só assistir.' :
    '👉 Escolhendo para: <b>' + esc(seatName(S.active)) + '</b>. Clique num herói livre. Para soltar o seu, clique nele de novo.'));
  const gallery = el('div', 'gallery');
  heroPool().forEach(id => {
    const owner = S.picks.indexOf(id), c = C[id];
    const other = owner >= 0 && !canEditSeat(owner);
    const g = el('div', 'gh' + (owner >= 0 ? ' taken' : '') + (owner >= 0 && owner === S.active ? ' mine' : '') + (other ? ' blocked' : ''));
    g.dataset.hero = id;
    g.appendChild(cardImg(id, 'gcard'));
    g.appendChild(el('div', 'gname', esc(c.name) + ' <small>❤' + c.hp + ' ⚔' + c.atk + '</small>'));
    g.appendChild(el('div', 'gsub', esc(c.sub)));
    g.appendChild(el('div', 'sabil', HERO_INFO[c.key].abil.map(esc).join('<br>')));
    if (owner >= 0) g.appendChild(el('div', 'gowner', (other ? '🔒 ' : '✔ ') + esc(S.names[seatPlayer(owner)])));
    g.addEventListener('click', () => requestPick(id));
    gallery.appendChild(g);
  });
  root.appendChild(gallery);
}
// o que falta para poder começar
function startProblem() {
  const names = S.names.slice(0, playerCount());
  const dup = names.find((n, i) => names.indexOf(n) !== i);
  if (dup) return 'Há dois jogadores com o nome "' + dup + '". Mude um deles.';
  const miss = [...new Set(S.picks.map((p, i) => p ? null : S.names[seatPlayer(i)]).filter(Boolean))];
  return miss.length ? 'Falta escolher herói: ' + miss.join(', ') : '';
}
