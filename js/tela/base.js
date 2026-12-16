/* Sessão Maldita — tela: peças básicas (imagem de carta, prévia, ampliar) e estado da tela */
'use strict';

window.SPEED = 1;

const $ = (s) => document.querySelector(s);
let pending = null;          // { spec, resolve }  (só no anfitrião)
let P = null;                // pedido atual em formato que viaja pela rede
let seq = 0;
const flashes = {};          // chave -> expira em
let logOpen = false;
// rede: 'local' (um PC só), 'host' (anfitrião, roda as regras) ou 'client' (convidado)
const NET = { role: 'local', peer: null, conns: [], code: null, conn: null, myName: '', joinCode: '', left: [], fora: [], advance: false, auto: true, voltas: 0, espera: false };
const isClient = () => NET.role === 'client';

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function cardImg(id, cls, extra) {
  const i = el('img', 'card ' + (cls || ''));
  i.src = C[id].img; i.alt = C[id].name; i.draggable = false;
  i.dataset.card = id;
  hover(i, id, extra);
  return i;
}
// passar o mouse mostra a carta grande, do lado oposto ao do mouse
function hover(e, id, extra) {
  e.addEventListener('mouseenter', (ev) => { if (toque) return; preview(id, extra && extra()); $('#preview').classList.toggle('left', ev.clientX > innerWidth / 2); });
  e.addEventListener('mouseleave', () => preview(null));
  e.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!toque) zoom(id); });
  segurar(e, () => verCarta(id, extra && extra()));
  e.addEventListener('click', () => { if (toque && !e.closest('.pickable, .quick, .playable, .react, .mate, .gh, .seat')) verCarta(id, extra && extra()); });
}
function preview(id, extra) {
  const p = $('#preview');
  if (!id) { p.classList.remove('on'); return; }
  p.innerHTML = '';
  p.appendChild(Object.assign(el('img'), { src: C[id].img }));
  const t = C[id].text || (C[id].type === 'hero' ? HERO_INFO[C[id].key].abil.join('<br>') : '');
  if (t) p.appendChild(el('div', 'ptext', '<b>' + esc(C[id].name) + '</b><br>' + t));
  if (extra) p.appendChild(el('div', '', extra));
  p.classList.add('on');
}
function zoom(id) {
  if (toque) { verCarta(id); return; }
  const m = el('div', 'zoomlayer');
  m.appendChild(Object.assign(el('img'), { src: C[id].img }));
  m.addEventListener('click', () => m.remove());
  document.body.appendChild(m);
}
function resolve(v) { if (!pending) return; const r = pending.resolve; pending = null; P = null; preview(null); r(v); render(); }
