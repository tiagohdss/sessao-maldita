/* Sessão Maldita — cartas de Sessão Dupla (Máfia dos Ratos) */
'use strict';

/* --------------------- SESSÃO DUPLA (MÁFIA DOS RATOS) --------------------- */
hero('sd', 1, 'brie', 'A Cantora do Clube');
hero('sd', 2, 'cheddar', 'O Pistoleiro');
hero('sd', 3, 'trevo', 'O Apostador');
hero('sd', 4, 'faisca', 'O Motorista de Fuga');
boss('sd', 5, 'Leão de Chácara', 5, 2, { f2: { stealWound: true }, f2text: 'Quem ele ferir perde 1 Ação para o Cofre do Don.' });
boss('sd', 6, 'Madame Gorgonzola', 4, 2, { f2: { left: true }, f2text: 'Ataca você e o herói à sua esquerda.' });
boss('sd', 7, 'Don Ratone', 6, 2, { final: true, protect: true, f2: { atk: 3, sobras: true }, f2text: 'PROTEÇÃO: com 4+ cartas no Cofre, recebe 1 de dano a menos de cada golpe. Fase 2: ataque 3 e, a cada rodada, 1 criatura das Sobras entra.' });
cre('sd', 8, 'Capanga Brutamontes', 4, 2);
cre('sd', 9, 'Rato Pistoleiro', 3, 1, { lowest: true }, 'TIRO CERTEIRO: ataca sempre o herói com menos Vida.');
cre('sd', 10, 'Batedor de Carteira', 2, 1, { steal: true }, 'LADRÃO: em vez de dano, rouba 1 Ação da sua mão para o Cofre do Don. Sem Ação? Leva o dano.');
cre('sd', 11, 'Contador do Don', 3, 1, { tax: true }, 'IMPOSTO: ao entrar, quem tiver 3 Ações perde 1 para o Cofre do Don.');
cre('sd', 12, 'Saxofonista do Clube', 3, 1, { double: true }, 'SOLO DE SAX: ataca você e o herói à sua esquerda.');
cre('sd', 13, 'Cantora Fatal', 4, 1, { noReactions: true }, 'VOZ HIPNÓTICA: enquanto estiver no Palco, ninguém usa Reações (cartas rosa).');
cre('sd', 14, 'Rato Blindado', 3, 1, { immuneAction: true }, 'COLETE: Ações não o ferem. Só ataques e habilidades.');
cre('sd', 15, 'Gorila de Terno', 6, 2);
cre('sd', 16, 'Irmãos Provolone', 4, 1, { reveal1: true }, 'EM DUPLA: ao entrar, revele mais 1 carta.');
cre('sd', 17, 'Rato Dinamiteiro', 2, 1, { deathBurn: true }, 'PAVIO CURTO: quem derrotá-lo leva 1 de dano.');
scene('sd', 18, 'Esconderijo Secreto', { kind: 'heal2' }, 'Todos os heróis curam 2 ❤.');
scene('sd', 19, 'Batida Policial', { kind: 'batida' }, 'O Gato Detetive chegou! Todas as criaturas do Palco levam 2 de dano.');
scene('sd', 20, 'Bilheteria Arrombada', { kind: 'bilheteria' }, 'Cada herói perde 1 Ação para o Cofre do Don.');
scene('sd', 21, 'Perseguição de Carro', { kind: 'reveal1' }, 'Revele mais 1 carta agora.');
reaction('sd', 22, 'Suborno', { kind: 'cancel', when: 'attacked' }, 'Quando for atacado: cancele o dano.');
action('sd', 23, 'Golpe de Mestre', { kind: 'golpe' }, 'Cause 2 de dano a uma criatura e pegue 1 Ação de volta do Cofre do Don.');
sealed('sd', 24, 'NÃO LEIA ATÉ O ROLO 2', 'REFORÇOS!', '"A gangue chamou os primos." Até o fim do jogo, toda criatura tem +1 ❤. Cada herói compra 1 Ação agora.', ['hp1', 'drawAll']);
sealed('sd', 25, 'LEIA QUANDO O DON RATONE CHEGAR', 'O ACORDO', 'Na cabine de projeção, o Don aperta uma luva branca: "A bilheteria é minha. A plateia é sua." Cada herói compra 1 Ação agora.', ['drawAll']);
sealed('sd', 26, 'LEIA QUANDO O DON RATONE CAIR', 'A BILHETERIA ERA FALSA!', 'O cofre se abre... cheio de ingressos de papel. Lá de cima, o Projecionista ri: ninguém rouba o Cine Aurora. VITÓRIA!', ['win']);
sealed('sd', 27, 'LEIA SE A FITA VENCER', 'FIM DA SESSÃO.', 'Vocês viram personagens de um filme de gângster que nunca acaba. O Don conta o dinheiro e sorri. Tentem de novo.', ['lose']);
