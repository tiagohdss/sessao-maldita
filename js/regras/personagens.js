/* Sessão Maldita — sistema de personagens: vida, Tinta, desmaio, Borrão e habilidades dos heróis */
'use strict';

function leftOf(h) {
  const n = G.heroes.length;
  for (let k = 1; k < n; k++) {
    const x = G.heroes[(h.i + k) % n];
    if (!x.borrao && x !== h) return x;
  }
  return null;
}

function heroAtkWhy(h) {
  const p = [];
  if (G.dons.coragem === h.i) p.push('+' + (G.donsDouble ? 2 : 1) + ' Dom: Coragem');
  if (h.cresca) p.push('+2 Cresça');
  if (h.comame) p.push('+2 COMA-ME');
  if (effectActive('assobio')) p.push('+1 por golpe (Assobio)');
  return p;
}

async function heroDamage(h, n, opts = {}) {
  if (n <= 0 || h.borrao || h.down) return 0;
  if (effectActive('latido')) { log('Latido Valente: ' + h.name + ' não recebe dano.', 'good'); return 0; }
  if (h.encolha) { h.encolha = false; log('Alice encolheu e ignorou o dano!', 'good'); return 0; }
  if (!opts.skipWindow && await damageWindow(h, n, opts.src || '')) return 0;
  h.hp -= n; h.damagedSince = true;
  UI.flashHero(h.i);
  if (G.sapatos && G.sapatos.active && G.sapatos.holder === h.i && G.sapatos.beats > 0) { G.sapatos.beats = 0; log('Os Sapatos de Prata: a contagem voltou a zero.', 'warn'); }
  log(h.name + ' recebe ' + n + ' de dano' + (opts.src ? ' (' + opts.src + ')' : '') + ': ❤ ' + Math.max(0, h.hp) + '/' + h.hpMax + '.', 'hurt');
  if (h.hp <= 0) await faint(h);
  return n;
}

async function faint(h) {
  if (mirim('desmaio')) {
    h.hp = 0; h.down = true;
    log(h.name + ' desmaiou e deita a carta: pula o próximo turno e levanta com 3 ❤.', 'warn');
    await checkTodosCaidos();
    return;
  }
  G.counters.faint[G.roloIdx] = true;
  h.hp = h.hpMax;
  log(h.name + ' DESMAIOU! Ganha 2 gotas de Tinta e volta com a Vida cheia.', 'warn');
  await UI.toast(h.name + ' desmaiou! +2 gotas');
  await addGota(h, 2, 'desmaio');
}

async function addGota(h, n, src) {
  if (h.borrao || n <= 0) return;
  if (mirim('semTinta')) { log('(Modo Mirim: sem Tinta)'); return; }
  h.gotas = Math.min(5, h.gotas + n);
  log(h.name + ' ganha ' + n + ' gota' + (n > 1 ? 's' : '') + ' de Tinta' + (src ? ' (' + src + ')' : '') + ': ' + h.gotas + '/5.', 'ink');
  UI.render();
  if (h.gotas >= 5) await becomeBorrao(h);
}

async function removeGota(h, n) {
  if (h.gotas <= 0 || n <= 0) return;
  h.gotas = Math.max(0, h.gotas - n);
  log(h.name + ' tira ' + n + ' gota' + (n > 1 ? 's' : '') + ': ' + h.gotas + '/5.', 'good');
  if (h.borrao && h.gotas <= 3) unBorrao(h, h.hpMax, 'volta a ser herói');
  UI.render();
}

function unBorrao(h, hp, why) {
  h.borrao = false; h.hp = hp; h.hand = []; h.encolha = false;
  log(h.name + ' ' + why + '! Volta com ' + hp + ' ❤ e sem cartas (compra no próximo turno).', 'good');
}

async function becomeBorrao(h) {
  h.borrao = true; h.gotas = 5; h.trap = null; h.down = false;
  while (h.hand.length) G.actDiscard.push(h.hand.pop());
  G.counters.borrao[G.roloIdx] = true;
  if (G.cur === h) G.turn.endNow = true;
  log(h.name + ' VIROU UM BORRÃO! Agora joga pela Fita.', 'borrao');
  UI.render();
  if (G.sapatos && G.sapatos.holder === h.i) {
    const pool = activeHeroes();
    if (pool.length) {
      const nh = pool.slice().sort((a, b) => b.hp - a.hp)[0];
      G.sapatos.holder = nh.i; G.sapatos.beats = 0;
      log('Os Sapatos de Prata passam para ' + nh.name + ' (contagem zerada).');
    }
  }
  if (!G.sealedRead.borrao) await readSelada('borrao');
  else await UI.showCard(h.card, 'VIROU BORRÃO!', h.name + ' (' + h.player + ') agora joga pela Fita. No turno dele: revele e escolha quem os monstros atacam.', null, true);
  await checkFitaWin();
}

