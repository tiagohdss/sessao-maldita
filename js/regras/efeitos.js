/* Sessão Maldita — sistema de efeitos: Cenas, efeitos que duram, Cinema Mudo, estrelas, Relógio e Armadilhas */
'use strict';

function effectActive(type) { return G.effects.some(e => e.type === type); }
function noReactions() { return G.stage.some(i => C[i.id].fx.noReactions); }

function expireFor(h) {
  G.effects = G.effects.filter(e => e.owner !== h.i);
  G.stage.forEach(i => { if (i.stunnedBy === h.i) i.stunnedBy = null; });
  if (G.boss && G.boss.stunnedBy === h.i) G.boss.stunnedBy = null;
  if (G.mudo && G.mudo.owner === h.i) { G.mudo = null; log('Fim do Cinema Mudo: podem falar de novo!'); }
  // Encolha (Alice) não expira aqui: segue a carta, vale até o próximo dano que ela receber
  h.cresca = false; h.comame = false; h.usedTurn = {};
}

/* Cinema Mudo: quem falar ganha 1 gota (botão na tela). Chegou a 5? vira Borrão no próximo momento seguro. */
function mudoInk(i) {
  const h = G.heroes[i];
  if (!G.mudo || h.borrao || G.over) return;
  if (mirim('semTinta')) return;
  h.gotas = Math.min(5, h.gotas + 1);
  log(h.name + ' FALOU no Cinema Mudo! +1 gota (' + h.gotas + '/5).', 'ink');
  if (h.gotas >= 5) G.pendingBorrao = true;
  UI.render();
}

async function flushPending() {
  if (!G.pendingBorrao) return;
  G.pendingBorrao = false;
  for (const h of G.heroes) if (!h.borrao && h.gotas >= 5) await becomeBorrao(h);
}

async function resolveScene(id, h) {
  const c = C[id];
  log('Cena: ' + c.name + ' — ' + c.text, 'scene');
  const holders = noReactions() ? [] : freeHeroes().filter(x => x.hand.some(k => C[k].fx.kind === 'rebobinar'));
  const opts = [{ label: holders.length ? 'Não usar: deixar acontecer' : 'Acontece!', value: -1, owner: holders[0] || null }].concat(holders.map(x => ({ label: 'Rebobinar! (' + x.name + ')', value: x.i, style: 'pink', owner: x })));
  const v = await UI.showCard(id, 'CENA!', c.text, opts);
  if (v !== -1 && v !== undefined && v !== null) {
    const x = G.heroes[v];
    discardFromHand(x, x.hand.find(k => C[k].fx.kind === 'rebobinar'));
    UI.fala(x.i, 'Rebobinar!', 'reacao');
    log('REBOBINAR! ' + x.name + ' cancelou a Cena.', 'good');
    G.discard.push(id); return;
  }
  const fx = c.fx;
  switch (fx.kind) {
    case 'heal2': healAll(2); break;
    case 'reveal1': G.discard.push(id); await revealOne(h); return;
    case 'ink1': for (const x of activeHeroes()) await addGota(x, 1, c.name); break;
    case 'noAttack': G.turn.noAttack = { ignore: fx.ignore || null }; break;
    case 'double': G.turn.double = true; break;
    case 'drawAll': await drawAll(c.name); break;
    case 'mudo':
      if (G.opt.mode === 'solo') { log('Cinema Mudo não tem efeito no Modo Solo: revele a próxima carta.'); G.discard.push(id); await revealOne(h); return; }
      G.mudo = { owner: h.i }; break;
    case 'pipocaGratis': for (const x of activeHeroes()) { healHero(x, 1); await removeGota(x, 1); } break;
    case 'telaRasgada': G.turn.tela = true; break;
    case 'amigo': await amigoSecreto(); break;
    case 'batida': for (const e of G.stage.slice()) await damageEnemy(null, e, 2, 'scene'); break;
    case 'bilheteria':
      for (const x of activeHeroes()) {
        const k = await chooseHand(x, 'Bilheteria Arrombada: ' + x.name + ' perde 1 Ação para o Cofre do Don');
        if (k) { removeFromHand(x, k); G.cofre.push(k); log(x.name + ' perdeu ' + cname(k) + ' para o Cofre.', 'warn'); }
      }
      break;
    case 'sirenes': await addStars(1, c.name); G.discard.push(id); await revealOne(h); return;
    case 'oficina': await addStars(-2, c.name); healAll(2); break;
    case 'assalto': await addStars(1, c.name); await drawAll(c.name); break;
  }
  G.discard.push(id);
}

async function amigoSecreto() {
  const list = activeHeroes();
  if (list.length < 2) return;
  const passes = [];
  for (const x of list) {
    if (!x.hand.length) continue;
    const k = await chooseHand(x, 'Amigo Secreto: ' + x.name + ' escolhe 1 Ação para passar ao herói à esquerda');
    if (k) passes.push([x, k]);
  }
  for (const [x, k] of passes) {
    const to = leftOf(x);
    if (!to) continue;
    removeFromHand(x, k); to.hand.push(k);
    log(x.name + ' passou uma Ação para ' + to.name + '.');
  }
}

async function addStars(n, src) {
  if (!feature('cartaz') || !n) return;
  const before = G.stars;
  G.stars = Math.max(0, Math.min(5, G.stars + n));
  if (G.stars !== before) {
    log((n > 0 ? 'Sobe' : 'Desce') + ' ' + Math.abs(G.stars - before) + ' ★ (' + src + '): Cartaz com ' + G.stars + ' ★.' + (n > 0 ? ' UÓÓÓ-UÓÓÓ!' : ''), n > 0 ? 'warn' : 'good');
    UI.render();
  }
}

async function clockAdd(n, src) {
  if (!feature('relogio') || !n) return;
  G.clock = Math.max(0, G.clock + n);
  log('Relógio do Doutor ' + (n > 0 ? 'avança' : 'volta') + ' ' + Math.abs(n) + 'h (' + src + '): ' + G.clock + 'h.' + (n > 0 ? ' TIC-TAC!' : ''), n > 0 ? 'warn' : 'good');
  UI.render();
  if (G.clock >= 12) await fitaWins('O Relógio do Doutor bateu as 12 badaladas!');
}

async function trapMostHp(card) {
  if (G.J < 3 || mirim('semArmadilha')) { log('(Armadilha: só com 3 ou mais jogadores — ninguém é capturado.)'); return; }
  const pool = freeHeroes();
  if (!pool.length) return;
  const x = await mostHpHero('Quem é capturado? (herói com mais ❤)', pool);
  if (!x) return;
  x.trap = { card, dmg: 0, turns: 0 };
  log(x.name + ' foi CAPTURADO na ' + cname(card) + '! TAN-TAN-TAAAN!', 'warn');
  await UI.showCard(card, 'CAPTURADO!', x.name + ' não joga até ser salvo. Os outros heróis podem usar o ataque normal na Armadilha: precisa de ' + (G.J + 1) + ' de dano.');
}
