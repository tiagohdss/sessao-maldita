/* Sessão Maldita — sistema de combate: criaturas, Susto, cartas rosas (Reações), ataque e dano nos monstros */
'use strict';

async function creatureEnters(id, revealer, opts = {}) {
  const c = C[id];
  let hp = c.hp;
  const hpWhy = [], atkWhy = [];
  if (G.filmKey === 'sh') { if (G.J >= 4) { hp += 1; hpWhy.push('+1 (4+ jogadores)'); } }
  else if (G.J >= 5) { hp += 1; hpWhy.push('+1 (5-6 jogadores)'); }
  if (G.hpBonus) { hp += G.hpBonus; hpWhy.push('+' + G.hpBonus + ' (Carta Selada)'); }
  if (feature('cartaz') && G.stars >= 3) { hp += 1; hpWhy.push('+1 (★★★)'); }
  let atkB = 0;
  if (c.atk > 0) {
    if (G.filmKey !== 'sh' && G.J >= 4) { atkB += 1; atkWhy.push('+1 (4+ jogadores)'); }
    if (feature('cartaz') && G.stars >= 5) { atkB += 1; atkWhy.push('+1 (★★★★★)'); }
  }
  const inst = { uid: UIDN++, id, hp, maxHp: hp, atkB, hpWhy, atkWhy, stunnedBy: null, fresh: true };
  G.stage.push(inst);
  log(c.name + ' entra no Palco (❤ ' + hp + (c.atk ? ', ataque ' + (c.atk + atkB) : '') + ').', 'enemy');
  UI.render(); await sleep(450); inst.fresh = false;
  const fx = c.fx;
  if (fx.star1) await addStars(1, c.name);
  if (fx.hurtAll1) {
    log(c.name + ': BERRO! Todos os heróis perdem 1 ❤.', 'warn');
    for (const x of activeHeroes()) await heroDamage(x, 1, { src: c.name });
    await sleep(650);
  }
  if (fx.discard1) await eachDiscard(c.name + ': cada herói descarta 1 Ação');
  if (fx.tax) {
    for (const x of activeHeroes()) if (x.hand.length >= 3) {
      const k = await chooseHand(x, c.name + ' (IMPOSTO): ' + x.name + ' perde 1 Ação para o Cofre do Don');
      if (k) { removeFromHand(x, k); G.cofre.push(k); log(x.name + ' perdeu ' + cname(k) + ' para o Cofre.', 'warn'); }
    }
  }
  if (fx.reveal1 && !opts.noReveal) { log(c.name + ': revele mais 1 carta!'); await revealOne(revealer); }
}

function enemyStats(e) {
  const c = C[e.id];
  const isBoss = e === G.boss;
  const out = { hp: e.maxHp, hpPrinted: isBoss ? c.heart : c.hp, hpWhy: [], atk: null, atkPrinted: c.atk, atkWhy: [], atkLabel: null };
  if (isBoss) {
    out.hpWhy.push(bossHpWhy(c) + ' = ' + e.maxHp);
    const star4 = feature('cartaz') && G.stars >= 4 ? 1 : 0;
    if (c.secret) { out.atk = 3 + star4; out.atkPrinted = 3; out.atkWhy.push('3 em você e ' + (2 + star4) + ' no herói à esquerda'); }
    else {
      out.atk = (e.f2 && c.f2.atk ? c.f2.atk : c.atk) + star4;
      if (e.f2 && c.f2.atk) out.atkWhy.push(c.atk + ' → ' + c.f2.atk + ' (Fase 2)');
      if (e.f2 && c.f2.twice) out.atkWhy.push('ataca 2 vezes (Fase 2)');
      if (e.f2 && c.f2.left) out.atkWhy.push('também ataca o herói à esquerda (Fase 2)');
    }
    if (star4) out.atkWhy.push('+1 (★★★★)');
  } else {
    if (e.hpWhy && e.hpWhy.length) out.hpWhy.push(c.hp + ' ' + e.hpWhy.join(' ') + ' = ' + e.maxHp);
    if (c.fx.ink) out.atkLabel = '💧';
    else if (c.fx.steal) out.atkLabel = '✋';
    else if (c.atk > 0) {
      out.atk = creatureAtk(e);
      const parts = (e.atkWhy || []).slice();
      const aura = G.stage.find(o => o !== e && C[o.id].fx.buffOthers);
      if (aura) parts.push('+1 (' + cname(aura.id) + ')');
      if (G.turn && G.turn.tela) parts.push('+1 (Tela Rasgada)');
      if (parts.length) out.atkWhy.push(c.atk + ' ' + parts.join(' ') + ' = ' + out.atk);
      if (G.turn && G.turn.double) out.atkWhy.push('ataca 2 vezes neste turno');
    } else out.atk = 0;
  }
  return out;
}

