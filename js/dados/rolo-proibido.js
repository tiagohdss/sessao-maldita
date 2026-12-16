/* Sessão Maldita — cartas do Rolo Proibido */
'use strict';

/* --------------------------- ROLO PROIBIDO --------------------------- */
boss('rp', 1, 'Madame Nanquim', 7, 2, { final: true, inkWound: true, f2: { atk: 3 }, f2text: 'Ataque passa a ser 3. MANCHA REAL: quem ela ferir ganha 1 gota.' });
cre('rp', 2, 'Tinteiro Risonho', 3, 1, { inkWound: true }, 'MANCHA: quem ele ferir também ganha 1 gota.');
cre('rp', 3, 'Gramofone Uivante', 4, 1, { hurtAll1: true }, 'BERRO: ao entrar, todos os heróis perdem 1 ❤.');
cre('rp', 4, 'Múmia de Fita Crepe', 5, 1, { taunt: true }, 'GRUDE: enquanto ela estiver no Palco, os ataques normais só podem ir nela.');
cre('rp', 5, 'Lanterna Mágica', 3, 1, { buffOthers: true }, 'SOMBRAS: enquanto ela estiver no Palco, as outras criaturas têm +1 de ataque.');
cre('rp', 6, 'Pião Tonto', 3, 1, { discardWound: true }, 'TONTURA: quem ele ferir descarta 1 Ação.');
cre('rp', 7, 'Caixa de Surpresa', 2, 1, { deathBurn: true }, 'ESTOURO: quando for derrotada, causa 1 de dano em quem a derrotou.');
cre('rp', 8, 'Cortina Faminta', 5, 2);
cre('rp', 9, 'Tesoura Saltitante', 2, 2);
scene('rp', 10, 'Pipoca Grátis', { kind: 'pipocaGratis' }, 'Todos os heróis curam 1 ❤ e tiram 1 gota.');
scene('rp', 11, 'Tela Rasgada', { kind: 'telaRasgada' }, 'Neste turno, as criaturas causam +1 de dano.');
action('rp', 12, "Balde d'Água", { kind: 'gota', n: 2 }, 'Tire 2 gotas de Tinta de um herói ou de um Borrão.');
action('rp', 13, 'Claquete', { kind: 'claquete' }, 'Cause 2 de dano em até 2 alvos diferentes.');
reaction('rp', 14, 'Corta!', { kind: 'corta' }, 'Quando uma criatura for revelada: mande-a para o fundo do Rolo.');
sealed('rp', 15, 'LEIA QUANDO ELA ENTRAR', 'A ESTRELA CHEGOU!', 'Madame Nanquim sobe ao palco. As luzes piscam... Cada herói compra 1 Ação agora.', ['drawAll']);
sealed('rp', 16, 'LEIA QUANDO MADAME NANQUIM CAIR', 'VITÓRIA!', 'A tinta escorre da tela e seca. Pela primeira vez, o filme termina... e os créditos têm o nome de vocês.', ['win']);
sealed('rp', 17, 'LEIA SE A FITA VENCER', 'FIM?', 'Madame Nanquim sorri. Lá fora, um novo cartaz: estrelando... vocês. Tente de novo, se tiver coragem.', ['lose']);
sealed('rp', 18, 'NÃO LEIA ATÉ O ROLO 3', 'ÚLTIMO ATO!', 'Até o fim do jogo, quem derrotar uma criatura tira 1 gota de si mesmo.', ['lastAct']);
