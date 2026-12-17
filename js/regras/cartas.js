/* Sessão Maldita — sistema de cartas: compra, mão, Ações (azuis), Corta! e Seladas */
'use strict';

function blockAllDraw() { return G.stage.some(i => C[i.id].fx.noDrawAll); }
function blockTurnDraw() { return G.stage.some(i => C[i.id].fx.noDrawTurn); }

function drawActions(h, n, isTurnDraw) {
  if (h.borrao) return 0;
  if (blockAllDraw()) { log('Ninguém compra Ações enquanto ' + cname(G.stage.find(i => C[i.id].fx.noDrawAll).id) + ' estiver no Palco.', 'warn'); return 0; }
  if (isTurnDraw && blockTurnDraw()) { log('Ninguém compra Ações no fim do turno enquanto ' + cname(G.stage.find(i => C[i.id].fx.noDrawTurn).id) + ' estiver no Palco.', 'warn'); return 0; }
  let got = 0;
  for (let k = 0; k < n; k++) {
    if (!G.deck.length) {
      if (!G.actDiscard.length) break;
      G.deck = shuffle(G.actDiscard); G.actDiscard = [];
      log('O monte de Ações foi reembaralhado.');
    }
    h.hand.push(G.deck.pop()); got++;
  }
  if (got) log(h.name + ' compra ' + got + ' Aç' + (got > 1 ? 'ões' : 'ão') + '.');
  return got;
}

async function drawAll(src) { for (const h of activeHeroes()) drawActions(h, 1, false); }
function removeFromHand(h, k) { const i = h.hand.indexOf(k); if (i >= 0) h.hand.splice(i, 1); }
function discardFromHand(h, k) { removeFromHand(h, k); G.actDiscard.push(k); }

async function eachDiscard(title) {
  for (const x of activeHeroes()) {
    if (!x.hand.length) continue;
    const k = await chooseHand(x, title + ' — ' + x.name);
    if (k) { discardFromHand(x, k); log(x.name + ' descartou ' + cname(k) + '.'); }
  }
}

function playableCards(h) {
  if (G.turn.actionsLeft <= 0) return [];
  return h.hand.filter(k => C[k].type === 'action');
}

async function playAction(h, id) {
  if (G.turn.actionsLeft <= 0 || !h.hand.includes(id)) return;
  const ok = await resolveAction(h, id, C[id].fx);
  if (ok) {
    if (h.hand.includes(id)) discardFromHand(h, id);
    G.turn.actionsLeft--;
  }
}

const anyEnemyFilter = (pierce) => e => e === G.boss || pierce || !C[e.id].fx.immuneAction;
const creatureFilter = (pierce) => e => e !== G.boss && (pierce || !C[e.id].fx.immuneAction);

// o herói usa uma carta: o nome dela sai dele num balão
function joga(h, nm, resto, cls) { UI.fala(h.i, nm + '!', 'carta'); log(h.name + ' joga ' + nm + resto, cls); }
// seta verde: um herói ajudando outro
function ajuda(h, x) { if (x !== h) UI.golpe('h' + h.i, 'h' + x.i, 'bom'); }

