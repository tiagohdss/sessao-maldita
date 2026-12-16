/* Sessão Maldita — tela: heróis, mão e habilidades */
'use strict';

/* ---------- heróis ---------- */
let escolhida = null;   // carta que cliquei e que ainda espera um alvo: fica levantada e iluminada
// carta na mão: clicável quando dá para jogar, escolher ou reagir com ela
function handCard(h, k, i, n, spread) {
  const mine = !!P && canMe(P.owner), s = P && P.seq;
  const pickHand = mine && P.pickHand && P.pickHand.hero === h.i && P.pickHand.cards.includes(k);
  const playable = mine && P.playable && P.playable.hero === h.i && P.playable.cards.includes(k);
  const ro = P ? P.options.findIndex(o => o.card === k && o.hero === h.i && canMe(o.owner)) : -1;
  const im = cardImg(k, 'hc' + (pickHand ? ' pickable' : '') + (playable ? ' playable arrasta' : '') + (ro >= 0 ? ' react' : ''));
  if (escolhida && P && P.playable && P.seq !== escolhida.s) escolhida = null;   // voltou ao turno normal
  if (escolhida && P && mine && P.seq !== escolhida.s && escolhida.k === k && escolhida.h === h.i) im.classList.add('escolhida');
  const mid = i - (n - 1) / 2;
  im.style.setProperty('--rot', mid * spread + 'deg'); im.style.setProperty('--dy', Math.abs(mid) * spread * .9 + 'px');
  const age = Date.now() - (born[h.i + k] || 0);
  if (age < 500) { im.classList.add('deal'); im.style.animationDelay = -age + 'ms'; }
  if (pickHand) im.addEventListener('click', () => tocar(k, null, '👉 Escolher esta carta', () => act({ t: 'hand', card: k, s })));
  else if (playable) im.addEventListener('click', () => tocar(k, null, '▶ Jogar esta carta', () => { escolhida = { k, h: h.i, s }; act({ t: 'play', card: k, s }); }));
  else if (ro >= 0) im.addEventListener('click', ev => { ev.stopPropagation(); tocar(k, null, '🛡 Usar esta carta', () => act({ t: 'opt', i: ro, s })); });
  return im;
}
function heroBadges(h) {
  const b = [];
  if (h.trap) b.push(['⛓ ' + Math.min(h.trap.dmg, G.J + 1) + '/' + (G.J + 1), 'PRESO! Os outros podem atacar a Armadilha para resgatar (turno ' + h.trap.turns + '/3).']);
  if (h.down) b.push(['😵', 'Deitado: pula o próximo turno']);
  if (h.encolha) b.push(['🐁', 'Encolhido: ignora o próximo dano']);
  if (h.cresca) b.push(['🍄', 'Grande: +2 de ataque']);
  if (h.comame) b.push(['🍰', 'COMA-ME: +2 de ataque']);
  if (G.dons.coragem === h.i) b.push(['🦁', 'Dom: Coragem']);
  if (G.dons.coracao === h.i) b.push(['💗', 'Dom: Coração']);
  if (G.dons.cerebro === h.i) b.push(['🧠', 'Dom: Cérebro']);
  if (G.sapatos && G.sapatos.holder === h.i) b.push(['👠', 'Está com os Sapatos de Prata']);
  return b.map(([t, tip]) => '<span title="' + esc(tip) + '">' + t + '</span>').join('');
}
function heroBox(h, big) {
  const pick = !!(P && P.pickHero.includes(h.i)) && canMe(P.owner);
  const mine = NET.role !== 'local' && isMine(h);
  const box = el('div', 'hero ' + (big ? 'eu' : 'mate') + (big && P && P.playable && P.playable.hero === h.i && attackOpt() >= 0 ? ' arrasta' : '') + (mine ? ' meu' : '') + (G.cur === h ? ' current' : '') + (h.borrao ? ' borrao' : '') + (pick ? ' pickable' : '') + (h.trap ? ' trapped' : '') + (h.down ? ' down' : '') + (G.aim && G.aim.hero === h.i ? ' alvo' : ''));
  box.dataset.hero = h.i;
  const f = flashes['h' + h.i];
  if (f && f.t > Date.now()) box.classList.add('hit');
  const id = el('div', 'hid');
  const face = el('div', 'face'); face.style.backgroundImage = 'url("' + C[h.card].img + '")';
  hover(face, h.card, () => '<div class="why">⚔ Ataque ' + attackValue(h) + (heroAtkWhy(h).length ? '<br>' + heroAtkWhy(h).map(esc).join('<br>') : '') + '</div>');
  id.appendChild(face);
  if (!h.borrao) {
    id.appendChild(el('span', 'hv', '<small>❤</small>' + Math.max(0, h.hp)));
    id.appendChild(el('span', 'av' + (attackValue(h) !== h.atk ? ' mod' : ''), '<small>⚔</small>' + attackValue(h)));
  }
  box.appendChild(id);
  const inf = el('div', 'hinf');
  const who = G.multiPlayer ? (NET.role !== 'local' && mine ? 'Você' : h.player) : '';
  inf.innerHTML = '<div class="nm"><b>' + esc(h.name) + '</b>' + (who ? '<small>' + esc(who) + '</small>' : '') + '</div>' +
    (h.borrao ? '<div class="borraotag" title="Joga pela Fita. Tire gotas até ficar com 3 para ele voltar.">🖤 BORRÃO</div>'
      : '<div class="hpbar mine"><i style="width:' + Math.max(0, h.hp) / h.hpMax * 100 + '%"></i><span>' + Math.max(0, h.hp) + '/' + h.hpMax + '</span></div>') +
    '<div class="gotas" title="Tinta: com 5 gotas o herói vira Borrão">' + [0, 1, 2, 3, 4].map(i => '<i class="' + (i < h.gotas ? 'on' : '') + '"></i>').join('') + '</div>';
  const bd = heroBadges(h); if (bd) inf.appendChild(el('div', 'badges', bd));
  box.appendChild(inf);
  if (!big) {
    const fan = el('div', 'fan'); h.hand.forEach((k, i) => fan.appendChild(handCard(h, k, i, h.hand.length, 8)));
    box.appendChild(fan);
  }
  if (pick) { const s = P.seq; box.addEventListener('click', () => act({ t: 'hero', i: h.i, s })); }
  else if (!big) box.addEventListener('click', () => { if (toque || CEL()) verHeroi(h); });   // no celular: ver a mão e as habilidades do colega
  return box;
}
// as 2 habilidades do herói, sempre à vista: [chave da 1ª, chave da 2ª]. Chave nula = vale sempre.
const PODER = { pipoca: ['cantoria', 'refrao'], bolacha: ['guarda', 'latido'], lili: [null, 'facho'], corda: [null, 'mola'], fosforo: ['incendiar', 'labareda'], nina: ['amarrar', 'nocego'], dorothy: ['toto', 'vento'],
  alice: ['cresce', 'baralho'], brie: [null, 'cancao'], cheddar: ['rajada', 'tambor'], trevo: ['sorte', 'tudo'], faisca: ['pe', 'carro'], fiapo: ['pe', 'fuga'], tintinha: ['limpeza', 'super'] };