function creatureAtk(inst) {
  const c = C[inst.id];
  if (c.atk === 0) return 0;
  let a = c.atk + inst.atkB;
  if (G.stage.some(o => o !== inst && C[o.id].fx.buffOthers)) a += 1;
  if (G.turn.tela) a += 1;
  return a;
}

async function susto(target) {
  G.turn.phase = 'susto';
  if (!G.stage.length && !G.boss) return;
  log('SUSTO! Os monstros atacam ' + target.name + '.', 'warn');
  await sleep(300);
  for (const inst of G.stage.slice()) {
    if (target.borrao) return;
    if (!G.stage.includes(inst)) continue;
    const c = C[inst.id];
    if (inst.stunnedBy !== null) { log(c.name + ' está amarrado e não ataca.'); continue; }
    if (effectActive('calm')) { log(c.name + ' não ataca (efeito de calmaria).'); continue; }
    const times = G.turn.double ? 2 : 1;
    for (let t = 0; t < times; t++) {
      if (!G.stage.includes(inst) || target.borrao) break;
      await creatureAttack(inst, target);
    }
  }
  if (G.boss && !target.borrao) await bossAttack(target);
}

async function creatureAttack(inst, you) {
  const c = C[inst.id];
  if (c.fx.heal1 && inst.hp < inst.maxHp) { inst.hp++; log(c.name + ' cura 1 ❤ antes de atacar.'); }
  let victim = you;
  if (c.fx.lowest) {
    const pool = activeHeroes().filter(h => !h.down);
    const min = Math.min(...pool.map(h => h.hp));
    const tied = pool.filter(h => h.hp === min);
    victim = tied.length === 1 ? tied[0] : await chooseHero(tied, c.name + ' mira o herói com menos Vida (empate: quem revelou escolhe)');
  }
  const dmg = creatureAtk(inst);
  if (c.fx.ink) await attackEvent({ attacker: inst, victim, kind: 'ink', cancel: !c.fx.inkNoCancel });
  else if (c.fx.steal) await attackEvent({ attacker: inst, victim, kind: 'steal', dmg });
  else await attackEvent({ attacker: inst, victim, kind: 'dmg', dmg, wound: { ink: c.fx.inkWound, discard: c.fx.discardWound } });
  if (c.fx.double && G.stage.includes(inst)) {
    const left = leftOf(you);
    if (left && left !== victim) await attackEvent({ attacker: inst, victim: left, kind: 'dmg', dmg, wound: {} });
  }
}

