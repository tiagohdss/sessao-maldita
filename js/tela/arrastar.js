/* Sessão Maldita — tela: arrastar até o alvo, com o dedo ou com o mouse.
   Carta azul ou poder → monstro, herói ou mesa (se não tem alvo). Meu herói ou o botão Atacar → monstro.
   Aqui só se escolhe o alvo: quem confere e aplica continua sendo o pedido normal (act + runQuick). */
'use strict';

let arrasto = null;   // { tipo: 'carta'|'ataque'|'poder', k (carta ou chave do poder), op, nome, s, id, x0, y0, on, fant, alvos, alvo }

// onde a carta pode cair: monstros (uid), heróis (posição) ou a mesa inteira. As mesmas condições de resolveAction
function alvosCarta(k) {
  const fx = C[k].fx, r = { en: [], he: [], mesa: false };
  const en = f => { r.en = G.stage.concat(G.boss ? [G.boss] : []).filter(f).map(e => e.uid); };
  const he = l => { r.he = l.map(h => h.i); };
  switch (fx.kind) {
    case 'dmg': en(anyEnemyFilter(fx.pierce)); break;
    case 'weak': case 'torta': case 'claquete': en(anyEnemyFilter(false)); break;
    case 'banana': case 'golpe': en(creatureFilter(false)); break;
    case 'buraco': case 'chapeu': en(e => e !== G.boss && e.hp <= 3); break;
    case 'gota': he(G.heroes.filter(h => h.gotas > 0)); break;
    case 'heal': he(activeHeroes()); break;
    case 'cogumelo': en(anyEnemyFilter(false)); he(activeHeroes()); break;   // monstro = dano, herói = cura
    case 'lanche': he(activeHeroes()); r.mesa = true; break;                 // na mesa: pergunta o lado
    default: r.mesa = true;
  }
  return r;
}
function alvosAtaque() {
  const t = attackTargets(G.heroes[P.playable.hero]);
  return { en: t.enemies.map(e => e.uid), he: t.traps.map(h => h.i), mesa: false };
}

// o mesmo para os poderes: as mesmas condições de useAbility. "direto" = o poder não pergunta o alvo
function alvosPoder(k, dono) {
  const r = { en: [], he: [], mesa: false, direto: false };
  const en = f => { r.en = G.stage.filter(f).map(e => e.uid); };
  const he = l => { r.he = l.map(h => h.i); };
  switch (k) {
    case 'facho': case 'toto': en(() => true); break;
    case 'amarrar': en(e => e.stunnedBy === null); break;
    case 'labareda': case 'nocego': if (G.boss) r.en = [G.boss.uid]; r.direto = true; break;
    case 'cantoria': case 'coracao': he(activeHeroes()); break;
    case 'pe': case 'limpeza': he(activeHeroes().filter(h => h.gotas > 0)); break;
    case 'carro': case 'super': he(G.heroes.filter(h => h.borrao)); break;
    case 'cresce': r.he = [dono]; r.direto = true; break;   // pergunta só crescer ou encolher
    default: r.mesa = true;
  }
  return r;
}

function marcarAlvos() {   // refeito a cada movimento, porque a mesa pode ser redesenhada no meio
  const a = arrasto.alvos;
  document.querySelectorAll('#game .enemy, #game .hero').forEach(x => {
    const ok = x.dataset.uid !== undefined ? a.en.includes(+x.dataset.uid) : a.he.includes(+x.dataset.hero);
    x.classList.toggle('solte', ok); x.classList.toggle('naovale', !ok && x.dataset.uid !== undefined && !a.mesa);
  });
  $('#center').classList.toggle('solte', a.mesa);
}
// o alvo válido mais perto do dedo, com uma folga para não exigir pontaria
function alvoEm(x, y) {
  const a = arrasto.alvos, palco = $('#stage').getBoundingClientRect(); let melhor = null, dist = toque ? 34 : 14;
  document.querySelectorAll('#game .solte[data-uid], #game .solte[data-hero]').forEach(e => {
    const r = e.getBoundingClientRect(), mon = e.dataset.uid !== undefined;
    if (mon && (r.bottom < palco.top || r.top > palco.bottom)) return;   // rolado para fora do Palco
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < dist) { dist = d; melhor = { el: e, uid: mon ? +e.dataset.uid : undefined, hero: mon ? undefined : +e.dataset.hero }; }
  });
  if (!melhor && a.mesa) {
    const c = $('#center'), r = c.getBoundingClientRect();
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) melhor = { el: c, mesa: true };
  }
  return melhor;
}

