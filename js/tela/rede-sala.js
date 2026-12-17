/* Sessão Maldita — online: criar e entrar na sala (PeerJS) */
'use strict';

/* ---------------- rede (PeerJS) ---------------- */
const PREFIX = 'sessao-maldita-sala-';
function newCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function hostRoom() {
  if (typeof Peer === 'undefined') { alert('Não consegui carregar o módulo de conexão (js/peerjs.min.js).'); return; }
  const code = newCode();
  const peer = new Peer(PREFIX + code);
  peer.on('open', () => {
    NET.role = 'host'; NET.peer = peer; NET.code = code;
    if (S.names[0] === 'Jogador 1' && localStorage.getItem('sm_name')) S.names[0] = localStorage.getItem('sm_name');
    // sala nova: lugares livres para quem for entrando
    for (let i = 1; i < 6; i++) S.names[i] = 'Jogador ' + (i + 1);
    S.n = 2; S.picks = []; S.active = 0;
    renderSetup();
  });
  peer.on('connection', conn => {
    conn.on('open', () => {
      const md = conn.metadata || {};
      if (md.token && NET.fora.some(x => x.token === md.token)) { mandarEmbora(conn); return; }   // foi removido desta sala
      // a mesma pessoa voltando: troca a conexão antiga pela nova
      const old = NET.conns.find(c => md.token && c.metadata.token === md.token);
      if (old) { NET.conns.splice(NET.conns.indexOf(old), 1); try { old.close(); } catch (e) { } }
      // nome repetido ganha um número, para cada um ter o próprio herói
      const base = String(md.name || 'Amigo').trim().slice(0, 18) || 'Amigo';
      const used = connectedNames().concat(S.names[0]);
      let name = base; for (let k = 2; used.includes(name); k++) name = base + ' ' + k;
      conn.metadata = { name, token: md.token };
      NET.conns.push(conn);
      conn.send({ type: 'you', name });
      if (!G) seatGuest(name);
      if (G) { log('🌐 ' + name + ' entrou na sala.', 'good'); showToast(name + ' entrou!', 1500); }
      if (G) { wire(conn, { type: 'state', G: snapshot(), P, M: MOD ? MOD.M : null }); render(); refreshModal(); }
      else renderSetup();   // também manda a sala de espera para todos
    });
    conn.on('data', d => {
      if (!d || !NET.conns.includes(conn)) return;
      if (d.type === 'oi') conn.send({ type: 'oi' });   // celular que voltou pergunta se a conexão ainda vive
      else if (d.type === 'act') handleAct(d.a, conn.metadata.name);
      else if (d.type === 'pick') guestPick(conn, d);
    });
    const gone = () => {
      const i = NET.conns.indexOf(conn); if (i < 0) return;
      NET.conns.splice(i, 1);
      const name = (conn.metadata && conn.metadata.name) || 'convidado';
      if (G) { NET.left.push(name); log('🌐 ' + name + ' saiu da sala.', 'warn'); showToast(name + ' desconectou', 1800); refreshModal(); }
      else { unseatGuest(name); renderSetup(); }
    };
    conn.on('close', gone); conn.on('error', err => { console.warn('conexão', err); if (!conn.open) gone(); });
  });
  peer.on('error', err => {
    if (err.type === 'unavailable-id') { peer.destroy(); hostRoom(); return; }
    if (NET.role !== 'host') alert('Não deu para criar a sala (' + err.type + '). Confira a internet e tente de novo.');
    else console.warn('peer', err);
  });
  peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { } });
}
/* ---------- o anfitrião remove alguém ---------- */
function mandarEmbora(conn) {   // avisa antes de fechar, para o aparelho da pessoa não tentar voltar sozinho
  try { conn.send({ type: 'fora' }); } catch (e) { }
  setTimeout(() => { try { conn.close(); } catch (e) { } }, 500);
}
function removerDaSala(conn) {
  const i = NET.conns.indexOf(conn); if (NET.role !== 'host' || i < 0) return;
  const { name, token } = conn.metadata;
  if (!confirm('Remover ' + name + ' da sala?' + (G ? ' O herói dessa pessoa fica com você.' : ''))) return;
  if (NET.conns.indexOf(conn) < 0) return;
  NET.conns.splice(NET.conns.indexOf(conn), 1);
  if (token) NET.fora.push({ name, token });
  mandarEmbora(conn);
  if (G) { NET.left.push(name); log('🌐 ' + name + ' foi removido(a) da sala.', 'warn'); refreshModal(); }
  else { unseatGuest(name); renderSetup(); }
  showToast(name + ' saiu da sala', 1500);
}
// lista de quem está na sala, com o botão de remover, e de quem foi removido, para deixar voltar
function listaPessoas() {
  const box = el('div', 'pessoas'), on = NET.conns.filter(c => c.open);
  on.forEach(c => {
    const p = el('span', 'pessoa', '<b>' + esc(c.metadata.name) + '</b>'), b = el('button', 'btn small tirar', '✖ Remover');
    b.setAttribute('aria-label', 'Remover ' + c.metadata.name + ' da sala');
    b.addEventListener('click', () => removerDaSala(c)); p.appendChild(b); box.appendChild(p);
  });
  if (!on.length) box.appendChild(el('span', '', 'Ninguém conectado no momento.'));
  NET.fora.forEach(x => {
    const p = el('span', 'pessoa fora', '🚫 ' + esc(x.name)), b = el('button', 'btn small ghost', 'Deixar voltar');
    b.addEventListener('click', () => { NET.fora = NET.fora.filter(y => y !== x); if (G) render(); else renderSetup(); }); p.appendChild(b); box.appendChild(p);
  });
  return box;
}
function joinRoom(code, name) {
  code = String(code || '').trim().toUpperCase();
  name = String(name || '').trim().slice(0, 18) || 'Amigo';
  if (code.length < 5) { alert('Digite o código de 5 letras que o anfitrião passou.'); return; }
  if (typeof Peer === 'undefined') { alert('Não consegui carregar o módulo de conexão (js/peerjs.min.js).'); return; }
  try { localStorage.setItem('sm_name', name); } catch (e) { }
  NET.myName = name; NET.joinCode = code;
  showWait('Conectando à sala <b>' + esc(code) + '</b>…');
  let token = null;
  try { token = sessionStorage.getItem('sm_token'); if (!token) { token = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('sm_token', token); } } catch (e) { }
  const peer = NET.peer && !NET.peer.destroyed && !NET.peer.disconnected ? NET.peer : new Peer();
  NET.peer = peer;
  const go = () => {
    const conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { name, token } });
    NET.conn = conn; NET.role = 'client';
    const timer = setTimeout(() => { if (conn !== NET.conn || conn.open) return; NET.peer = null; showWait('Não achei a sala <b>' + esc(code) + '</b>. Confira o código e se o anfitrião está com a sala aberta.<br><br><button class="btn gold" onclick="UI.retry()">Tentar de novo</button>'); }, 12000);
    conn.on('open', () => { clearTimeout(timer); showWait('Conectado à sala <b>' + esc(code) + '</b>! 🎉'); });
    conn.on('data', d => {
      if (conn !== NET.conn) return;
      NET.espera = false;
      d = unwire(conn, d); if (!d) return;
      if (d.type === 'fora') {
        NET.conn = null; document.querySelectorAll('.folha, .zoomlayer').forEach(x => x.remove());
        showWait('O anfitrião removeu você da sala.'); return;
      }
      if (d.type === 'you') NET.myName = d.name;
      else if (d.type === 'state') { NET.voltas = 0; applyState(d); }
      else if (d.type === 'lobby' && d.S) { Object.assign(S, d.S); renderLobby(); }
      else if (d.type === 'ev') {
        if (d.ev === 'toast') showToast(d.msg, d.ms);
        else if (d.ev === 'banner') showBanner(d.d, d.ms);
        else if (d.ev === 'mira') showGolpe(d.key, d.n);
        else if (d.ev === 'seta') showSeta(d.de, d.ate, d.cls);
        else if (d.ev === 'fala') showFala(d.i, d.texto, d.cls);
        else if (d.ev === 'bloq') showBlocked(d.i);
        else if (d.ev === 'flash') { flashes[d.key] = { t: Date.now() + 550, hit: d.hit }; render(); setTimeout(render, 600); }
      }
    });
    conn.on('close', () => { if (conn !== NET.conn) return; if (G) render(); showToast('Conexão com o anfitrião caiu', 3000); showWait('A conexão com o anfitrião caiu.<br><br><button class="btn gold" onclick="UI.retry()">Reconectar</button>');
      if (NET.auto && !document.hidden && NET.voltas < 4) { NET.voltas++; setTimeout(() => { if (conn === NET.conn) retry(); }, 1500); } });   // tenta voltar sozinho
  };
  if (peer.open) go(); else { peer.on('open', go); peer.on('error', err => { if (err.type === 'peer-unavailable') showWait('Não achei a sala <b>' + esc(code) + '</b>. Confira o código e se o anfitrião está com a sala aberta.<br><br><button class="btn gold" onclick="UI.retry()">Tentar de novo</button>'); else { console.warn(err); if (!(NET.conn && NET.conn.open) && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) { NET.peer = null; showWait('Sem internet para conectar.<br><br><button class="btn gold" onclick="UI.retry()">Tentar de novo</button>'); } } }); }
}
function retry() { const c = NET.conn; NET.conn = null; try { if (c) c.close(); } catch (e) { } joinRoom(NET.joinCode, NET.myName); }
// o celular derruba a conexão quando a tela apaga ou a pessoa troca de aplicativo: ao voltar, confere e religa
function conferirConexao() {
  const c = NET.conn; if (NET.role !== 'client' || !c) return;
  if (!c.open) { retry(); return; }
  NET.espera = true; try { c.send({ type: 'oi' }); } catch (e) { }
  setTimeout(() => { if (NET.espera && c === NET.conn) retry(); }, 3500);
}
