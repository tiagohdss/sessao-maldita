/* Sessão Maldita — tela: monstros e Palco */
'use strict';

/* ---------- monstros ---------- */
function attackOpt() {   // posição da opção "Atacar", se eu puder usá-la agora
  if (!P || !P.playable) return -1;
  return P.options.findIndex(o => o.kind === 'attack' && canMe(o.owner));
}
function enemyWhy(e) {
  const st = enemyStats(e), w = [];
  st.hpWhy.forEach(x => w.push('❤ ' + x)); st.atkWhy.forEach(x => w.push('⚔ ' + x));
  return w.length ? '<div class="why">' + w.map(esc).join('<br>') + '</div>' : '';
}
function enemyBox(e, isBoss) {
  const c = C[e.id];
  const pick = !!(P && P.pickEnemy.includes(e.uid)) && canMe(P.owner);
  const ao = pick ? -1 : attackOpt();
  const box = el('div', 'enemy' + (isBoss ? ' boss' : '') + (pick ? ' pickable' : '') + (ao >= 0 ? ' quick' : '') + (isBoss && e.f2 ? ' f2' : '') + (e.stunnedBy !== null ? ' stunned' : '') + (G.aim && G.aim.uid === e.uid ? ' mirando' : ''));
  box.dataset.uid = e.uid;
  const f = flashes['e' + e.uid];
  if (f && f.t > Date.now()) box.classList.add(f.hit ? 'hit' : 'attack');
  const st = enemyStats(e);
  const cw = el('div', 'cwrap');
  cw.appendChild(cardImg(e.id, '', () => enemyWhy(e)));
  cw.appendChild(el('div', 'sb sbhp' + (isBoss || st.hp !== st.hpPrinted ? ' mod' : ''), '<small>❤</small>' + Math.max(0, e.hp)));
  if (st.atkLabel) cw.appendChild(el('div', 'sb sbatk', st.atkLabel));
  else if (st.atk !== null) cw.appendChild(el('div', 'sb sbatk' + (st.atk !== st.atkPrinted ? ' mod' : ''), '<small>⚔</small>' + st.atk));
  if (e.stunnedBy !== null) cw.appendChild(el('div', 'zzz', '💤'));
  if (isBoss && e.f2) cw.appendChild(el('div', 'f2tag', '🔥 FASE 2'));
  if (isBoss && e.f2 && c.f2.twice) cw.appendChild(el('div', 'sbup', '2 golpes'));
  if (ao >= 0) cw.appendChild(el('div', 'aim', '👊'));
  box.appendChild(cw);
  const half = isBoss && !e.f2 && !c.secret ? '<u title="Aqui começa a Fase 2"></u>' : '';
  box.appendChild(el('div', 'hpbar', '<i style="width:' + Math.max(0, e.hp) / e.maxHp * 100 + '%"></i>' + half + '<span>' + Math.max(0, e.hp) + '/' + e.maxHp + '</span>'));
  if (isBoss) {   // o poder do chefão e quando ele liga
    const on = e.f2 || c.secret;
    box.appendChild(el('div', 'poder' + (on ? ' on' : '') + ((c.f2text || '').length > 34 ? ' longo' : ''), (on ? '🔥 ' : '🔒 Com ❤ ' + Math.floor(e.maxHp / 2) + ' ou menos: ') + (CEL() && !on ? 'Fase 2' : esc(c.f2text || ''))));
  }
  if (pick) { const s = P.seq; box.addEventListener('click', () => act({ t: 'enemy', uid: e.uid, s })); }
  else if (ao >= 0) { const s = P.seq; box.addEventListener('click', () => tocar(e.id, () => enemyWhy(e), '👊 Atacar', () => { quick = { uid: e.uid, s }; act({ t: 'opt', i: ao, s }); })); }
  return box;
}
// o clique direto já escolheu o alvo: responde sozinho à pergunta "qual alvo?"
function runQuick() {
  if (!quick || !P || P.seq === quick.s) return;
  const q = quick; quick = null;
  if (!canMe(P.owner)) return;
  const s = P.seq, lado = q.lado ? P.options.findIndex(o => o.label.startsWith(q.lado)) : -1;
  if (lado >= 0) { quick = { uid: q.uid, hero: q.hero, s }; setTimeout(() => act({ t: 'opt', i: lado, s }), 0); }   // carta de dois lados: o alvo já diz qual
  else if (P.pickEnemy.includes(q.uid)) setTimeout(() => act({ t: 'enemy', uid: q.uid, s }), 0);
  else if (P.pickHero.includes(q.hero)) setTimeout(() => act({ t: 'hero', i: q.hero, s }), 0);
}

