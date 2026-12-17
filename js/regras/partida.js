/* Sessão Maldita — gerenciamento de partidas: preparação, rodadas, turnos, Rolos e fim de jogo */
'use strict';

function newGame(cfg) {
  const film = FILMS[cfg.film];
  const opt = cfg;
  G = {
    filmKey: cfg.film, film, opt, J: cfg.seats.length,
    multiPlayer: cfg.mode !== 'solo',
    heroes: [], rolos: [[], [], []], roloIdx: 0, sobras: [], discard: [], deck: [], actDiscard: [],
    stage: [], boss: null, effects: [], hpBonus: 0, stars: 0, clock: 0, cofre: [],
    sapatos: null, dons: { coragem: null, coracao: null, cerebro: null }, donsDouble: false, lastAct: false,
    missions: [], counters: { kills: [0, 0, 0], faint: [false, false, false], borrao: [false, false, false], twoInTurn: false },
    special: film.specialAction || null, specialPending: false,
    sealedRead: {}, round: 1, turnIdx: 0, turnNo: 0, turn: {}, duplaUsed: false, attackedBy: {},
    mudo: null, log: [], over: false,
  };
  G.seladas = typeof film.seladas === 'function' ? film.seladas(opt) : film.seladas;
  // heróis
  cfg.seats.forEach((s, i) => {
    const c = C[s.hero];
    G.heroes.push({
      i, player: s.player, card: s.hero, key: c.key, name: c.name, hpMax: c.hp, hp: c.hp, atk: c.atk,
      gotas: 0, borrao: false, hand: [], usedTurn: {}, usedRound: {}, usedGame: {},
      trap: null, down: false, encolha: false, cresca: false, comame: false, damagedSince: false,
    });
  });
  // fita e rolos
  const fita = shuffle(film.fita(opt));
  const per = TABLE.rolo[G.J];
  const bosses = film.bosses(opt);
  for (let r = 0; r < 3; r++) { G.rolos[r] = fita.splice(0, per); G.rolos[r].push(bosses[r]); }
  G.sobras = fita;
  G.bossesOut = ['base-07', 'base-08', 'base-09'].filter(b => (cfg.film === 'base' || cfg.film === 'rp') && !bosses.includes(b));
  // ações
  G.deck = shuffle(film.actions.slice());
  const start = opt.diff === 'primeira' ? 3 : opt.diff === 'pesadelo' ? 1 : 2;
  for (let k = 0; k < start; k++) G.heroes.forEach(h => { if (G.deck.length) h.hand.push(G.deck.pop()); });
  // missões
  (film.missions || []).forEach(id => G.missions.push({ id, rolo: C[id].rolo, key: C[id].key, status: 'ativa' }));
  // extras
  if (feature('cartaz')) G.stars = G.J >= 4 ? 2 : 0;
  if (feature('relogio')) G.clock = { 2: 0, 3: 0, 4: 2, 5: 4, 6: 6 }[G.J];
  if (feature('sapatos')) {
    let holder = G.heroes.find(h => h.key === 'dorothy');
    if (!holder) holder = G.heroes.slice().sort((a, b) => b.hpMax - a.hpMax)[0];
    G.sapatos = { holder: holder.i, beats: 0, active: false };
  }
}

async function runGame() {
  try {
    await UI.story();
    log('A sessão vai começar! Filme: ' + G.film.name + '.', 'big');
    if (G.sapatos) log('Os Sapatos de Prata estão com ' + G.heroes[G.sapatos.holder].name + '.');
    while (true) {
      for (G.turnIdx = 0; G.turnIdx < G.heroes.length; G.turnIdx++) {
        if (G.turnIdx === 0) await roundStart();
        await takeTurn(G.heroes[G.turnIdx]);
      }
      await roundEnd();
      G.round++;
    }
  } catch (e) {
    if (e instanceof GameOver) { G.over = true; UI.render(); await UI.endScreen(e); }
    else { console.error(e); UI.fatal(e); }
  }
}

async function roundStart() {
  G.heroes.forEach(h => { h.usedRound = {}; });
  G.duplaUsed = false; G.attackedBy = {};
  log('Rodada ' + G.round, 'round');
  const b = G.boss;
  if (b && b.f2 && C[b.id].f2.sobras) {
    if (!G.sobras.length) { log('As Sobras acabaram: nada acontece.'); return; }
    const id = G.sobras.shift();
    log(enemyName(b) + ' puxa uma carta das Sobras: ' + cname(id) + '.', 'warn');
    await UI.showCard(id, 'DAS SOBRAS!', C[id].type === 'creature' ? 'A criatura entra no Palco.' : 'Cena descartada sem efeito.');
    if (C[id].type === 'creature') await creatureEnters(id, null, { noReveal: true });
    else G.discard.push(id);
  }
}

