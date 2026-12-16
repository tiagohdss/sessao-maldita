/* Sessão Maldita — tela: perguntas do jogo e quem pode clicar */
'use strict';

/* ---------------- pedido de decisão ---------------- */
function perguntar(spec) {
  return new Promise(res => { pending = { spec, resolve: res }; P = promptView(spec); render(); });
}
// transforma o pedido (que tem funções) em dados simples, para desenhar aqui e nos outros PCs
function promptView(spec) {
  const ownerH = spec.owner === undefined ? G.cur : spec.owner;
  const ownerName = ownerH ? ownerH.player : null;
  const v = { seq: ++seq, title: spec.title || '', text: spec.text || '', cards: spec.cards || [],
    options: (spec.options || []).map(o => ({ label: o.label, style: o.style || '', kind: (o.value && o.value.type) || '', card: (o.value && o.value.card) || null, hero: o.value && (o.value.a ? o.value.a.hero : o.value.hero), abil: (o.value && o.value.a && o.value.a.key) || null, owner: o.owner !== undefined ? (o.owner ? o.owner.player : null) : ownerName })),
    owner: ownerName, vote: spec.vote || null, restrict: restrictOn(),
    pickEnemy: [], pickHero: [], pickHand: null, playable: null, hint: null, who: null };
  const p = spec.pick;
  if (p) {
    if (p.kind === 'enemy') v.pickEnemy = G.stage.concat(G.boss ? [G.boss] : []).filter(p.filter).map(e => e.uid);
    v.pickHero = G.heroes.filter(h => (p.kind === 'hero' && p.filter(h)) || (p.heroFilter && p.heroFilter(h))).map(h => h.i);
    if (p.kind === 'hand') v.pickHand = { hero: p.hero.i, cards: p.hero.hand.filter(p.filter) };
    v.hint = { hero: '👆 Clique num herói da mesa.', enemy: '👆 Clique num monstro.' + (p.heroFilter && v.pickHero.length ? ' Ou num herói preso, para resgatá-lo.' : ''), hand: '👇 Clique numa carta de ' + (p.hero ? p.hero.name : '') + '.' }[p.kind];
  }
  if (spec.main) v.playable = { hero: spec.main.hero.i, cards: spec.main.playable.slice() };
  if (ownerName && G.multiPlayer) v.who = ownerName;
  return v;
}

/* ---------------- quem pode clicar ---------------- */
// online e com a trava ligada, cada jogador só decide pelos próprios heróis
function restrictOn() { return NET.role === 'host' && !!(G && G.opt && G.opt.restrict); }
function hostName() { return (G && G.opt && G.opt.hostName) || ''; }
function connectedNames() { return NET.conns.filter(c => c.open).map(c => (c.metadata && c.metadata.name) || ''); }
// "me" = nome de quem clicou; isHost = o clique veio do PC do anfitrião
function allowed(owner, me, isHost) {
  if (!owner) return true;
  if (owner === me) return true;
  if (isHost && !connectedNames().includes(owner)) return true;   // dono não está conectado: o anfitrião cobre
  return false;
}
// posso clicar nesta coisa, aqui neste PC?
function canMe(owner, restrict) {
  if (isClient() && G && G.over) return false;   // fim de jogo: só o anfitrião reinicia ou volta ao menu
  if (restrict === undefined) restrict = !!(P && P.restrict);
  if (!restrict) return true;
  if (isClient()) return !owner || owner === NET.myName;
  return allowed(owner, hostName(), true);
}

// um clique em qualquer PC vira uma "ação"; o anfitrião é quem confere e aplica
function act(a) {
  if (isClient()) { if (NET.conn && NET.conn.open) NET.conn.send({ type: 'act', a }); return; }
  handleAct(a, null);
}
function handleAct(a, from) {
  const isHost = from === null;
  if (!isHost && G && G.over) return;
  const me = isHost ? hostName() : from;
  const ok = (owner) => !restrictOn() || allowed(owner, me, isHost);
  if (a.t === 'mudo') { if (G) mudoInk(a.i); return; }
  if (a.t === 'modal') {
    if (MOD && MOD.M.seq === a.s) { const b = MOD.M.buttons[a.i]; if (b && !b.local && MOD.M.todos) confirmarLeitura(me); else if (b && ok(b.owner)) closeSynced(a.i); }
    return;
  }
  if (!pending || !P || a.s !== P.seq) return;          // clique atrasado: ignora
  const spec = pending.spec;
  if (a.t === 'opt') { const o = (spec.options || [])[a.i]; if (o && ok(P.options[a.i].owner)) resolve(o.value); return; }
  if (!ok(P.owner)) return;
  if (a.t === 'enemy' && P.pickEnemy.includes(a.uid)) resolve({ enemy: G.stage.concat(G.boss ? [G.boss] : []).find(e => e.uid === a.uid) });
  else if (a.t === 'hero' && P.pickHero.includes(a.i)) resolve({ hero: G.heroes[a.i] });
  else if (a.t === 'hand' && P.pickHand && P.pickHand.cards.includes(a.card)) resolve({ card: a.card });
  else if (a.t === 'play' && P.playable && P.playable.cards.includes(a.card)) resolve({ type: 'play', card: a.card });
}