function abilBox(h) {
  const box = el('div', 'abils' + (h.borrao || h.trap ? ' off' : ''));
  HERO_INFO[h.key].abil.forEach((t, i) => {
    const [, nome, , freq, texto] = t.match(/^([^(:]+?)\s*(\(([^)]+)\))?:\s*(.+)$/), k = PODER[h.key][i];
    const jogo = /jogo/.test(freq || ''), rodada = /rodada/.test(freq || '');
    const usada = !!k && !!(jogo ? h.usedGame : rodada ? h.usedRound : h.usedTurn)[k];
    const st = k === 'guarda' && h.down ? 'caído: não pode usar' : !k ? 'sempre vale' : !usada ? freq : jogo ? 'já usada' : rodada ? 'volta na próxima rodada' : 'volta no seu próximo turno';
    const op = P && k ? P.options.findIndex(x => x.abil === (h.key === 'fiapo' && k === 'pe' ? 'fiapoPe' : k) && x.hero === h.i && canMe(x.owner)) : -1;
    const a = el(op >= 0 ? 'button' : 'div', 'abil' + (usada ? ' usada' : '') + (op >= 0 ? ' pronta' : ''), '<b>' + esc(nome) + '</b> <em>' + (usada ? '✖ ' : '') + esc(st) + '</em><p>' + esc(texto[0].toUpperCase() + texto.slice(1)) + '</p>');
    if (op >= 0 && P.playable) { a.classList.add('arrasta'); Object.assign(a.dataset, { poder: P.options[op].abil, op, nome }); }
    a.title = nome + ': ' + texto + (op >= 0 ? ' — clique para usar' : '');
    const s = P && P.seq, usar = op >= 0 ? () => act({ t: 'opt', i: op, s }) : null;
    a.addEventListener('click', () => { if (toque || (CEL() && !usar)) folha(null, '<b>' + esc(nome) + '</b> <small>' + esc(st) + '</small><p>' + esc(texto) + '</p>', '✨ Usar agora', usar); else if (usar) usar(); });
    box.appendChild(a);
  });
  return box;
}
function renderHeroes() {
  const L = $('#mleft'), T = $('#mtop'), R = $('#mright'), me = $('#me'), hand = $('#hand');
  [L, T, R, me, hand].forEach(x => { x.innerHTML = ''; });
  // os colegas ficam na ordem dos turnos, em sentido horário a partir de mim
  const n = G.heroes.length, mates = [];
  for (let k = 1; k < n; k++) mates.push(G.heroes[(focusI + k) % n]);
  mates.forEach((h, i) => {
    const side = CEL() || mates.length === 1 ? T : i === 0 ? L : i === mates.length - 1 ? R : T;
    side.appendChild(heroBox(h, false));
  });
  const h = G.heroes[focusI];
  me.appendChild(heroBox(h, true));
  h.hand.forEach((k, i) => hand.appendChild(handCard(h, k, i, h.hand.length, 5)));
  if (!h.hand.length) hand.appendChild(el('div', 'nohand', h.borrao ? '🖤 Borrões não têm cartas' : 'Sem cartas na mão'));
  if (CEL()) {   // mão cheia: as cartas se sobrepõem até caber
    const n = h.hand.length, c = hand.querySelector('.hc'), w = c ? c.offsetWidth : 0;
    hand.style.setProperty('--mg', n > 1 ? Math.min(-4, (hand.clientWidth - 14 - n * w) / (n - 1) / 2) + 'px' : '0px');
  }
  const ab = abilBox(h); me.appendChild(ab);   // ocupa o vão entre o herói e a mão
  const x0 = me.firstChild.getBoundingClientRect().right + 8, vao = Math.min(...[...hand.children].map(c => c.offsetLeft + hand.offsetParent.getBoundingClientRect().left)) - x0 - 16;
  ab.style.left = x0 + 'px'; ab.style.width = Math.max(104, Math.min(340, vao)) + 'px';
  ab.classList.toggle('curto', vao < 190);
}