function healHero(h, n) {
  if (h.borrao || n <= 0) return;
  const before = h.hp;
  h.hp = Math.min(h.hpMax, h.hp + n);
  if (h.down && h.hp > 0) h.down = false;
  if (h.hp > before) log(h.name + ' cura ' + (h.hp - before) + ' ❤ (' + h.hp + '/' + h.hpMax + ').', 'good');
}

function healAll(n) { activeHeroes().forEach(h => healHero(h, n)); }

async function borraoTurn(h) {
  log('Turno do BORRÃO ' + heroLabel(h), 'borrao');
  await UI.turnBanner(h);
  await revealPhase(h);
  const victims = freeHeroes().filter(x => !x.down);
  if (!victims.length) return;
  const v = victims.length === 1 ? victims[0] : await chooseHero(victims, h.player + ' (Borrão): escolha o herói que vai levar o Susto! Muhahaha!');
  if (!v) return;
  G.turn.phase = 'susto';
  await susto(v);
  await flushPending();
}

async function peekTop(h, n, label) {
  if (G.boss) return;
  const rolo = curRolo();
  const cards = rolo.slice(0, Math.min(n, rolo.length - 1)); // nunca espia o chefão
  if (!cards.length) return;
  for (const id of cards) {
    const idx = rolo.indexOf(id);
    if (idx < 0 || idx >= rolo.length - 1) continue;
    const v = await choose(label + ': ' + h.name + ' espia o Rolo', [
      { label: 'Deixar no lugar', value: 'keep' },
      { label: 'Mandar para o fundo', value: 'bottom', style: 'warn' },
    ], 'A carta "' + cname(id) + '" está no Rolo. O fundo é logo acima do chefão.', [id]);
    if (v === 'bottom') { rolo.splice(idx, 1); rolo.splice(rolo.length - 1, 0, id); log(h.name + ' mandou uma carta para o fundo do Rolo.'); }
  }
}

async function reorderTop(h) {
  if (G.boss) return;
  const rolo = curRolo();
  if (rolo.length < 3) {
    if (rolo.length === 2) await choose('OUVIDO FINO (Lady Brie)', [{ label: 'OK', value: 1 }], 'A próxima carta é "' + cname(rolo[0]) + '" (depois só o chefão).', [rolo[0]]);
    return;
  }
  const a = rolo[0], b = rolo[1];
  const v = await choose('OUVIDO FINO (Lady Brie): escolha a ordem', [
    { label: 'Manter: ' + cname(a) + ' primeiro', value: 'keep' },
    { label: 'Inverter: ' + cname(b) + ' primeiro', value: 'swap', style: 'warn' },
  ], 'As 2 primeiras cartas do Rolo.', [a, b]);
  if (v === 'swap') { rolo[0] = b; rolo[1] = a; log('Lady Brie trocou a ordem das 2 primeiras cartas do Rolo.'); }
}

