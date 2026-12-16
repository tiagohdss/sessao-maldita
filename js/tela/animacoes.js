/* Sessão Maldita — tela: animações, golpes e avisos rápidos */
'use strict';

/* ---------- animações do que mudou ---------- */
function oldRects() {
  const r = {};
  if (before) document.querySelectorAll('#game [data-uid], #game [data-hero]').forEach(x => { r[x.dataset.uid !== undefined ? 'e' + x.dataset.uid : 'h' + x.dataset.hero] = x.getBoundingClientRect(); });
  return r;
}
function fxEl(cls, html, x, y, ms) {
  const e = el('div', 'fx ' + cls, html); e.style.left = x + 'px'; e.style.top = y + 'px';
  document.body.appendChild(e); setTimeout(() => e.remove(), ms); return e;
}
// espera a janela fechar, para a transição não acontecer escondida atrás dela
function quandoLivre(f, t0 = Date.now()) {
  if (!G || document.hidden || Date.now() - t0 > 60000) return;
  if (document.querySelector('.modal')) setTimeout(() => quandoLivre(f, t0), 120); else f();
}
function animateChanges(rects) {
  const now = { turnNo: G.turnNo, rolo: G.roloIdx, en: {}, he: {} };
  G.stage.concat(G.boss ? [G.boss] : []).forEach(e => { now.en[e.uid] = { hp: e.hp, id: e.id, f2: !!e.f2, chefe: e === G.boss }; });
  G.heroes.forEach(h => { now.he[h.i] = { hp: h.hp, g: h.gotas, hand: h.hand.slice(), borrao: h.borrao }; });
  const old = before; before = now;
  if (!old || old.turnNo > now.turnNo || document.hidden) return;
  const at = key => { const x = document.querySelector(key[0] === 'e' ? '#game [data-uid="' + key.slice(1) + '"]' : '#game [data-hero="' + key.slice(1) + '"]'); return x ? x.getBoundingClientRect() : rects[key]; };
  const num = (key, t, cls) => { const r = at(key); if (r) fxEl('num ' + cls, t, r.left + r.width / 2, r.top + r.height * .35, 1200); };
  if (now.rolo > old.rolo && now.rolo < 3) quandoLivre(() => fxEl('rolo', '🎞️ Rolo ' + (now.rolo + 1) + '<small>' + (now.rolo === 2 ? 'o último da Fita' : 'a Fita continua…') + '</small>', innerWidth / 2, innerHeight * .13, 2200));
  for (const u in old.en) {
    const a = old.en[u], b = now.en[u], r = rects['e' + u];
    if (b && b.f2 && !a.f2) quandoLivre(() => { const x = document.querySelector('#game .enemy[data-uid="' + u + '"]'); if (x) x.classList.add('acende'); });
    if (b) { if (b.hp !== a.hp) num('e' + u, (b.hp < a.hp ? '−' : '+') + Math.abs(b.hp - a.hp), b.hp < a.hp ? 'dano' : 'cura'); }
    else if (r) { const g = fxEl('morre' + (a.chefe ? ' chefao' : ''), '<img src="' + C[a.id].img + '">', r.left, r.top, a.chefe ? 1600 : 850); g.style.width = r.width + 'px'; }
  }
  for (const i in now.he) {
    const a = old.he[i], b = now.he[i]; if (!a) continue;
    if (b.hp < a.hp) num('h' + i, '−' + (a.hp - b.hp), 'dano');
    else if (b.hp > a.hp && b.g <= a.g) num('h' + i, '+' + (b.hp - a.hp), 'cura');
    if (b.g > a.g) num('h' + i, '+' + (b.g - a.g) + ' 💧', 'tinta');
    b.hand.filter(k => !a.hand.includes(k)).forEach(k => { born[i + k] = Date.now(); const c = document.querySelector((+i === focusI ? '#hand' : '#game [data-hero="' + i + '"]') + ' [data-card="' + k + '"]'); if (c) c.classList.add('deal'); });
    const out = a.hand.filter(k => !b.hand.includes(k));
    if (out.length === 1 && !b.borrao && G.actDiscard.includes(out[0])) {   // carta jogada: voa para o centro, para todos verem
      const r = at('h' + i), st = $('#stage').getBoundingClientRect(), cx = st.left + st.width / 2, cy = st.top + st.height / 2;
      const g = fxEl('jogada', '<img src="' + C[out[0]].img + '"><b>' + esc(G.heroes[i].name) + '</b>', cx, cy, 1300);
      if (r) { g.style.setProperty('--dx', r.left + r.width / 2 - cx + 'px'); g.style.setProperty('--dy', r.top + r.height / 2 - cy + 'px'); }
    }
  }
}

/* ---------------- efeitos ---------------- */
let golpes = {};   // golpes de cada monstro neste turno: avisa quando vem o segundo
function aimEnemy(uid) {   // o monstro mira: ainda não bateu
  const k = uid + '|' + G.turnNo, n = (golpes[k] || 0) + 1; golpes = Object.assign(golpes.turno === G.turnNo ? golpes : { turno: G.turnNo }, { [k]: n });
  emit({ ev: 'mira', key: 'e' + uid, n }); showGolpe('e' + uid, n);
}
function flashEnemy(uid, hit) { flashes['e' + uid] = { t: Date.now() + 550, hit }; emit({ ev: 'flash', key: 'e' + uid, hit }); setTimeout(render, 600); }
function blocked(i) { emit({ ev: 'bloq', i }); showBlocked(i); }
function showBlocked(i) {
  const x = document.querySelector('#game [data-hero="' + i + '"]'); if (!x || document.hidden) return;
  const r = x.getBoundingClientRect(); fxEl('num bloq', '🛡 Sem dano!', r.left + r.width / 2, r.top + r.height * .3, 1400);
}
function showGolpe(key, n) {
  if (!(n > 1) || document.hidden) return;
  const x = document.querySelector('#game [data-uid="' + key.slice(1) + '"]'); if (!x) return;
  const r = x.getBoundingClientRect(); fxEl('num golpe', n + 'º golpe!', r.left + r.width / 2, r.top + r.height * .25, 1200);
}
function flashHero(i) { flashes['h' + i] = { t: Date.now() + 550, hit: true }; emit({ ev: 'flash', key: 'h' + i, hit: true }); setTimeout(render, 600); }
function showToast(msg, ms) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(showToast.tm); showToast.tm = setTimeout(() => t.classList.remove('on'), ms);
}
function toast(msg) {
  const ms = 1300 * window.SPEED;
  showToast(msg, ms); emit({ ev: 'toast', msg, ms });
  return new Promise(r => setTimeout(r, ms));
}
function showBanner(d, ms) {
  const b = $('#banner');
  b.className = 'on' + (d.borrao ? ' borrao' : '');
  b.innerHTML = '<div>' + (d.borrao ? 'Turno do Borrão' : 'Vez de') + '</div><b>' + esc(d.name) + '</b>' + (d.player ? '<small>' + esc(d.player) + '</small>' : '');
  clearTimeout(showBanner.tm); showBanner.tm = setTimeout(() => { b.className = ''; }, ms);
}
function turnBanner(h) {
  const d = { name: h.name, player: G.multiPlayer ? h.player : '', borrao: h.borrao };
  const ms = 1100 * window.SPEED;
  showBanner(d, ms); emit({ ev: 'banner', d, ms });
  return new Promise(r => setTimeout(r, ms));
}