async function roundEnd() {
  if (feature('relogio')) {
    await clockAdd(1, 'Fim da rodada');
  }
}

async function takeTurn(h) {
  G.turnNo++;
  G.turn = { hero: h, noAttack: null, double: false, tela: false, kills: 0, endNow: false, num: G.turnNo, attacksLeft: 0, actionsLeft: 0 };
  G.cur = h;
  expireFor(h);
  UI.render();
  if (h.borrao) { await borraoTurn(h); return; }
  if (h.down) { // Modo Mirim
    log(h.name + ' estava deitado e pula este turno. Levanta com 3 ❤.');
    h.down = false; h.hp = Math.min(3, h.hpMax); await sleep(600); return;
  }
  if (h.trap) {
    if (h.trap.turns >= 3) {
      log(h.name + ' se soltou sozinho da ' + cname(h.trap.card) + ', mas recebe 2 de dano.', 'warn');
      h.trap = null; await heroDamage(h, 2, { src: 'Armadilha' });
      if (h.borrao) return;
    } else {
      h.trap.turns++;
      log(h.name + ' está preso na ' + cname(h.trap.card) + ' e não joga (' + h.trap.turns + '/3).', 'warn');
      await UI.toast(h.name + ' está preso! Turno pulado.'); return;
    }
  }
  log('Turno de ' + heroLabel(h), 'turn');
  await UI.turnBanner(h);
  await startOfTurn(h);
  await flushPending();
  if (h.borrao) return;
  await revealPhase(h);
  await flushPending();
  if (h.borrao) return;
  G.turn.phase = 'susto';
  await susto(h);
  await flushPending();
  if (h.borrao || G.turn.endNow) return;
  await reagir(h);
  await flushPending();
  if (h.borrao) return;
  await comprar(h);
  await endTurnDiscard(h);
  await flushPending();
}

async function startOfTurn(h) {
  G.turn.phase = 'inicio';
  if (feature('cartaz') && G.stars >= 5) {
    log('★★★★★ A cidade inteira está atrás de vocês: ' + h.name + ' recebe 1 de dano.', 'warn');
    await heroDamage(h, 1, { src: '5 estrelas' });
    if (h.borrao) return;
  }
  if (G.sapatos && G.sapatos.active && G.sapatos.holder === h.i) {
    if (!h.damagedSince) {
      G.sapatos.beats++;
      log('TÁ! ' + h.name + ' bate os calcanhares dos Sapatos de Prata (' + G.sapatos.beats + '/3).', 'good');
      await UI.toast('TÁ! Batida ' + G.sapatos.beats + ' de 3');
      if (G.sapatos.beats >= 3) {
        throw new GameOver(true, 'OS SAPATOS DE PRATA!', '3 batidas! Todos voltam para casa. VITÓRIA!', 'oz-12');
      }
    }
  }
  h.damagedSince = false;
  if (h.key === 'lili') await peekTop(h, 1, 'ILUMINAR (Lili Lanterna)');
  if (G.dons.cerebro === h.i) await peekTop(h, G.donsDouble ? 2 : 1, 'DOM CÉREBRO');
  if (h.key === 'brie') await reorderTop(h);
}

async function revealPhase(h) {
  G.turn.phase = 'revele';
  if (G.boss) { log('Há um chefão no Palco: ninguém revela cartas.'); return; }
  const n = TABLE.reveal[G.J];
  for (let k = 0; k < n; k++) {
    if (G.boss || h.borrao && !G.cur.borrao) break;
    await revealOne(h);
  }
}

async function revealOne(h) {
  if (G.boss) return;
  const rolo = curRolo();
  if (!rolo.length) return;
  let id = rolo.shift();
  UI.render();
  if (h && !h.borrao && h.key === 'trevo' && !h.usedTurn.sorte && C[id].type !== 'boss' && rolo.length >= 2) {
    const v = await choose('SORTE GRANDE (Trevo Sortudo)?', [
      { label: 'Ficar com esta carta', value: 'keep' },
      { label: 'Mandar para o fundo e revelar outra', value: 'swap', style: 'warn' },
    ], 'Revelou "' + cname(id) + '". 1x por turno, o Trevo pode mandá-la para o fundo do Rolo e revelar outra.', [id]);
    if (v === 'swap') {
      h.usedTurn.sorte = true; usou(h, 'sorte');
      rolo.splice(rolo.length - 1, 0, id);
      log('Trevo Sortudo mandou ' + cname(id) + ' para o fundo do Rolo.');
      id = rolo.shift();
    }
  }
  const c = C[id];
  if (c.type === 'boss') { await placeBoss(id, h); return; }
  if (c.type === 'scene') { await resolveScene(id, h); return; }
  if (c.type === 'creature') {
    if (await cortaWindow(id)) return;
    await creatureEnters(id, h);
  }
}

