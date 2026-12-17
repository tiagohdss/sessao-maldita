/* Sessão Maldita — tela: quem ataca quem (seta), balão que sai do herói e janelinha do que está acontecendo */
'use strict';

const acha = key => document.querySelector('#game [' + (key[0] === 'e' ? 'data-uid' : 'data-hero') + '="' + key.slice(1) + '"]');
const meio = r => [r.left + r.width / 2, r.top + r.height / 2];
const prende = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));

/* ---------- seta de quem ataca até quem é atacado ---------- */
function borda(r, x, y) {   // ponto da borda de r, vindo do centro em direção a (x, y)
  const [cx, cy] = meio(r), dx = x - cx, dy = y - cy;
  const k = Math.min(dx ? r.width / 2 / Math.abs(dx) : Infinity, dy ? r.height / 2 / Math.abs(dy) : Infinity, 1);
  return [cx + dx * k, cy + dy * k];
}
function fazSeta(de, ate, cls, texto) {
  const a = acha(de), b = acha(ate); if (!a || !b || a === b) return null;
  const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const [x1, y1] = meio(ra); let [x2, y2] = borda(rb, x1, y1);
  if (texto) { const d = Math.hypot(x2 - x1, y2 - y1) || 1, f = Math.min(18, d / 3); x2 -= (x2 - x1) / d * f; y2 -= (y2 - y1) / d * f; }   // a ponta para antes da placa
  const dx = x2 - x1, dy = y2 - y1, c = Math.min(60, Math.hypot(dx, dy) * .18) / (Math.hypot(dx, dy) || 1);
  const qx = x1 + dx / 2 - dy * c, qy = y1 + dy / 2 + dx * c;   // a curva
  const ang = Math.atan2(y2 - qy, x2 - qx), p = (g, d) => (x2 - Math.cos(ang + g) * d).toFixed(1) + ',' + (y2 - Math.sin(ang + g) * d).toFixed(1);
  const bx = x2 - Math.cos(ang) * 14, by = y2 - Math.sin(ang) * 14;
  const d = 'M' + x1 + ' ' + y1 + ' Q' + qx + ' ' + qy + ' ' + bx + ' ' + by;
  const s = el('div', 'seta ' + cls, '<svg><path class="sombra" d="' + d + '"/><path class="linha" d="' + d + '"/><polygon points="' + x2 + ',' + y2 + ' ' + p(.5, 24) + ' ' + p(-.5, 24) + '"/></svg>' + (texto ? '<b>' + esc(texto) + '</b>' : ''));
  document.body.appendChild(s);
  const t = s.querySelector('b');
  if (t) {   // a placa fica presa na beirada do herói, do lado de onde vem o golpe
    const w = t.offsetWidth / 2 + 4;
    t.style.left = prende(rb.left + rb.width / 2, w, innerWidth - w) + 'px'; t.style.top = (y1 < rb.top ? rb.top : y1 > rb.bottom ? rb.bottom : rb.top - 8) + 'px';
  }
  return s;
}
let setaMira = null;
function desenhaMira() {   // fica na tela enquanto o monstro mira
  if (setaMira) setaMira.remove();
  setaMira = G && G.aim && !document.hidden ? fazSeta('e' + G.aim.uid, 'h' + G.aim.hero, 'mirando', '🎯 ALVO' + (G.aim.what ? ': ' + G.aim.what : '')) : null;
}
function showSeta(de, ate, cls) { if (document.hidden) return; const s = fazSeta(de, ate, 'passa ' + (cls || '')); if (s) setTimeout(() => s.remove(), 900); }
function golpe(de, ate, cls) { emit({ ev: 'seta', de, ate, cls }); showSeta(de, ate, cls); }

/* ---------- balão que sai do herói quando ele usa alguma coisa ---------- */
function showFala(i, texto, cls) {
  quandoLivre(() => {
    const x = acha('h' + i); if (!x) return;
    document.querySelectorAll('.fala[data-de="' + i + '"]').forEach(f => f.remove());
    const r = (x.querySelector('.face') || x).getBoundingClientRect(), box = x.getBoundingClientRect(), baixo = box.top < innerHeight * .3;
    const b = el('div', 'fala ' + (cls || '') + (baixo ? ' baixo' : ''), esc(texto)); b.dataset.de = i;
    document.body.appendChild(b);
    const cx = r.left + r.width / 2, w = b.offsetWidth / 2, left = prende(cx, w + 6, innerWidth - w - 6);
    b.style.left = left + 'px'; b.style.top = (baixo ? box.bottom + 12 : box.top - 12) + 'px';
    b.style.setProperty('--cauda', prende(cx - left + w, 16, w * 2 - 16) + 'px');
    setTimeout(() => b.remove(), 2000);
  });
}
function fala(i, texto, cls) { texto = texto.replace(/!+$/, '!'); emit({ ev: 'fala', i, texto, cls }); showFala(i, texto, cls); }

/* ---------- janelinha do que está acontecendo ---------- */
const ICONE = { atk: '⚔', hurt: '💥', dmg: '👊', kill: '💀', good: '✨', warn: '⚠', ink: '💧', scene: '🎬', boss: '👹', borrao: '🖤', turn: '▶', round: '🔄', big: '🎞️', sealed: '✉️' };
let feedAberta = null;   // null = sozinha: fecha quando há monstros demais para a tela do celular
try { feedAberta = { s: true, n: false }[localStorage.getItem('sm_janelinha')]; if (feedAberta === undefined) feedAberta = null; } catch (e) { }
function feedVisivel() { return feedAberta !== null ? feedAberta : !(CEL() && (G.boss ? G.stage.length >= 3 : G.stage.length >= 5)); }
function renderFeed() {
  const f = $('#feed'), on = feedVisivel();
  f.className = on ? 'on' : ''; $('#center').classList.toggle('comfeed', on);
  f.innerHTML = '';
  const b = el('button', 'fbt', on ? '<span>Acontecendo</span><i>✕</i>' : '💬'); b.title = on ? 'Fechar a janelinha' : 'Ver o que está acontecendo';
  b.addEventListener('click', () => { feedAberta = !on; try { localStorage.setItem('sm_janelinha', on ? 'n' : 's'); } catch (e) { } render(); });
  f.appendChild(b);
  if (!on) return;
  const a = G.aim, m = a && G.stage.concat(G.boss ? [G.boss] : []).find(e => e.uid === a.uid);
  if (m) f.appendChild(el('div', 'fagora', '<b>' + esc(enemyName(m)) + '</b><span>ataca ⬇</span><b class="v">🎯 ' + esc(G.heroes[a.hero].name) + '</b><small>' + esc(a.what || '') + '</small>'));
  else if (G.cur) f.appendChild(el('div', 'fagora vez', '<span>Vez de</span><b>' + esc(G.cur.name) + '</b>' + (G.multiPlayer ? '<small>' + esc(G.cur.player) + '</small>' : '')));
  const l = el('div', 'flista');   // o mais novo em cima
  l.innerHTML = G.log.slice(-12).reverse().map((e, i) => '<div class="l-' + e.cls + (i ? '' : ' novo') + '"><i>' + (ICONE[e.cls] || '•') + '</i>' + esc(e.msg) + '</div>').join('');
  f.appendChild(l);
}