function comecaArrasto(ev) {
  const a = arrasto; a.on = true; engole = true;   // o clique que vem no fim não vale
  clearTimeout(segura); preview(null);
  a.alvos = a.tipo === 'carta' ? alvosCarta(a.k) : a.tipo === 'poder' ? alvosPoder(a.k, P.options[a.op].hero) : alvosAtaque();
  a.fant = el('div', 'fantasma' + ({ ataque: ' soco', poder: ' magia' }[a.tipo] || ''));
  if (a.tipo === 'carta') a.fant.appendChild(Object.assign(el('img'), { src: C[a.k].img })); else a.fant.textContent = a.tipo === 'poder' ? '✨ ' + a.nome : '👊';
  document.body.appendChild(a.fant); document.body.classList.add('arrastando');
}
function moveArrasto(ev) {
  const a = arrasto;
  a.fant.style.left = ev.clientX + 'px'; a.fant.style.top = ev.clientY + 'px';
  marcarAlvos();
  document.querySelectorAll('.mira').forEach(x => x.classList.remove('mira'));
  a.alvo = alvoEm(ev.clientX, ev.clientY);
  if (a.alvo) a.alvo.el.classList.add('mira');
  a.fant.classList.toggle('certo', !!a.alvo);
}
function fimArrasto() {
  if (arrasto && arrasto.fant) arrasto.fant.remove();
  arrasto = null; document.body.classList.remove('arrastando');
  ['solte', 'naovale', 'mira'].forEach(c => document.querySelectorAll('.' + c).forEach(x => x.classList.remove(c)));
}
const arrastoVale = () => !!(P && P.seq === arrasto.s && P.playable && !document.querySelector('.modal, .folha'));

function soltaArrasto() {
  const a = arrasto, alvo = a.alvo, vale = arrastoVale(), nada = !a.alvos.mesa && !a.alvos.en.length && !a.alvos.he.length;
  fimArrasto();
  if (!vale) return;
  if (!alvo) { if (nada) showToast('Não há alvo válido para isso.', 1500); return; }
  quick = alvo.mesa || a.alvos.direto ? null : { uid: alvo.uid, hero: alvo.hero, s: a.s };
  if (a.tipo === 'poder') { act({ t: 'opt', i: a.op, s: a.s }); return; }
  if (a.tipo === 'ataque') { const i = attackOpt(); if (i >= 0) act({ t: 'opt', i, s: a.s }); else quick = null; return; }
  if (quick && ['cogumelo', 'lanche'].includes(C[a.k].fx.kind)) quick.lado = quick.hero !== undefined ? 'Curar' : 'Causar';
  escolhida = { k: a.k, h: P.playable.hero, s: a.s };
  act({ t: 'play', card: a.k, s: a.s });
}

document.addEventListener('pointerdown', ev => {
  if (arrasto) { if (!ev.isPrimary) fimArrasto(); return; }   // segundo dedo: desiste
  if (!ev.isPrimary || ev.button || !G || !P || !P.playable) return;
  const e = ev.target.closest && ev.target.closest('.arrasta'); if (!e) return;
  const d = e.dataset, k = d.card || d.poder;
  arrasto = { tipo: d.card ? 'carta' : d.poder ? 'poder' : 'ataque', k, op: +d.op, nome: d.nome, s: P.seq, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, on: false };
});
document.addEventListener('pointermove', ev => {
  if (!arrasto || ev.pointerId !== arrasto.id) return;
  if (!arrastoVale()) { fimArrasto(); return; }
  if (!arrasto.on) { if (Math.hypot(ev.clientX - arrasto.x0, ev.clientY - arrasto.y0) < 12) return; comecaArrasto(ev); }
  moveArrasto(ev);
});
document.addEventListener('pointerup', ev => {
  if (!arrasto || ev.pointerId !== arrasto.id) return;
  if (arrasto.on) soltaArrasto(); else fimArrasto();
});
document.addEventListener('pointercancel', () => { if (arrasto) fimArrasto(); });
window.addEventListener('blur', () => { if (arrasto) fimArrasto(); });
