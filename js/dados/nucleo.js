/* Sessão Maldita — dados: ferramentas para cadastrar cartas e ficha dos heróis */
'use strict';

const C = {};
function pad(n) { return String(n).padStart(2, '0'); }
function def(set, n, o) {
  const id = set + '-' + pad(n);
  C[id] = Object.assign({ id, set, n, img: 'img/' + set + '/' + pad(n) + '.jpg' }, o);
  return id;
}
function range(set, a, b) { const r = []; for (let i = a; i <= b; i++) r.push(set + '-' + pad(i)); return r; }

/* ------------------------------------------------------------------ */
/* Heróis (as habilidades ficam no motor, pela chave "key")            */
/* ------------------------------------------------------------------ */
const HERO_INFO = {
  pipoca:   { name: 'Pipoca', hp: 6, atk: 1, abil: ['CANTORIA (1x por turno): cure 2 ❤ de um herói.', 'REFRÃO FINAL (1x por jogo): todos curam 2 ❤ e tiram 1 gota.'] },
  bolacha:  { name: 'Bolacha', hp: 9, atk: 2, abil: ['GUARDA-COSTAS (1x por rodada): receba o dano que iria para um aliado.', 'LATIDO VALENTE (1x por jogo): ninguém recebe dano até o seu próximo turno.'] },
  lili:     { name: 'Lili Lanterna', hp: 7, atk: 2, abil: ['ILUMINAR: no início do seu turno, espie a 1ª carta do Rolo e pode mandá-la para o fundo.', 'FACHO DE LUZ (1x por jogo): cause 4 de dano a uma criatura.'] },
  corda:    { name: 'Professor Corda', hp: 7, atk: 1, abil: ['DAR CORDA: você pode atacar 2 vezes e jogar 2 Ações por turno.', 'MOLA SOLTA (1x por jogo): ataque 3 vezes a mais.'] },
  fosforo:  { name: 'Fósforo', hp: 4, atk: 3, abil: ['INCENDIAR (1x por turno): cause 1 de dano em todas as criaturas.', 'LABAREDA (1x por jogo): cause 6 de dano a um chefão.'] },
  nina:     { name: 'Nina Novelo', hp: 7, atk: 2, abil: ['AMARRAR (1x por turno): uma criatura não ataca até o seu próximo turno.', 'NÓ CEGO (1x por jogo): o chefão não ataca até o seu próximo turno.'] },
  dorothy:  { name: 'Dorothy', hp: 7, atk: 2, abil: ['TOTÓ (1x por turno): o Totó causa 1 de dano a uma criatura.', 'VENTO DO CICLONE (1x por jogo): as criaturas do Palco não atacam até o seu próximo turno.'] },
  alice:    { name: 'Alice', hp: 7, atk: 2, abil: ['CRESCER OU ENCOLHER (1x por turno): CRESÇA (+2 no ataque neste turno) ou ENCOLHA (ignore o próximo dano que receber).', 'NÃO PASSAM DE UM BARALHO! (1x por jogo): derrote todas as criaturas com 3 ❤ ou menos.'] },
  brie:     { name: 'Lady Brie', hp: 6, atk: 2, abil: ['OUVIDO FINO: no início do seu turno, olhe as 2 primeiras cartas do Rolo e devolva na ordem que quiser.', 'CANÇÃO DE NINAR (1x por jogo): nenhuma criatura ataca até o seu próximo turno.'] },
  cheddar:  { name: 'Big Cheddar', hp: 5, atk: 3, abil: ['RAJADA (1x por turno): divida o dano do seu ataque entre 2 criaturas.', 'TAMBOR CHEIO (1x por jogo): cause 2 de dano em todas as criaturas e no chefão.'] },
  trevo:    { name: 'Trevo Sortudo', hp: 7, atk: 2, abil: ['SORTE GRANDE (1x por turno): quando revelar uma carta, mande-a para o fundo do Rolo e revele outra.', 'TUDO OU NADA (1x por jogo): compre 3 Ações.'] },
  faisca:   { name: 'Faísca', hp: 7, atk: 2, abil: ['PÉ NA TÁBUA (1x por turno): tire 1 gota de Tinta de qualquer herói.', 'CARRO DE FUGA (1x por jogo): um herói Borrão volta ao jogo com Vida cheia e sem gotas.'] },
  fiapo:    { name: 'Fiapo', hp: 6, atk: 2, abil: ['PÉ NA TÁBUA (1x por rodada): tire 1 ★ do Cartaz.', 'FUGA ÉPICA (1x por jogo): zere as ★ e cause 2 de dano em todas as criaturas.'] },
  tintinha: { name: 'Tintinha', hp: 6, atk: 2, abil: ['LIMPEZA (1x por turno): tire 1 gota de Tinta de um herói.', 'SUPER BORRACHA (1x por jogo): um herói Borrão volta ao jogo com 3 ❤ e sem gotas.'] },
};
function hero(set, n, key, sub) { const h = HERO_INFO[key]; return def(set, n, { type: 'hero', key, name: h.name, sub, hp: h.hp, atk: h.atk }); }
function cre(set, n, name, hp, atk, fx, text) { return def(set, n, { type: 'creature', name, hp, atk, fx: fx || {}, text: text || '' }); }
function boss(set, n, name, heart, atk, o) { return def(set, n, Object.assign({ type: 'boss', name, heart, atk, f2: {} }, o)); }
function scene(set, n, name, fx, text) { return def(set, n, { type: 'scene', name, fx, text }); }
function action(set, n, name, fx, text) { return def(set, n, { type: 'action', name, fx, text }); }
function reaction(set, n, name, fx, text) { return def(set, n, { type: 'reaction', name, fx, text }); }
function sealed(set, n, trigger, title, body, fx) { return def(set, n, { type: 'sealed', name: trigger, trigger, title, body, fx: fx || [] }); }
function mission(set, n, name, rolo, key, text) { return def(set, n, { type: 'mission', name, rolo, key, text }); }
function special(set, n, name, text) { return def(set, n, { type: 'special', name, text }); }
