/* Sessão Maldita — tela: versão do jogo e botão de atualizar.
   A versão mora só no index.html: na <meta name="versao"> e no ?v= de cada arquivo. Ao publicar, troque o número em todos. */
'use strict';

const lerVersao = doc => { const m = doc.querySelector('meta[name="versao"]'); return m ? m.content : ''; };
const VERSAO = lerVersao(document);
let versaoNova = null, atualizando = false;

async function procurarVersao() {   // pergunta ao site qual é a última, sem usar nada guardado
  const r = await fetch(location.pathname + '?agora=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('resposta ' + r.status);
  const v = lerVersao(new DOMParser().parseFromString(await r.text(), 'text/html'));
  if (!v) throw new Error('sem versão');
  versaoNova = v !== VERSAO ? v : null; pintarVersao(); return versaoNova;
}
async function atualizarJogo() {
  if (atualizando) return;
  if (NET.role !== 'local' && !confirm('Atualizar agora fecha a sala para você. Continuar?')) return;
  atualizando = true; pintarVersao();
  try {
    if (!await procurarVersao()) { showToast('Você já está na última versão!', 1800); return; }
    // troca a página guardada pela nova; os arquivos dela têm outro ?v=, então também vêm novos
    await Promise.all([location.pathname, location.pathname + location.search].map(u => fetch(u, { cache: 'reload' })));
    location.reload();
  } catch (e) { console.warn('atualizar', e); showToast('Não consegui atualizar. Confira a internet.', 2500); }
  finally { atualizando = false; pintarVersao(); }
}
function pintarVersao() {
  const x = $('#versao'); if (!x) return;
  x.innerHTML = ''; x.classList.toggle('nova', !!versaoNova);
  const b = el('button', 'btn small' + (versaoNova ? ' gold' : ' ghost'), atualizando ? '⏳ Atualizando…' : versaoNova ? '🔄 Atualizar agora' : '🔄 Atualizar o jogo');
  b.disabled = atualizando; b.addEventListener('click', atualizarJogo);
  x.append(el('span', '', versaoNova ? '✨ Saiu a versão ' + esc(versaoNova) + '!' : 'Versão ' + esc(VERSAO)), b);
}
// confere sozinho ao abrir e ao voltar para o jogo, só para avisar: quem decide atualizar é a pessoa
function conferirVersao() { if (NA_WEB && !G && !document.hidden) procurarVersao().catch(() => { }); }
window.addEventListener('load', conferirVersao);
document.addEventListener('visibilitychange', conferirVersao);