// carta que acabou de entrar: sai da pilha e vira. A hora de chegada fica guardada, para a animação continuar se a mesa for redesenhada no meio
let chegou = {};
function enterFx(s) {
  if (!before) { chegou = {}; return; }
  const pilha = G.boss ? null : $('#piles .pile'), de = pilha && pilha.getBoundingClientRect();
  s.querySelectorAll('.enemy').forEach(x => {
    const u = x.dataset.uid; if (!before.en[u] && !chegou[u]) chegou[u] = Date.now();
    const age = Date.now() - (chegou[u] || 0); if (age > (x.classList.contains('boss') ? 1100 : 600)) return;
    if (de) { const r = x.getBoundingClientRect(); x.style.setProperty('--px', de.left - r.left + 'px'); x.style.setProperty('--py', de.top - r.top + 'px'); }
    x.style.animationDelay = -age + 'ms'; x.classList.add('enter');
  });
}

// maior tamanho de carta que cabe no Palco sem rolar a tela
function fitCards(W, H, n, boss, bs) {
  const menor = CEL() ? 46 : 56;
  for (let w = 210; w > menor; w -= 4) {
    const gap = CEL() ? 12 : 18, big = boss ? w * bs : 0, hOf = x => x * 1.398 + 30, pow = document.body.classList.contains('cel-b') ? 0 : CEL() ? 40 : 53;
    const bossCol = boss ? big + gap : 0;
    if (boss && hOf(big) + pow > H) continue;
    const per = Math.floor((W - bossCol + gap) / (w + gap));
    if (n && per < 1) continue;
    const rows = n ? Math.ceil(n / per) : 0;
    if (rows * (hOf(w) + 10) <= H + 10) return w;
  }
  return menor;
}
function renderStage() {
  const s = $('#stage'), rolou = s.scrollTop; s.innerHTML = ''; s.classList.remove('rola');
  const pil = $('#piles');
  const W = s.clientWidth - 10, H = s.clientHeight - 6;
  // o chefão aparece bem maior, desde que as criaturas continuem legíveis
  let bs = 1.25, cw = fitCards(W, H, G.stage.length, !!G.boss, bs);
  if (G.boss) for (const t of [1.6, 1.45, 1.35]) { const w = fitCards(W, H, G.stage.length, true, t); if (!G.stage.length || w >= Math.min(cw, 118)) { bs = t; cw = w; break; } }
  s.style.setProperty('--cw', cw + 'px'); s.style.setProperty('--bs', bs);
  $('#game').classList.toggle('chefe', !!G.boss); $('#game').classList.toggle('fase2', !!(G.boss && G.boss.f2));
  if (G.boss) s.appendChild(enemyBox(G.boss, true));
  if (G.stage.length) {
    const row = el('div', 'creatures'); G.stage.forEach(e => row.appendChild(enemyBox(e, false))); s.appendChild(row);
  } else if (!G.boss) s.appendChild(el('div', 'emptystage', 'O Palco está vazio… por enquanto.'));
  pil.style.setProperty('--ph', Math.min(CEL() ? 66 : 150, H * .5) + 'px');
  if (CEL() && s.scrollHeight > s.clientHeight + 2) { s.classList.add('rola'); s.scrollTop = rolou; }   // monstros demais para a tela: o Palco rola
  enterFx(s);
  const fx = [];
  if (G.turn && G.turn.noAttack) fx.push('🚫 sem ataque normal' + (G.turn.noAttack.ignore ? ' (menos ' + HERO_INFO[G.turn.noAttack.ignore].name + ')' : ''));
  if (G.turn && G.turn.double) fx.push('⚠ criaturas atacam 2 vezes (chefão não)');
  if (G.turn && G.turn.tela) fx.push('⚠ monstros +1 de dano');
  G.effects.forEach(e => {
    if (e.type === 'latido') fx.push('🐶 ninguém recebe dano');
    if (e.type === 'calm') fx.push('🌪 criaturas não atacam');
    if (e.type === 'assobio') fx.push('🎵 heróis +1 de dano');
  });
  if (noReactions()) fx.push('🎤 sem Reações (cartas rosa)');
  $('#stagefx').innerHTML = fx.map(x => '<span>' + esc(x) + '</span>').join('');
  const last = G.log.slice(-2);
  $('#ticker').innerHTML = last.map((e, i) => '<div class="l-' + e.cls + (i === last.length - 1 ? ' now' : '') + '">' + esc(e.msg) + '</div>').join('');
}