async function attackEvent(ev) {
  const { attacker } = ev;
  let victim = ev.victim;
  if (!victim || victim.borrao || !isEnemyAlive(attacker)) return;
  if (ev.kind === 'steal' && !victim.hand.length) ev.kind = 'dmg'; // sem Ação na mão: leva o dano
  const kind = ev.kind;
  const an = enemyName(attacker);
  if (victim.down) { log(an + ' ignora ' + victim.name + ', que está deitado.'); return; }
  const what = kind === 'ink' ? '1 gota de Tinta' : kind === 'steal' ? 'roubar 1 Ação' : ev.dmg + ' de dano';
  // primeiro o monstro só MIRA; o golpe (e o dano) vem depois que todos decidirem sobre as cartas rosas
  log(an + ' vai atacar ' + victim.name + ' (' + what + ').', 'atk');
  G.aim = { uid: attacker.uid, hero: victim.i, what };
  UI.aimEnemy(attacker.uid); UI.render(); await sleep(700);   // tempo de ver a seta e o alvo
  const semGolpe = () => { G.aim = null; UI.blocked(victim.i); };
  if (kind === 'dmg' && effectActive('latido')) { semGolpe(); log('Latido Valente: ninguém recebe dano!', 'good'); return; }
  if (kind === 'dmg' && victim.encolha) { victim.encolha = false; semGolpe(); log('Alice encolheu e ignorou o dano!', 'good'); return; }
  const res = await reactionWindow(ev);
  if (res.cancel) {
    semGolpe(); UI.render(); await sleep(650);
    if (res.pisc && isEnemyAlive(attacker)) await damageEnemy(res.by, attacker, 2, 'action');
    return;
  }
  if (res.redirect) { victim = res.redirect; G.aim = { uid: attacker.uid, hero: victim.i, what }; UI.render(); await sleep(600); }
  G.aim = null;
  UI.golpe('e' + attacker.uid, 'h' + victim.i);
  UI.flashEnemy(attacker.uid); UI.render(); await sleep(250);
  if (kind === 'ink') { await addGota(victim, 1, an); return; }
  if (kind === 'steal' && victim.hand.length) {
    const k = await chooseHand(victim, an + ' rouba: ' + victim.name + ' escolhe 1 Ação para o Cofre do Don');
    if (k) { removeFromHand(victim, k); G.cofre.push(k); log(an + ' roubou ' + cname(k) + ' para o Cofre!', 'warn'); }
    return;
  }
  const taken = await heroDamage(victim, ev.dmg, { src: an, skipWindow: !res.redirect });
  if (taken > 0) await sleep(650);   // o número do dano some antes do próximo ataque
  if (taken > 0 && ev.wound) {
    if (ev.wound.ink) { log(an + ' mancha ' + victim.name + ' de Tinta!'); await addGota(victim, 1, an); }
    if (ev.wound.discard && victim.hand.length && !victim.borrao) {
      const k = await chooseHand(victim, an + ': ' + victim.name + ' descarta 1 Ação');
      if (k) discardFromHand(victim, k);
    }
    if (ev.wound.steal && victim.hand.length && !victim.borrao) {
      const k = await chooseHand(victim, an + ': ' + victim.name + ' perde 1 Ação para o Cofre do Don');
      if (k) { removeFromHand(victim, k); G.cofre.push(k); log(victim.name + ' perdeu ' + cname(k) + ' para o Cofre.', 'warn'); }
    }
  }
}

/* Quem tem a carta (ou o Guarda-Costas) decide se usa. O ataque só segue quando alguém usar
   ou quando TODOS os que podem reagir disserem que não: ninguém decide pela carta do outro. */
async function askHolders(title, opts, victim, text) {
  const skip = G.turn.skipReact = G.turn.skipReact || {};   // "não usar neste turno"
  const passed = {};
  const more = G.stage.length + (G.boss ? 1 : 0) > 1;
  while (true) {
    const left = opts.filter(o => !passed[o.owner.player] && !skip[o.owner.player]);
    if (!left.length) return null;
    const holders = [];
    left.forEach(o => { if (!holders.some(h => h.player === o.owner.player)) holders.push(o.owner); });
    const list = left.slice();
    holders.forEach(h => {
      const who = G.multiPlayer ? ' (' + h.name + ')' : '';
      if (more) list.push({ label: 'Não usar neste turno' + who, value: { none: true, pass: h.player, turn: true }, style: 'ghost', owner: h });
      list.push({ label: (h.player === victim.player ? 'Receber o ataque' : 'Não usar agora') + who, value: { none: true, pass: h.player }, style: 'ghost', owner: h });
    });
    const v = await ask({ title, options: list, owner: null, vote: holders.map(h => h.player), text: text || '' });
    if (!v) continue;
    if (!v.none) return v;
    (v.turn ? skip : passed)[v.pass] = true;
    if (G.multiPlayer) log(v.pass + ' preferiu não reagir.');
  }
}