function abilityOptions(cur) {
  const out = [];
  const add = (h, key, label) => out.push({ hero: h.i, key, label: label + ' (' + h.name + ')' });
  const creatures = G.stage.length > 0;
  for (const h of freeHeroes()) {
    const own = h === cur;
    switch (h.key) {
      case 'pipoca':
        if (own && !h.usedTurn.cantoria) add(h, 'cantoria', 'Cantoria: cure 2');
        if (own && !h.usedGame.refrao) add(h, 'refrao', 'Refrão Final');
        break;
      case 'bolacha': if (own && !h.usedGame.latido) add(h, 'latido', 'Latido Valente'); break;
      case 'lili': if (own && !h.usedGame.facho && creatures) add(h, 'facho', 'Facho de Luz (4)'); break;
      case 'corda': if (own && !h.usedGame.mola) add(h, 'mola', 'Mola Solta (+3 ataques)'); break;
      case 'fosforo':
        if (own && !h.usedTurn.incendiar && creatures) add(h, 'incendiar', 'Incendiar');
        if (own && !h.usedGame.labareda && G.boss) add(h, 'labareda', 'Labareda (6 no chefão)');
        break;
      case 'nina':
        if (own && !h.usedTurn.amarrar && G.stage.some(i => i.stunnedBy === null)) add(h, 'amarrar', 'Amarrar');
        if (own && !h.usedGame.nocego && G.boss) add(h, 'nocego', 'Nó Cego');
        break;
      case 'dorothy':
        if (own && !h.usedTurn.toto && creatures) add(h, 'toto', 'Totó (1 de dano)');
        if (own && !h.usedGame.vento) add(h, 'vento', 'Vento do Ciclone');
        break;
      case 'alice':
        if (own && !h.usedTurn.cresce) add(h, 'cresce', 'Crescer ou Encolher');
        if (own && !h.usedGame.baralho && creatures) add(h, 'baralho', 'Não Passam de um Baralho!');
        break;
      case 'brie': if (own && !h.usedGame.cancao) add(h, 'cancao', 'Canção de Ninar'); break;
      case 'cheddar': if (own && !h.usedGame.tambor && (creatures || G.boss)) add(h, 'tambor', 'Tambor Cheio'); break;
      case 'trevo': if (own && !h.usedGame.tudo) add(h, 'tudo', 'Tudo ou Nada (compre 3)'); break;
      case 'faisca':
        if (own && !h.usedTurn.pe && activeHeroes().some(x => x.gotas > 0)) add(h, 'pe', 'Pé na Tábua (tire 1 gota)');
        if (own && !h.usedGame.carro && G.heroes.some(x => x.borrao)) add(h, 'carro', 'Carro de Fuga (salva Borrão)');
        break;
      case 'fiapo':
        if (!h.usedRound.pe && G.stars > 0) add(h, 'fiapoPe', 'Pé na Tábua (−1 ★)');
        if (own && !h.usedGame.fuga) add(h, 'fuga', 'Fuga Épica');
        break;
      case 'tintinha':
        if (own && !h.usedTurn.limpeza && activeHeroes().some(x => x.gotas > 0)) add(h, 'limpeza', 'Limpeza (tire 1 gota)');
        if (own && !h.usedGame.super && G.heroes.some(x => x.borrao)) add(h, 'super', 'Super Borracha (salva Borrão)');
        break;
    }
    if (own && G.dons.coracao === h.i && !h.usedTurn.coracao) add(h, 'coracao', 'Dom Coração: cure ' + (G.donsDouble ? 4 : 2));
  }
  return out;
}

// o nome do poder sai do herói num balão
const GRITO = { cantoria: 'Cantoria!', refrao: 'Refrão Final!', guarda: 'Guarda-Costas!', latido: 'Latido Valente!', facho: 'Facho de Luz!', mola: 'Mola Solta!', incendiar: 'Incendiar!', labareda: 'Labareda!', amarrar: 'Amarrar!', nocego: 'Nó Cego!',
  toto: 'Pega, Totó!', vento: 'Vento do Ciclone!', cancao: 'Canção de Ninar!', baralho: 'Não passam de um baralho!', rajada: 'Rajada!', tambor: 'Tambor Cheio!', tudo: 'Tudo ou Nada!', pe: 'Pé na Tábua!', fiapoPe: 'Pé na Tábua!', carro: 'Carro de Fuga!',
  fuga: 'Fuga Épica!', limpeza: 'Limpeza!', super: 'Super Borracha!', sorte: 'Que sorte!', coracao: 'Dom: Coração!' };
function usou(h, key) { if (GRITO[key]) UI.fala(h.i, GRITO[key], 'poder'); }

