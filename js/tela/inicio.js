/* Sessão Maldita — liga tudo: o que o motor de regras enxerga da tela */
'use strict';

function init() {
  $('#btnRules').addEventListener('click', rules);
  $('#btnLog').addEventListener('click', () => { logOpen = !logOpen; infoOpen = false; render(); });
  $('#btnInfo').addEventListener('click', () => { infoOpen = !infoOpen; logOpen = false; render(); });
  window.addEventListener('resize', () => { if (G) render(); });
  $('#btnSpeed').addEventListener('click', (ev) => {
    window.SPEED = window.SPEED === 1 ? 0.4 : 1;
    ev.target.textContent = window.SPEED === 1 ? '⏩' : '▶'; ev.target.title = window.SPEED === 1 ? 'Deixar rápido' : 'Voltar à velocidade normal';
  });
  $('#btnMenu').addEventListener('click', () => { if (confirm('Abandonar esta sessão e voltar ao menu?')) location.reload(); });
  showSetup();
}

const UI = { ask: perguntar, render, toast, showCard, showSealed, story, trocaRolo, turnBanner, aimEnemy, blocked, flashEnemy, flashHero, golpe, fala, endScreen, fatal, init, retry };

window.addEventListener('DOMContentLoaded', UI.init);
