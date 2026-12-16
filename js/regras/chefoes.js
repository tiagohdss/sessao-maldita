/* Sessão Maldita — sistema de chefões: Vida, entrada, ataque, Fase 2 e derrota */
'use strict';

function bossHp(c) {
  let heart = c.heart;
  if (G.filmKey === 'sh') heart += ({ 4: 1, 5: 2, 6: 3 }[G.J] || 0);
  else if (G.J >= 5) heart += 1;
  if (G.opt.diff === 'pesadelo') heart += 1;
  return heart * G.J;
}

/* Explicação dos valores alterados (para a tela) */
function bossHpWhy(c) {
  let heart = c.heart; const extra = [];
  if (G.filmKey === 'sh') { const a = ({ 4: 1, 5: 2, 6: 3 }[G.J] || 0); if (a) { heart += a; extra.push('+' + a + ' por ' + G.J + ' jogadores'); } }
  else if (G.J >= 5) { heart += 1; extra.push('+1 por 5-6 jogadores'); }
  if (G.opt.diff === 'pesadelo') { heart += 1; extra.push('+1 Pesadelo'); }
  return 'coração ' + c.heart + (extra.length ? ' (' + extra.join(', ') + ' = ' + heart + ')' : '') + ' × ' + G.J + ' jogadores';
}

async function placeBoss(id, revealer) {
  const c = C[id];
  let hp = bossHp(c);
  G.boss = { uid: UIDN++, id, hp, maxHp: hp, f2: false, stunnedBy: null, evadeTurn: -1 };
  log('O CHEFÃO CHEGOU: ' + c.name + ' (❤ ' + hp + ')!', 'boss');
  UI.render();
  await UI.showCard(id, c.final ? 'O CHEFÃO FINAL CHEGOU!' : 'O CHEFÃO CHEGOU!', c.name + ' — Vida ' + hp + '. ' + (c.f2text ? 'FASE 2 (metade da Vida): ' + c.f2text : ''));
  if (G.sapatos && id === 'oz-10') {
    G.sapatos.active = true; G.sapatos.beats = 0;
    G.heroes[G.sapatos.holder].damagedSince = false;
    log('Os Sapatos de Prata acordaram! Quem calça bate os calcanhares no início do turno se não levou dano.', 'good');
  }
  if (G.roloIdx === 2) await readSelada('arrive3', { revealer });
  await missionsOnAppear(revealer);
  await checkF2();
}

async function bossAttack(you) {
  const b = G.boss, c = C[b.id];
  if (b.stunnedBy !== null) { log(c.name + ' não ataca neste turno.'); return; }
  const star4 = feature('cartaz') && G.stars >= 4 ? 1 : 0;
  if (c.secret) {
    await attackEvent({ attacker: b, victim: you, kind: 'dmg', dmg: 3 + star4, wound: {} });
    const left = leftOf(you);
    if (left && G.boss === b) await attackEvent({ attacker: b, victim: left, kind: 'dmg', dmg: 2 + star4, wound: {} });
    return;
  }
  const atk = (b.f2 && c.f2.atk ? c.f2.atk : c.atk) + star4;
  const wound = { ink: c.inkWound, steal: b.f2 && c.f2.stealWound };
  await attackEvent({ attacker: b, victim: you, kind: 'dmg', dmg: atk, wound });
  if (G.boss !== b) return;
  if (b.f2 && c.f2.left) { const left = leftOf(you); if (left) await attackEvent({ attacker: b, victim: left, kind: 'dmg', dmg: atk, wound }); }
  if (b.f2 && c.f2.twice && !you.borrao) await attackEvent({ attacker: b, victim: you, kind: 'dmg', dmg: atk, wound });
}

async function checkF2() {
  const b = G.boss;
  if (!b || b.f2) return;
  if (b.hp <= Math.floor(b.maxHp / 2)) {
    b.f2 = true;
    const c = C[b.id];
    log(c.name + ' entrou na FASE 2! ' + (c.f2text || ''), 'boss');
    if (!c.secret) await UI.showCard(b.id, 'FASE 2!', c.f2text || '');
    if (c.f2.starOnce) await addStars(1, c.name);
    if (c.f2.clockOnce) await clockAdd(1, c.name);
    if (c.f2.revealOnce) {
      if (curRolo().length) await revealOne(G.cur && !G.cur.borrao ? G.cur : null);
      else if (G.sobras.length) {
        const id = G.sobras.shift();
        log('Os Macacos Alados trazem uma carta das Sobras: ' + cname(id) + '.', 'warn');
        if (C[id].type === 'creature') await creatureEnters(id, null, { noReveal: true });
        else G.discard.push(id);
      }
    }
  }
}

async function bossDefeated(h) {
  const b = G.boss; const c = C[b.id];
  G.boss = null; G.discard.push(b.id);
  log(c.name + ' FOI DERROTADO' + (h ? ' por ' + h.name : '') + '!', 'big');
  UI.render();
  await UI.showCard(b.id, 'DERROTADO!', c.name + ' caiu!', null, true);
  if (feature('relogio')) await clockAdd(-1, 'Chefão derrotado');
  if (c.secret) { await readSelada('fall11', { hero: h }); return; }
  const r = G.roloIdx;
  if (r < 2) await endRolo(h, c, r);
  else {
    await missionsOnFall(2, h);
    await readSelada('fall3', { hero: h });
  }
}

async function returnCofre(h) {
  log('O Cofre do Don se abre! As Ações voltam para os heróis.', 'good');
  const list = activeHeroes();
  if (!list.length) return;
  let start = h && !h.borrao ? list.indexOf(h) : 0; if (start < 0) start = 0;
  let k = 0;
  while (G.cofre.length) { const x = list[(start + k) % list.length]; x.hand.push(G.cofre.shift()); k++; }
}