async function reagir(h) {
  const t = G.turn;
  t.phase = 'reaja';
  t.attacksLeft = h.key === 'corda' ? 2 : 1;
  t.actionsLeft = h.key === 'corda' ? 2 : 1;
  while (!h.borrao && !t.endNow) {
    const tg = attackTargets(h);
    const canAtk = t.attacksLeft > 0 && !attackBlocked(h) && (tg.enemies.length || tg.traps.length);
    const abil = abilityOptions(h);
    const options = [];
    if (canAtk) options.push({ label: '👊 Atacar (' + attackValue(h) + ')' + (t.attacksLeft > 1 ? ' ×' + t.attacksLeft : ''), value: { type: 'attack' }, style: 'red' });
    abil.forEach(a => options.push({ label: '✨ ' + a.label, value: { type: 'ability', a }, style: 'gold', owner: G.heroes[a.hero] }));
    options.push({ label: 'Terminar e comprar ➜', value: { type: 'end' }, style: 'ghost' });
    let text = 'Você pode atacar, jogar ' + (t.actionsLeft > 0 ? t.actionsLeft + (t.actionsLeft > 1 ? ' Ações' : ' Ação') + ' (clique na carta azul da mão)' : 'nenhuma Ação (já jogou)') + ' e usar habilidades, na ordem que quiser.';
    if (attackBlocked(h)) text = 'Neste turno você NÃO pode dar o ataque normal (Cena). ' + text;
    const r = await ask({ title: h.name + ': REAJA!', text, options, owner: h, main: { hero: h, playable: playableCards(h) } });
    if (!r) continue;
    if (r.type === 'end') break;
    if (r.type === 'attack') await doAttack(h);
    else if (r.type === 'play') await playAction(h, r.card);
    else if (r.type === 'ability') await useAbility(G.heroes[r.a.hero], r.a.key, h);
    await flushPending();
  }
}

async function comprar(h) {
  G.turn.phase = 'compre';
  if (h.hand.length >= 3) { log(h.name + ' já tem 3 cartas: não compra.'); return; }
  drawActions(h, 1, true);
}

async function endTurnDiscard(h) {
  while (h.hand.length > 3) {
    const k = await chooseHand(h, h.name + ': mão com mais de 3 cartas. Descarte até ficar com 3.');
    if (k) discardFromHand(h, k);
  }
}

async function endRolo(h, c, r) {
  const lidas = Object.keys(G.sealedRead).length;
  if (G.stage.length) { log('As criaturas que restavam fogem do Palco.'); G.stage.forEach(i => G.discard.push(i.id)); G.stage = []; }
  await missionsOnFall(r, h); // vale a Vida do momento em que o chefão caiu
  log('Fim do Rolo ' + (r + 1) + '! Todos os heróis curam 2 ❤.', 'big');
  healAll(2);
  if (r === 0) await readSelada('rolo2');
  if (r === 1) await readSelada('fall2');
  if (feature('cofre') && G.cofre.length) await returnCofre(h);
  if (feature('dons')) {
    const dom = r === 0 ? 'coragem' : 'coracao';
    const card = r === 0 ? 'oz-13' : 'oz-14';
    const x = await chooseHero(activeHeroes(), 'Vocês ganharam o ' + cname(card) + '! Qual herói fica com ele?', false, C[card].text);
    if (x) { G.dons[dom] = x.i; log(x.name + ' recebe o ' + cname(card) + '.', 'good'); }
  }
  G.roloIdx++;
  log('Começa o Rolo ' + (G.roloIdx + 1) + '!', 'big');
  if (G.roloIdx === 2) await readSelada('rolo3');
  if (Object.keys(G.sealedRead).length === lidas) { UI.render(); await UI.trocaRolo(); }   // sem Selada nesta troca
  UI.render();
}

async function checkFitaWin() {
  const need = Math.floor(G.J / 2) + 1;
  const n = G.heroes.filter(h => h.borrao).length;
  if (n >= need) await fitaWins('Mais da metade do grupo virou Borrão.');
  await checkTodosCaidos();
}

// regra pedida pelo dono do jogo (só existe com "Desmaio deitado"): sem ninguém de pé, a Fita vence
async function checkTodosCaidos() {
  if (mirim('desmaio') && G.heroes.every(h => h.down || h.borrao)) await fitaWins('Não sobrou nenhum herói de pé.');
}

async function fitaWins(reason) {
  log('A FITA VENCEU! ' + reason, 'borrao');
  const id = G.seladas.fita;
  await UI.showSealed(id);
  throw new GameOver(false, C[id].title, C[id].body + '\n\n' + reason, id);
}
