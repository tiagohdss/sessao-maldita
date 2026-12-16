/* Sessão Maldita — filmes: como cada expansão monta a partida, tabelas e embaralhar */
'use strict';

/* ------------------------------------------------------------------ */
/* Filmes (cada expansão monta a partida do seu jeito)                 */
/* ------------------------------------------------------------------ */
const BASE_ACTIONS = range('base', 31, 46);
const BASE_HEROES = range('base', 1, 6);
const EXTRA_HEROES = ['oz-01', 'ap-01', 'sd-01', 'sd-02', 'sd-03', 'sd-04', 'sh-01'];

const FILMS = {
  base: {
    name: 'Sessão Maldita', sub: 'O jogo base — Cine Aurora, 1933', cover: 'base-10', year: '1933',
    heroes: BASE_HEROES,
    fita: () => range('base', 11, 30),
    bosses: () => { const b = shuffle(['base-07', 'base-08', 'base-09']); return [b[0], b[1], 'base-10']; },
    actions: BASE_ACTIONS,
    seladas: { rolo2: 'base-47', borrao: 'base-48', fall3: 'base-49', fita: 'base-50' },
    story: [
      '1933. O velho Cine Aurora ia fechar as portas para sempre. Para a última sessão, o dono trouxe uma lata de filme sem nome, achada no porão: um desenho animado que ninguém nunca tinha visto.',
      'À meia-noite, o projetor ligou sozinho. A tela piscou, a musiquinha começou... e uma mão de luva branca saiu da tela e puxou a plateia inteira para dentro do desenho.',
      'Lá em cima, na cabine de projeção, alguém troca os rolos de filme e ri baixinho. É O Projecionista, o dono da sessão. Enquanto ele estiver de pé, o filme não acaba.',
      'Sobrevivam aos 3 Rolos. Derrubem O Projecionista. E cuidado com a Tinta: quem se suja demais vira um Borrão... e esquece de que lado estava.'
    ],
  },
  rp: {
    name: 'Rolo Proibido', sub: 'Expansão — o filme escondido no porão', cover: 'rp-01', year: '????', usesBase: true,
    heroes: BASE_HEROES,
    fita: () => range('base', 11, 30).concat(range('rp', 2, 11)),
    bosses: (opt) => { const b = shuffle(['base-07', 'base-08', 'base-09']); return [b[0], b[1], opt.rpFinal === 'proibido' ? 'rp-01' : 'base-10']; },
    actions: BASE_ACTIONS.concat(['rp-12', 'rp-13', 'rp-14']),
    seladas: (opt) => opt.rpFinal === 'proibido'
      ? { rolo2: 'base-47', borrao: 'base-48', rolo3: 'rp-18', arrive3: 'rp-15', fall3: 'rp-16', fita: 'rp-17' }
      : { rolo2: 'base-47', borrao: 'base-48', rolo3: 'rp-18', fall3: 'base-49', fita: 'base-50' },
    story: [
      'Todo cinema tem um segredo. O do Cine Aurora ficava trancado no porão: uma lata de filme com uma etiqueta escrita à mão, "ROLO PROIBIDO. NUNCA EXIBIR."',
      'Dizem que nele mora a estrela mais vaidosa do cinema mudo, Madame Nanquim, uma rainha feita de tinta que nunca aceitou o fim do próprio filme. Ela quer uma nova estreia... e quer vocês no elenco.',
      'Nesta sessão, alguém trocou as latas. O Rolo Proibido está girando no projetor.'
    ],
  },
  oz: {
    name: 'A Terra de Oz', sub: 'O filme mudo de 1914 que trouxe um ciclone para dentro do cinema', cover: 'oz-10', year: '1914',
    heroes: range('oz', 1, 7),
    fita: () => range('oz', 16, 33),
    bosses: () => ['oz-08', 'oz-09', 'oz-10'], secret: 'oz-11',
    actions: BASE_ACTIONS.concat(['oz-34', 'oz-35', 'oz-36']), specialAction: 'oz-37',
    missions: ['oz-38', 'oz-39', 'oz-40'],
    seladas: { rolo2: 'oz-41', borrao: 'base-48', fall2: 'oz-42', fall3: 'oz-43', fall11: 'oz-44', fita: 'oz-45' },
    features: { sapatos: true, dons: true },
    story: [
      'No fundo da cabine, o Projecionista achou uma lata sem etiqueta. Dentro, um filme mudo de 1914, colorido à mão, quadro por quadro. Ele riu e apertou o play.',
      'A tela ficou cinza. Um vento frio varreu as poltronas... e um ciclone de verdade saiu da tela, arrancando o cinema do chão com todo mundo dentro.',
      'Quando a poeira baixou, os heróis estavam numa terra colorida demais para ser real. Uma menina chamada Dorothy e seu cachorrinho Totó também estavam perdidos.',
      'Todos diziam a mesma coisa: só o Grande e Terrível Mágico, na Cidade das Esmeraldas, pode mandar vocês de volta. Então sigam a Estrada de Tijolos Amarelos. E não olhem atrás da cortina...'
    ],
  },
  ap: {
    name: 'Alice no País das Maldições', sub: 'O rolo perdido de 1930 que nunca devia ter voltado a rodar', cover: 'ap-10', year: '1930',
    heroes: range('ap', 1, 7),
    fita: () => range('ap', 12, 32),
    bosses: () => ['ap-08', 'ap-09', 'ap-10'], secret: 'ap-11',
    actions: BASE_ACTIONS.concat(['ap-33', 'ap-34', 'ap-35', 'ap-36']), specialAction: 'ap-37',
    missions: ['ap-38', 'ap-39', 'ap-40'],
    seladas: { rolo2: 'ap-41', borrao: 'base-48', arrive3: 'ap-42', fall3: 'ap-43', fall11: 'ap-44', fita: 'ap-45' },
    story: [
      'Na lata estava escrito, em tinta vermelha: "ALICE — 1930 — NÃO PROJETAR". O Projecionista achou o rolo esquecido no porão do Cine Aurora e, claro, colocou para rodar.',
      'Na tela apareceu uma menina de vestido azul, presa dentro do filme há 90 anos. Ela bateu no vidro da tela e gritou por ajuda. A tela virou um buraco de coelho.',
      'Os heróis pularam atrás dela... e caíram num País das Maravilhas que apodreceu: chá envenenado, cartas-soldado e uma Rainha que manda cortar a cabeça de todo mundo.',
      'Para salvar a Alice, vocês vão ter que atravessar o filme inteiro. E dizem que a Rainha não está sozinha...'
    ],
  },
  ni: {
    name: 'Noite Infeliz', sub: 'O especial de Natal de 1933 que o estúdio nunca exibiu', cover: 'ni-09', year: '1933',
    heroes: range('ni', 1, 6),
    fita: () => range('ni', 10, 29),
    bosses: () => ['ni-07', 'ni-08', 'ni-09'],
    actions: BASE_ACTIONS,
    missions: ['ni-30', 'ni-31', 'ni-32'],
    seladas: { rolo2: 'ni-33', borrao: 'base-48', arrive3: 'ni-34', fall3: 'ni-35', fita: 'ni-36' },
    story: [
      'Em 1933, o estúdio do Cine Aurora gravou um especial de Natal. Ele nunca foi exibido: na noite da estreia, todo mundo que estava na sala desapareceu.',
      'A lata ficou no porão, trancada com uma corrente e uma etiqueta em letra tremida: "NOITE INFELIZ. NÃO ABRIR ANTES DO NATAL."',
      'Este ano, na véspera de Natal, alguém colocou o filme para rodar. A ceia ganhou vida, a neve parou no ar e, lá no telhado, correntes começaram a arrastar: blém, blém, blém.',
      'É o KRAMPUS, o Cobrador do Natal. E dentro do saco vermelho que ele arrasta, uma voz abafada pede socorro: "Sou eu, o Noel!" Derrotem o Krampus e libertem o Papai Noel antes que a Fita acabe.'
    ],
  },
  sd: {
    name: 'Sessão Dupla', sub: 'A noite em que a Máfia dos Ratos invadiu o cinema errado', cover: 'sd-07', year: '1933',
    heroes: BASE_HEROES.concat(range('sd', 1, 4)),
    fita: () => range('sd', 8, 21).concat(shuffle(range('base', 11, 24)).slice(0, 6)),
    bosses: () => ['sd-05', 'sd-06', 'sd-07'],
    actions: BASE_ACTIONS.concat(['sd-22', 'sd-23']),
    seladas: { rolo2: 'sd-24', borrao: 'base-48', arrive3: 'sd-25', fall3: 'sd-26', fita: 'sd-27' },
    features: { cofre: true },
    story: [
      'Na noite da sessão maldita, o Don Ratone e a gangue entraram no Cine Aurora para roubar a bilheteria. Escolheram o cinema errado.',
      'O filme engoliu todo mundo. Agora heróis e gângsteres estão presos na mesma fita, e só saem se o filme acabar.',
      'Parte da gangue trocou de lado para sobreviver. O Don, não: ele fez um acordo com alguém lá em cima, na cabine de projeção...'
    ],
  },
  csl: {
    name: 'Cidade Sem Lei', sub: 'O desenho de crime de 1934 que a polícia mandou queimar', cover: 'csl-10', year: '1934',
    heroes: range('csl', 1, 7),
    fita: () => range('csl', 13, 32),
    bosses: () => ['csl-08', 'csl-09', 'csl-10'], secret: 'csl-11',
    actions: BASE_ACTIONS.concat(['csl-33', 'csl-34', 'csl-35', 'csl-36']), specialAction: 'csl-37',
    missions: ['csl-38', 'csl-39', 'csl-40'],
    seladas: { rolo2: 'csl-41', borrao: 'base-48', arrive3: 'csl-42', fall3: 'csl-43', fall11: 'csl-44', fita: 'csl-45' },
    features: { cartaz: true },
    story: [
      'A lata estava lacrada com fita de polícia: "CIDADE SEM LEI — 1934 — PROIBIDO EXIBIR". O Projecionista arrancou a fita, riu, e colocou o rolo para rodar.',
      'A tela se acendeu em neon rosa. Palmeiras, carros rugindo, sirenes. A sala do cinema virou Porto Palmeira, a cidade do crime à beira-mar.',
      'Os heróis caíram no meio da avenida... e na mesma hora estavam no jornal: PROCURADOS! A polícia inteira da cidade está atrás de vocês.',
      'Para voltar para o cinema, vocês vão ter que atravessar o filme inteiro. Sem chamar atenção demais. Porque dizem que, com 5 estrelas, mandam o exército...'
    ],
  },
  sh: {
    name: 'O Seriado dos Heróis', sub: 'O seriado de super-heróis que prendeu vocês dentro de um gibi', cover: 'sh-10', year: '1940',
    heroes: range('sh', 1, 7),
    fita: () => range('sh', 16, 33),
    bosses: () => ['sh-08', 'sh-09', 'sh-10'], secret: 'sh-11',
    actions: BASE_ACTIONS.concat(['sh-34', 'sh-35', 'sh-36']), specialAction: 'sh-37',
    missions: ['sh-38', 'sh-39', 'sh-40'],
    seladas: { rolo2: 'sh-41', borrao: 'base-48', fall2: 'sh-42', fall3: 'sh-43', fall11: 'sh-44', fita: 'sh-45' },
    features: { relogio: true, dupla: true, traps: true },
    story: [
      'Na última fileira, o Projecionista achou um rolo escrito à mão: "O Seriado dos Heróis – 12 capítulos". Ele riu e apertou o play.',
      'A tela piscou em vermelho, azul e amarelo... e os heróis do cinema caíram dentro de um gibi. Capas nas costas, máscaras no rosto, uma cidade inteira de papel embaixo dos pés.',
      'No alto da Torre do Relógio, uma risada metálica: DOUTOR PONTEIRO, o vilão com cabeça de despertador. Quando o relógio dele bater meia-noite, o tempo para para sempre.',
      'Cada capítulo termina com um herói em perigo. Continua no próximo capítulo!'
    ],
  },
};

const TABLE = {
  rolo: { 2: 4, 3: 5, 4: 5, 5: 6, 6: 6 },
  reveal: { 2: 1, 3: 2, 4: 2, 5: 2, 6: 3 },
};

function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