async function reactionWindow(ev) {
  const { victim, kind } = ev;
  const opts = [];
  const canCards = !noReactions() && !(kind === 'ink' && ev.cancel === false);
  if (canCards) {
    for (const x of freeHeroes()) {
      for (const k of x.hand) {
        const fx = C[k].fx;
        if (C[k].type !== 'reaction') continue;
        let ok = false;
        if (fx.kind === 'piscadinha' || (fx.kind === 'cancel' && fx.when === 'attacked')) ok = x === victim;
        else if (fx.kind === 'cancel' && fx.when === 'damage') ok = x === victim && (kind !== 'steal' || !victim.hand.length);
        else if (fx.kind === 'cancel' && fx.when === 'anyAttacked') ok = true;
        if (ok) opts.push({ label: cname(k) + ' (' + x.name + ')', value: { card: k, hero: x.i }, style: 'pink', owner: x });
      }
    }
  }
  if (kind === 'dmg') {
    const bol = freeHeroes().find(x => x.key === 'bolacha' && x !== victim && !x.down && !x.usedRound.guarda);   // caído (Desmaio deitado) não protege ninguém
    if (bol) opts.push({ label: 'Guarda-Costas (' + bol.name + ' recebe o dano)', value: { guard: bol.i }, style: 'gold', owner: bol });
  }
  if (!opts.length) return {};
  const what = kind === 'ink' ? '1 gota de Tinta' : kind === 'steal' ? 'roubo de 1 Ação' : ev.dmg + ' de dano';
  const fica = victim.hp - ev.dmg;
  const aviso = 'Ainda não bateu.' + (kind === 'dmg' ? ' Se receber: ❤ ' + victim.hp + ' → ' + (fica > 0 ? fica : 'desmaia') : '');
  const v = await askHolders(enemyName(ev.attacker) + ' vai atacar ' + victim.name + ': ' + what, opts, victim, aviso);
  if (!v) return {};
  if (v.guard !== undefined) {
    const bol = G.heroes[v.guard]; bol.usedRound.guarda = true;
    usou(bol, 'guarda'); ajuda(bol, victim);
    log('GUARDA-COSTAS! ' + bol.name + ' entra na frente e recebe o dano.', 'good');
    return { redirect: bol };
  }
  const x = G.heroes[v.hero];
  const card = C[v.card];
  discardFromHand(x, v.card);
  UI.fala(x.i, card.name + '!', 'reacao');
  log(x.name + ' joga ' + card.name + ': ataque cancelado!', 'good');
  if (card.fx.star) await addStars(card.fx.star, card.name);
  return { cancel: true, pisc: card.fx.kind === 'piscadinha', by: x };
}

async function damageWindow(hero, n, src) {
  if (noReactions()) return false;
  const k = hero.hand.find(id => C[id].fx.kind === 'cancel' && C[id].fx.when === 'damage');
  if (!k) return false;
  const v = await choose(hero.name + ' vai receber ' + n + ' de dano (' + src + ')', [
    { label: 'Jogar ' + cname(k), value: 'y', style: 'pink' }, { label: 'Receber o dano', value: 'n', style: 'ghost' }], '', null, hero);
  if (v !== 'y') return false;
  discardFromHand(hero, k);
  UI.fala(hero.i, cname(k) + '!', 'reacao');
  log(hero.name + ' joga ' + cname(k) + ' e não recebe nada.', 'good');
  if (C[k].fx.star) await addStars(C[k].fx.star, cname(k));
  return true;
}

function attackBlocked(h) {
  const na = G.turn.noAttack;
  return !!(na && na.ignore !== h.key);
}

function attackTargets(h) {
  const taunt = G.stage.filter(i => C[i.id].fx.taunt);
  let enemies;
  if (taunt.length) enemies = taunt;
  else enemies = G.stage.filter(i => !C[i.id].fx.immuneAttack).concat(G.boss ? [G.boss] : []);
  const traps = G.heroes.filter(x => x.trap && x !== h);
  return { enemies, traps };
}

function attackValue(h) {
  let d = h.atk;
  if (G.dons.coragem === h.i) d += G.donsDouble ? 2 : 1;
  if (h.cresca) d += 2;
  if (h.comame) d += 2;
  return d;
}