async function useAbility(h, key, cur) {
  switch (key) {
    case 'cantoria': { const x = await chooseHero(activeHeroes(), 'Cantoria: quem cura 2 ❤?', true); if (!x) return; h.usedTurn.cantoria = true; usou(h, key); log('Pipoca canta!'); ajuda(h, x); healHero(x, 2); break; }
    case 'refrao': h.usedGame.refrao = true; usou(h, key); log('REFRÃO FINAL! Todos curam 2 e tiram 1 gota.', 'good'); for (const x of activeHeroes()) { healHero(x, 2); await removeGota(x, 1); } break;
    case 'latido': h.usedGame.latido = true; usou(h, key); G.effects.push({ type: 'latido', owner: h.i }); log('LATIDO VALENTE! Ninguém recebe dano até o próximo turno do ' + h.name + '.', 'good'); break;
    case 'facho': { const e = await chooseEnemy('Facho de Luz: escolha a criatura (4 de dano)', x => x !== G.boss); if (!e) return; h.usedGame.facho = true; usou(h, key); await damageEnemy(h, e, 4, 'ability'); break; }
    case 'mola': h.usedGame.mola = true; usou(h, key); G.turn.attacksLeft += 3; log('MOLA SOLTA! +3 ataques neste turno.', 'good'); break;
    case 'incendiar': h.usedTurn.incendiar = true; usou(h, key); log('INCENDIAR! 1 de dano em todas as criaturas.'); for (const e of G.stage.slice()) await damageEnemy(h, e, 1, 'ability'); break;
    case 'labareda': h.usedGame.labareda = true; usou(h, key); log('LABAREDA!'); await damageEnemy(h, G.boss, 6, 'ability'); break;
    case 'amarrar': { const e = await chooseEnemy('Amarrar: qual criatura não ataca?', x => x !== G.boss && x.stunnedBy === null); if (!e) return; h.usedTurn.amarrar = true; usou(h, key); e.stunnedBy = h.i; log(h.name + ' amarrou ' + enemyName(e) + '.', 'good'); break; }
    case 'nocego': h.usedGame.nocego = true; usou(h, key); G.boss.stunnedBy = h.i; log('NÓ CEGO! O chefão não ataca até o próximo turno de ' + h.name + '.', 'good'); break;
    case 'toto': { const e = await chooseEnemy('Totó: qual criatura leva 1 de dano?', x => x !== G.boss); if (!e) return; h.usedTurn.toto = true; usou(h, key); log('Au au! O Totó morde!'); await damageEnemy(h, e, 1, 'ability'); break; }
    case 'vento': case 'cancao': h.usedGame[key] = true; usou(h, key); G.effects.push({ type: 'calm', owner: h.i }); log((key === 'vento' ? 'VENTO DO CICLONE' : 'CANÇÃO DE NINAR') + '! As criaturas não atacam até o próximo turno de ' + h.name + '.', 'good'); break;
    case 'cresce': {
      const v = await choose('Alice: Crescer ou Encolher?', [{ label: 'CRESÇA (+2 no ataque neste turno)', value: 'c' }, { label: 'ENCOLHA (ignora o próximo dano, mesmo no próximo turno)', value: 'e' }, { label: 'Cancelar', value: null, style: 'ghost' }]);
      if (!v) return; h.usedTurn.cresce = true; usou(h, key);
      if (v === 'c') { h.cresca = true; UI.fala(h.i, 'Cresça!', 'poder'); log('Alice CRESCEU! +2 no ataque neste turno.', 'good'); }
      else { h.encolha = true; UI.fala(h.i, 'Encolha!', 'poder'); log('Alice ENCOLHEU: o próximo dano que ela receber vira 0.', 'good'); }
      break;
    }
    case 'baralho': {
      h.usedGame.baralho = true; usou(h, key); log('NÃO PASSAM DE UM BARALHO!', 'good');
      for (const e of G.stage.filter(x => x.hp <= 3)) await creatureDefeated(e, h);
      break;
    }
    case 'tambor': h.usedGame.tambor = true; usou(h, key); log('TAMBOR CHEIO!'); for (const e of G.stage.slice()) await damageEnemy(h, e, 2, 'ability'); if (G.boss) await damageEnemy(h, G.boss, 2, 'ability'); break;
    case 'tudo': h.usedGame.tudo = true; usou(h, key); log('TUDO OU NADA!'); drawActions(h, 3, false); break;
    case 'pe': case 'limpeza': { const x = await chooseHero(activeHeroes().filter(y => y.gotas > 0), 'De quem tirar 1 gota?', true); if (!x) return; h.usedTurn[key] = true; usou(h, key); ajuda(h, x); await removeGota(x, 1); break; }
    case 'carro': case 'super': {
      const x = await chooseHero(G.heroes.filter(y => y.borrao), 'Qual Borrão volta ao jogo?', true); if (!x) return;
      h.usedGame[key] = true; usou(h, key); x.gotas = 0; ajuda(h, x);
      unBorrao(x, key === 'carro' ? x.hpMax : Math.min(3, x.hpMax), key === 'carro' ? 'foi salvo pelo Carro de Fuga' : 'foi limpo pela Super Borracha');
      break;
    }
    case 'fiapoPe': h.usedRound.pe = true; usou(h, key); await addStars(-1, 'Pé na Tábua'); break;
    case 'fuga': h.usedGame.fuga = true; usou(h, key); log('FUGA ÉPICA!', 'good'); await addStars(-G.stars, 'Fuga Épica'); for (const e of G.stage.slice()) await damageEnemy(h, e, 2, 'ability'); break;
    case 'coracao': { const x = await chooseHero(activeHeroes(), 'Dom Coração: quem cura?', true); if (!x) return; h.usedTurn.coracao = true; usou(h, key); ajuda(h, x); healHero(x, G.donsDouble ? 4 : 2); break; }
  }
}
