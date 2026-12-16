/* Sessão Maldita — online: envio da mesa para os outros PCs */
'use strict';

/* ---------------- rede: estado da mesa ---------------- */
function snapshot() {
  const s = {};
  for (const k in G) if (!['film', 'seladas', 'cur', 'turn', 'log'].includes(k)) s[k] = G[k];
  s.curIdx = G.cur ? G.cur.i : -1;
  if (G.turn) { s.turn = Object.assign({}, G.turn); delete s.turn.hero; }
  s.log = G.log.slice(-160);
  return s;
}
let bcTimer = null;
function scheduleBroadcast() {
  if (NET.role !== 'host' || !NET.conns.length || bcTimer) return;
  bcTimer = setTimeout(() => { bcTimer = null; broadcastNow(); }, 40);
}
// O canal recusa mensagens acima de 16 KB, e a mesa cheia passa disso: manda em pedaços e junta do outro lado.
const PART = 4000;
function wire(conn, msg) {
  const s = JSON.stringify(msg);
  if (s.length <= PART) { conn.send(msg); return; }
  const total = Math.ceil(s.length / PART);
  for (let i = 0; i < total; i++) conn.send({ type: 'part', i, total, s: s.slice(i * PART, (i + 1) * PART) });
}
function unwire(conn, d) {
  if (!d || d.type !== 'part') return d;
  if (d.i === 0) conn.parts = [];
  if (!conn.parts || conn.parts.length !== d.i) { conn.parts = null; return null; }
  conn.parts.push(d.s);
  if (conn.parts.length < d.total) return null;
  const s = conn.parts.join(''); conn.parts = null;
  return JSON.parse(s);
}
function sendAll(msg) { NET.conns.forEach(c => { if (c.open) { try { wire(c, msg); } catch (e) { console.warn('envio', e); } } }); }
function broadcastNow() {
  if (NET.role !== 'host') return;
  if (!G) { sendLobby(); return; }
  sendAll({ type: 'state', G: snapshot(), P, M: MOD ? MOD.M : null });
}
function emit(ev) { if (NET.role === 'host' && NET.conns.length) sendAll(Object.assign({ type: 'ev' }, ev)); }
function applyState(d) {
  const s = d.G;
  s.film = FILMS[s.filmKey];
  s.cur = s.curIdx >= 0 ? s.heroes[s.curIdx] : null;
  if (s.turn) s.turn.hero = s.cur;
  G = s; P = d.P;
  showScreen('game');
  render(); baixarCartas();
  if (d.M) { if (!shownModal || shownModal.seq !== d.M.seq) showModalView(d.M); else pintaProntos(d.M); }
  else hideModalView();
}
