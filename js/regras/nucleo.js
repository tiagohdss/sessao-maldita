/* Sessão Maldita — núcleo: estado da partida (G) e ferramentas que todos os sistemas usam */
'use strict';

class GameOver extends Error { constructor(win, title, text, card) { super('gameover'); this.win = win; this.title = title; this.text = text; this.card = card; } }
let G = null;
let UIDN = 1;
const sleep = (ms) => window.SPEED === 0 ? Promise.resolve() : new Promise(r => setTimeout(r, ms * (window.SPEED || 1)));
function log(msg, cls) { G.log.push({ msg, cls: cls || '' }); UI.render(); }
function ask(spec) { return UI.ask(spec); }
function heroLabel(h) { return h.name + (G.multiPlayer ? ' (' + h.player + ')' : ''); }
function activeHeroes() { return G.heroes.filter(h => !h.borrao); }
function freeHeroes() { return G.heroes.filter(h => !h.borrao && !h.trap); }
function curRolo() { return G.rolos[G.roloIdx] || []; }
function cname(id) { return C[id].name; }
function enemyName(e) { return C[e.id].name; }
function feature(f) { return !!(G.film.features && G.film.features[f]); }
function mirim(k) { return !!(G.opt.mirim && G.opt.mirim[k]); }
function isEnemyAlive(e) { return e && (e === G.boss || G.stage.includes(e)); }

// owner = herói dono da decisão (online, só o jogador dele clica). Sem owner: o herói do turno.
async function choose(title, options, text, cards, owner) {
  return ask({ title, text, options, cards, owner });
}

async function chooseHero(list, title, cancel, text) {
  if (!list.length) return null;
  const r = await ask({ title, text, pick: { kind: 'hero', filter: h => list.includes(h) }, options: cancel ? [{ label: 'Cancelar', value: null, style: 'ghost' }] : [] });
  return r && r.hero ? r.hero : null;
}

async function chooseEnemy(title, filter, cancel = true, text) {
  const any = G.stage.some(filter) || (G.boss && filter(G.boss));
  if (!any) { await UI.toast('Não há alvo válido para isso.'); return null; }
  const r = await ask({ title, text, pick: { kind: 'enemy', filter }, options: cancel ? [{ label: 'Cancelar', value: null, style: 'ghost' }] : [] });
  return r && r.enemy ? r.enemy : null;
}

async function chooseHand(hero, title, filter, cancel, text) {
  filter = filter || (() => true);
  const list = hero.hand.filter(filter);
  if (!list.length) return null;
  const r = await ask({ title, text, owner: hero, pick: { kind: 'hand', hero, filter }, options: cancel ? [{ label: 'Cancelar', value: null, style: 'ghost' }] : [] });
  return r && r.card ? r.card : null;
}

async function mostHpHero(title, pool) {
  pool = pool || freeHeroes();
  if (!pool.length) return null;
  const max = Math.max(...pool.map(h => h.hp));
  const tied = pool.filter(h => h.hp === max);
  if (tied.length === 1) return tied[0];
  return chooseHero(tied, title + ' (empate: o grupo escolhe)');
}
