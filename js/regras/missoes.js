/* Sessão Maldita — sistema de missões e carta-prêmio */
'use strict';

function missionAt(rolo) { return G.missions.find(m => m.rolo === rolo + 1); }
function setMission(m, ok) { m.status = ok ? 'cumprida' : 'falhou'; log('Missão "' + cname(m.id) + '": ' + (ok ? 'CUMPRIDA!' : 'falhou.'), ok ? 'good' : 'warn'); }
async function eachMinusGota() { for (const x of activeHeroes()) await removeGota(x, 1); }

function shuffleSpecialIntoDeck() {
  if (!G.special) return;
  G.deck.push(G.special); G.deck = shuffle(G.deck);
  log(cname(G.special) + ' foi embaralhada no monte de Ações: ainda pode aparecer.');
  G.special = null;
}

async function giveSpecial(to, groupChooses) {
  if (!G.special) return;
  let x = to;
  if (groupChooses || !x || x.borrao) x = await chooseHero(activeHeroes(), 'Qual herói pega ' + cname(G.special) + '?', false);
  if (!x) return;
  x.hand.push(G.special);
  log(x.name + ' pega ' + cname(G.special) + '!', 'good');
  await UI.showCard(G.special, 'PRÊMIO DA MISSÃO!', x.name + ' pega ' + cname(G.special) + '.');
  G.special = null;
}

async function missionsOnFall(r, h) {
  const m = missionAt(r);
  if (!m || m.status !== 'ativa') return;
  const k = G.counters.kills[r];
  switch (m.id) {
    case 'oz-38': setMission(m, k >= 4); if (m.status === 'cumprida') G.specialPending = true; else shuffleSpecialIntoDeck(); break;
    case 'ap-38': setMission(m, k >= 4); if (m.status === 'cumprida') await drawAll(); break;
    case 'csl-39': setMission(m, k >= 4); if (m.status === 'cumprida') await eachMinusGota(); break;
    case 'sh-38': setMission(m, k >= 4); if (m.status === 'cumprida') await clockAdd(-2, 'Missão'); break;
    case 'oz-39': case 'sh-39': setMission(m, !G.counters.borrao[1]); if (m.status === 'cumprida') await eachMinusGota(); break;
    case 'oz-40': setMission(m, activeHeroes().every(x => x.hp >= 3)); if (m.status === 'cumprida') await drawAll(); break;
    case 'ap-39': setMission(m, activeHeroes().every(x => x.hp >= 3)); if (m.status === 'cumprida') await eachMinusGota(); break;
    case 'ni-30': setMission(m, !G.counters.faint[0]); if (m.status === 'cumprida') { await eachMinusGota(); await drawAll(); } break;
    case 'ni-31': setMission(m, G.counters.twoInTurn); if (m.status === 'cumprida') await drawAll(); break;
    case 'csl-38': setMission(m, G.stars <= 2); if (m.status === 'cumprida') await drawAll(); break;
  }
}

async function missionsOnAppear(revealer) {
  if (G.filmKey === 'oz' && G.roloIdx === 1 && G.specialPending) { G.specialPending = false; await giveSpecial(revealer, false); }
  const m = missionAt(G.roloIdx);
  if (!m || m.status !== 'ativa' || m.key !== 'noBorraoUntilBoss') return;
  setMission(m, !G.counters.borrao[2]);
  if (m.id === 'ni-32') {
    if (m.status === 'cumprida' && G.boss) { G.boss.hp = Math.max(1, G.boss.hp - 5); log('As renas acordaram: o Krampus entra com 5 de Vida a menos (❤ ' + G.boss.hp + ').', 'good'); }
    return;
  }
  if (m.status === 'cumprida') await giveSpecial(revealer, m.id === 'sh-40');
  else shuffleSpecialIntoDeck();
}