async function resolveAction(h, id, fx) {
  const nm = cname(id);
  switch (fx.kind) {
    case 'dmg': {
      const e = await chooseEnemy(nm + ': escolha o alvo (' + fx.n + ' de dano)', anyEnemyFilter(fx.pierce));
      if (!e) return false; joga(h, nm, '.'); await damageEnemy(h, e, fx.n, 'action', { pierce: fx.pierce }); return true;
    }
    case 'weak': {
      const e = await chooseEnemy(nm + ': escolha o alvo (3 de dano; 8 em ' + cname(fx.vs) + ')', anyEnemyFilter(false));
      if (!e) return false; joga(h, nm, '!'); await damageEnemy(h, e, e.id === fx.vs ? 8 : 3, 'action'); return true;
    }
    case 'torta': {
      const e = await chooseEnemy(nm + ': escolha o alvo (1 de dano e não ataca)', anyEnemyFilter(false));
      if (!e) return false; joga(h, nm, '!');
      await damageEnemy(h, e, 1, 'action');
      if (isEnemyAlive(e)) { e.stunnedBy = h.i; log(enemyName(e) + ' não ataca até o próximo turno de ' + h.name + '.'); }
      return true;
    }
    case 'banana': {
      const e = await chooseEnemy(nm + ': escolha a criatura (2 de dano e não ataca)', creatureFilter(false));
      if (!e) return false; joga(h, nm, '!');
      await damageEnemy(h, e, 2, 'action');
      if (isEnemyAlive(e)) { e.stunnedBy = h.i; log(enemyName(e) + ' escorregou e não ataca até o próximo turno de ' + h.name + '.'); }
      return true;
    }
    case 'buraco': case 'chapeu': {
      const e = await chooseEnemy(nm + ': escolha uma criatura com 3 ❤ ou menos', x => x !== G.boss && x.hp <= 3);
      if (!e) return false; joga(h, nm, ': ' + enemyName(e) + ' some do Palco!');
      await creatureDefeated(e, h); return true;
    }
    case 'gota': {
      const list = G.heroes.filter(x => x.gotas > 0);
      const x = await chooseHero(list, nm + ': de quem tirar ' + fx.n + ' gota' + (fx.n > 1 ? 's' : '') + '? (herói ou Borrão)', true);
      if (!x) { if (!list.length) await UI.toast('Ninguém tem gotas de Tinta.'); return false; }
      joga(h, nm, ' em ' + x.name + '.'); ajuda(h, x); await removeGota(x, fx.n); return true;
    }
    case 'draw': joga(h, nm, '.'); removeFromHand(h, id); drawActions(h, fx.n, false); G.actDiscard.push(id); return true;
    case 'healAll': joga(h, nm, '.'); healAll(fx.n); return true;
    case 'heal': {
      const x = await chooseHero(activeHeroes(), nm + ': quem cura ' + fx.n + ' ❤?', true);
      if (!x) return false; joga(h, nm, '.'); ajuda(h, x); healHero(x, fx.n); return true;
    }
    case 'dinamite': {
      joga(h, nm, ': BUM!');
      for (const e of G.stage.slice()) await damageEnemy(h, e, 2, 'action');
      if (G.boss) await damageEnemy(h, G.boss, 2, 'action');
      return true;
    }
    case 'kaboom': case 'carro': {
      joga(h, nm, '!');
      for (const e of G.stage.slice()) await damageEnemy(h, e, 2, 'action');
      if (fx.kind === 'carro') await addStars(1, nm);
      return true;
    }
    case 'assobio': G.effects.push({ type: 'assobio', owner: h.i }); UI.fala(h.i, nm + '!', 'carta'); log(h.name + ' joga Assobio Corajoso: todos causam +1 de dano até o próximo turno dele!', 'good'); return true;
    case 'claquete': {
      const e1 = await chooseEnemy(nm + ': 1º alvo (2 de dano)', anyEnemyFilter(false));
      if (!e1) return false;
      joga(h, nm, '!');
      await damageEnemy(h, e1, 2, 'action');
      const f2 = e => e !== e1 && anyEnemyFilter(false)(e);
      if (G.stage.some(f2) || (G.boss && f2(G.boss))) {
        const e2 = await chooseEnemy(nm + ': 2º alvo, diferente (2 de dano)', f2, true);
        if (e2) await damageEnemy(h, e2, 2, 'action');
      }
      return true;
    }
    case 'comame': h.comame = true; UI.fala(h.i, nm + '!', 'carta'); log(h.name + ' come o COMA-ME: +2 em cada ataque neste turno!', 'good'); return true;
    case 'cogumelo': case 'lanche': {
      const opts = fx.kind === 'cogumelo'
        ? [{ label: 'Curar 3 ❤ de um herói', value: 'heal' }, { label: 'Causar 3 de dano', value: 'dmg' }, { label: 'Cancelar', value: null, style: 'ghost' }]
        : [{ label: 'Curar 3 ❤ de um herói', value: 'heal' }, { label: 'Tirar 2 ★ do Cartaz', value: 'star' }, { label: 'Cancelar', value: null, style: 'ghost' }];
      const v = await choose(nm + ': escolha um lado', opts);
      if (!v) return false;
      if (v === 'heal') { const x = await chooseHero(activeHeroes(), 'Quem cura 3 ❤?', true); if (!x) return false; joga(h, nm, '.'); ajuda(h, x); healHero(x, 3); }
      else if (v === 'dmg') { const e = await chooseEnemy(nm + ': alvo (3 de dano)', anyEnemyFilter(false)); if (!e) return false; joga(h, nm, '.'); await damageEnemy(h, e, 3, 'action'); }
      else { joga(h, nm, '.'); await addStars(-2, nm); }
      return true;
    }
    case 'volta': joga(h, nm, '!'); await clockAdd(-2, nm); return true;
    case 'golpe': {
      const e = await chooseEnemy(nm + ': escolha a criatura (2 de dano)', creatureFilter(false));
      if (!e) return false;
      joga(h, nm, '!');
      await damageEnemy(h, e, 2, 'action');
      if (G.cofre.length && !h.borrao) {   // virou Borrão no meio da carta: não recupera nada (a mão dele já foi descartada)
        const v = await choose('Golpe de Mestre: pegue 1 Ação de volta do Cofre', G.cofre.map((k, i) => ({ label: cname(k), value: i + 1 })), '', G.cofre);
        if (v) { const k = G.cofre.splice(v - 1, 1)[0]; discardFromHand(h, id); h.hand.push(k); log(h.name + ' recuperou ' + cname(k) + ' do Cofre.', 'good'); }
      }
      return true;
    }
  }
  return false;
}

