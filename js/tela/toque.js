/* Sessão Maldita — tela: celular e toque.
   No PC o mouse mostra a carta grande ao passar por cima. No toque não existe "passar por cima", então:
   tocar numa carta abre ela grande, com o botão da ação; segurar o dedo só mostra. */
'use strict';

let toque = false;      // o último uso foi com o dedo?
let engole = false;     // o dedo ficou segurando: o clique que vem depois não vale
let segura = null, dedo = [0, 0];

/* ---------- em que tela estou ---------- */
const DEITADO = matchMedia('(max-height: 500px) and (min-width: 501px)'), ESTREITO = matchMedia('(max-width: 900px)');
const CEL = () => DEITADO.matches || ESTREITO.matches;
function ajustaTela() {
  const c = document.body.classList;
  c.toggle('cel', CEL()); c.toggle('cel-d', DEITADO.matches); c.toggle('cel-p', CEL() && !DEITADO.matches); c.toggle('cel-b', CEL() && !DEITADO.matches && innerHeight <= 640);   // cel-b = em pé e baixinho
}
ajustaTela(); window.addEventListener('resize', ajustaTela);

/* ---------- dedo ---------- */
document.addEventListener('pointerdown', ev => { toque = ev.pointerType !== 'mouse'; engole = false; dedo = [ev.clientX, ev.clientY]; if (toque) preview(null); telaAcesa(); }, true);
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => clearTimeout(segura), true));
document.addEventListener('pointermove', ev => { if (Math.hypot(ev.clientX - dedo[0], ev.clientY - dedo[1]) > 12) clearTimeout(segura); }, true);
document.addEventListener('click', ev => { if (engole) { engole = false; ev.stopPropagation(); ev.preventDefault(); } }, true);
function segurar(e, f) {   // segurar o dedo em cima de alguma coisa
  e.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse') return; clearTimeout(segura); segura = setTimeout(() => { engole = true; f(); }, 380); });
}

/* ---------- carta grande, com o botão da ação ---------- */
function folha(id, html, rotulo, acao) {
  document.querySelectorAll('.folha').forEach(x => x.remove());
  const m = el('div', 'zoomlayer folha'), box = el('div', 'ftxt', html || ''), s = P && P.seq;
  if (id) m.appendChild(Object.assign(el('img'), { src: C[id].img }));
  const b = el('div', 'pbtns');
  if (acao) {
    const go = el('button', 'btn gold', rotulo);
    go.addEventListener('click', () => { if (!P || P.seq !== s) showToast('A mesa mudou. Toque de novo.', 1500); else acao(); });
    b.appendChild(go);
  }
  b.appendChild(el('button', 'btn ghost', 'Fechar')); box.appendChild(b); m.appendChild(box);
  m.addEventListener('click', () => m.remove());
  document.body.appendChild(m); return m;
}
function verCarta(id, extra, rotulo, acao) {
  const c = C[id], t = c.type === 'hero' ? HERO_INFO[c.key].abil.map(esc).join('<br>') : c.text || '';
  if (c.f2text && !t.includes(c.f2text)) extra = '<p>🔥 Fase 2 (metade da Vida): ' + esc(c.f2text) + '</p>' + (extra || '');
  return folha(id, '<b>' + esc(c.name) + '</b>' + (t ? '<p>' + t + '</p>' : '') + (extra || ''), rotulo, acao);
}
// com o mouse faz na hora; com o dedo mostra a carta antes, para ninguém jogar sem querer
function tocar(id, extra, rotulo, acao) { if (toque) verCarta(id, extra && extra(), rotulo, acao); else acao(); }

// um colega: herói, habilidades e as cartas da mão
function verHeroi(h) {
  const av = [...el('div', '', heroBadges(h)).children].map(x => '<div>' + x.textContent + ' ' + esc(x.title) + '</div>').join('');
  const m = folha(null, '<b>' + esc(h.name) + '</b>' + (G.multiPlayer ? ' <small>' + esc(h.player) + '</small>' : '') +
    '<p>' + (h.borrao ? '🖤 Virou Borrão' : '❤ ' + Math.max(0, h.hp) + '/' + h.hpMax + ' · ⚔ ' + attackValue(h)) + ' · 💧 ' + h.gotas + '/5</p>' + av +
    HERO_INFO[h.key].abil.map(t => '<p>' + esc(t) + '</p>').join('') + '<div class="fcartas"></div>');
  const row = m.querySelector('.fcartas');
  if (!h.hand.length) row.textContent = 'Sem cartas na mão.';
  h.hand.forEach(k => { const i = el('img', 'card'); i.src = C[k].img; i.alt = C[k].name; i.addEventListener('click', ev => { ev.stopPropagation(); verCarta(k); }); row.appendChild(i); });
}

/* ---------- celular apaga a tela e derruba a conexão: evita enquanto a partida está aberta ---------- */
let acesa = null;
function telaAcesa() {
  if (!G || acesa || !navigator.wakeLock || document.hidden) return;
  acesa = true; navigator.wakeLock.request('screen').then(w => { acesa = w; w.addEventListener('release', () => { acesa = null; }); }).catch(() => { acesa = null; });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { telaAcesa(); conferirConexao(); } });

/* ---------- pela internet: baixa as cartas da partida antes de aparecerem ---------- */
let baixadas = null;
function baixarCartas() {
  if (!/^http/.test(location.protocol) || !G || baixadas === G.filmKey) return;
  baixadas = G.filmKey;
  const ids = [...new Set((JSON.stringify(snapshot()).match(/"[a-z]+-\d+"/g) || []).map(x => x.slice(1, -1)))].filter(k => C[k]);
  const prox = () => { const k = ids.shift(); if (!k) return; const i = new Image(); i.onload = i.onerror = prox; i.src = C[k].img; };
  for (let n = 0; n < 4; n++) prox();
}