async function doAttack(h) {
  const t = G.turn;
  const tg = attackTargets(h);
  const taunt = G.stage.some(i => C[i.id].fx.taunt);
  const r = await ask({
    title: h.name + ' ataca: escolha o alvo', text: taunt ? 'GRUDE: com a Múmia no Palco, os ataques normais só podem ir nela.' : 'Clique num monstro' + (tg.traps.length ? ' ou numa Armadilha para resgatar um herói' : '') + '.',
    pick: { kind: 'enemy', filter: e => tg.enemies.includes(e), heroFilter: x => tg.traps.includes(x) },
    options: [{ label: 'Cancelar', value: null, style: 'ghost' }],
  });
  if (!r || (!r.enemy && !r.hero)) return;
  t.attacksLeft--;
  UI.fala(h.i, r.hero ? 'Vou te soltar!' : 'Ataque!', 'ataque');
  let dmg = attackValue(h);
  if (r.hero) {
    const x = r.hero;
    if (effectActive('assobio')) dmg += 1;
    x.trap.dmg += dmg; ajuda(h, x);
    const need = G.J + 1;
    log(h.name + ' ataca a ' + cname(x.trap.card) + ' para resgatar ' + x.name + ' (' + Math.min(x.trap.dmg, need) + '/' + need + ').', 'good');
    if (x.trap.dmg >= need) { log(x.name + ' foi RESGATADO!', 'good'); x.trap = null; await UI.toast(x.name + ' está livre!'); }
    return;
  }
  const e = r.enemy;
  if (feature('dupla') && !G.duplaUsed) {
    const s = G.attackedBy[e.uid] || [];
    if (s.some(i => i !== h.i)) {
      dmg += 1; G.duplaUsed = true;
      const other = G.heroes[s.find(i => i !== h.i)];
      log('PODER EM DUPLA! ' + other.name.toUpperCase() + '-' + h.name.toUpperCase() + '... POW! (+1)', 'good');
      await UI.toast(other.name + '-' + h.name + '... POW!');
    }
  }
  (G.attackedBy[e.uid] = G.attackedBy[e.uid] || []).push(h.i);
  if (h.key === 'cheddar' && !h.usedTurn.rajada && e !== G.boss && dmg >= 2) {
    const others = tg.enemies.filter(x => x !== e && x !== G.boss);
    if (others.length) {
      const v = await choose('RAJADA (Big Cheddar)? Dividir o dano entre 2 criaturas', [{ label: 'Não, tudo em ' + enemyName(e), value: 0, style: 'ghost' }].concat(
        Array.from({ length: dmg - 1 }, (_, k) => ({ label: (dmg - 1 - k) + ' em ' + enemyName(e) + ' + ' + (k + 1) + ' em outra', value: k + 1 }))), '');
      if (v) {
        const e2 = await chooseEnemy('Rajada: escolha a 2ª criatura', x => others.includes(x), false);
        if (e2) {
          h.usedTurn.rajada = true; usou(h, 'rajada');
          await damageEnemy(h, e, dmg - v, 'attack');
          await damageEnemy(h, e2, v, 'attack');
          return;
        }
      }
    }
  }
  await damageEnemy(h, e, dmg, 'attack');
}

async function damageEnemy(h, e, n, kind, opts = {}) {
  if (!isEnemyAlive(e) || n <= 0) return 0;
  const isBoss = e === G.boss;
  const c = C[e.id];
  if (!isBoss) {
    if (kind === 'attack' && c.fx.immuneAttack) { log(c.name + ': ataques normais não o ferem.'); return 0; }
    if (kind === 'action' && c.fx.immuneAction && !opts.pierce) { log(c.name + ': Ações não o ferem.'); return 0; }
  } else if (kind === 'attack' && e.f2 && c.f2.evade && e.evadeTurn !== G.turnNo) {
    e.evadeTurn = G.turnNo;
    log(c.name + ' some no ar: o 1º ataque deste turno ERROU!', 'warn');
    await UI.toast('Errou! ' + c.name + ' sumiu.');
    return 0;
  }
  if (isBoss && kind === 'attack') e.evadeTurn = G.turnNo; // já houve o 1º ataque deste turno
  let dmg = n;
  if (h && effectActive('assobio')) dmg += 1;
  if (isBoss && c.protect && G.cofre.length >= 4) { dmg = Math.max(0, dmg - 1); log('PROTEÇÃO do Don (Cofre com ' + G.cofre.length + '): −1 de dano.'); }
  if (dmg <= 0) return 0;
  if (h) UI.golpe('h' + h.i, 'e' + e.uid, 'heroi');
  e.hp -= dmg;
  UI.flashEnemy(e.uid, true);
  log((h ? h.name : 'A Cena') + ' causa ' + dmg + ' de dano em ' + c.name + ' (❤ ' + Math.max(0, e.hp) + ').', 'dmg');
  if (!isBoss && kind === 'attack' && c.fx.thorns && h) { log(c.name + ' revida!'); await heroDamage(h, 1, { src: c.name }); }
  if (e.hp <= 0) {
    if (isBoss) await bossDefeated(h);
    else await creatureDefeated(e, h);
  } else if (isBoss) await checkF2();
  return dmg;
}

async function creatureDefeated(inst, h) {
  const i = G.stage.indexOf(inst);
  if (i < 0) return;
  G.stage.splice(i, 1); G.discard.push(inst.id);
  const c = C[inst.id];
  log(c.name + ' foi derrotado!', 'kill');
  if (h) {
    G.counters.kills[G.roloIdx]++;
    G.turn.kills = (G.turn.kills || 0) + 1;
    if (G.roloIdx === 1 && G.turn.kills >= 2) G.counters.twoInTurn = true;
  }
  UI.render();
  if (c.fx.deathBurn && h) { log(c.name + ' explode em quem a derrotou!'); await heroDamage(h, 1, { src: c.name }); }
  if (G.lastAct && h && !h.borrao) await removeGota(h, 1);
}