async function cortaWindow(id) {
  if (noReactions()) return false;
  const holders = freeHeroes().filter(x => x.hand.some(k => C[k].fx.kind === 'corta'));
  if (!holders.length) return false;
  const opts = holders.map(x => ({ label: 'Corta! (' + x.name + ')', value: x.i, style: 'pink', owner: x }));
  opts.push({ label: 'Não usar: deixar entrar', value: -1, style: 'ghost', owner: holders[0] });
  const v = await ask({ title: 'Criatura revelada: ' + cname(id), options: opts, cards: [id], owner: null, vote: [holders[0].player], text: 'A carta CORTA! manda a criatura para o fundo do Rolo.' });
  if (v === -1 || v === null) return false;
  const x = G.heroes[v];
  discardFromHand(x, x.hand.find(k => C[k].fx.kind === 'corta'));
  const rolo = curRolo();
  rolo.splice(Math.max(0, rolo.length - 1), 0, id);
  UI.fala(x.i, 'Corta!', 'reacao');
  log('CORTA! ' + x.name + ' mandou ' + cname(id) + ' de volta para o fundo do Rolo.', 'good');
  return true;
}

async function readSelada(key, ctx = {}) {
  const id = G.seladas[key];
  if (!id || G.sealedRead[key]) return;
  G.sealedRead[key] = true;
  const c = C[id];
  log('Selada aberta: "' + c.trigger + '" — ' + c.title, 'sealed');
  await UI.showSealed(id);
  for (const op of c.fx) {
    if (op === 'hp1') { G.hpBonus++; log('Até o fim do jogo, toda criatura que entrar tem +1 ❤.'); }
    else if (op === 'drawAll') await drawAll(c.title);
    else if (op === 'star1') await addStars(1, 'Selada');
    else if (op === 'healAll2') healAll(2);
    else if (op === 'lastAct') { G.lastAct = true; }
    else if (op === 'mostHp2') { const x = await mostHpHero('Quem tem mais ❤ leva 2 de dano', freeHeroes()); if (x) await heroDamage(x, 2, { src: c.title }); }
    else if (op.startsWith('trap:')) await trapMostHp(op.slice(5));
    else if (op === 'cerebro') {
      G.donsDouble = true;
      const x = await chooseHero(activeHeroes(), 'Vocês ganharam o Dom: Cérebro! Qual herói fica com ele?', false, C['oz-15'].text);
      if (x) { G.dons.cerebro = x.i; log(x.name + ' recebe o Dom: Cérebro. Até o fim, os Dons valem dobrado!', 'good'); }
    }
    else if (op === 'secret') {
      const sid = G.film.secret;
      const hp = bossHp(C[sid]);
      G.boss = { uid: UIDN++, id: sid, hp, maxHp: hp, f2: false, stunnedBy: null, evadeTurn: -1 };
      log('A CARTA 11 ENTRA: ' + cname(sid) + ' (❤ ' + hp + ')!', 'boss');
      UI.render();
      await UI.showCard(sid, 'CARTA 11: O CHEFÃO SECRETO!', cname(sid) + ' — Vida ' + hp + '. ' + C[sid].f2text);
    }
    else if (op === 'win') throw new GameOver(true, c.title, c.body, id);
    else if (op === 'lose') throw new GameOver(false, c.title, c.body, id);
  }
  UI.render();
}
