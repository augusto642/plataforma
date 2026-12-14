import type { Exercise } from './piston';

export interface AnatomyPart {
  id: string;
  /** Texto exibido na linha de código. */
  token: string;
  name: string;
  explanation: string;
}

/** Partes de `for preco in precos:` e do corpo, na ordem em que aparecem. */
export const anatomy: AnatomyPart[] = [
  { id: 'for', token: 'for', name: 'Palavra-chave for', explanation: 'Inicia o laço. Avisa ao Python que o bloco logo abaixo será repetido.' },
  { id: 'var', token: 'preco', name: 'Variável do laço', explanation: 'Recebe um item da sequência a cada volta. O nome é escolha sua: prefira um que descreva um item só.' },
  { id: 'in', token: 'in', name: 'Palavra-chave in', explanation: 'Liga a variável do laço à sequência que será percorrida.' },
  { id: 'seq', token: 'precos', name: 'Sequência percorrida', explanation: 'De onde vêm os itens. Aqui é uma lista; o laço passa por ela do primeiro ao último item, em ordem.' },
  { id: 'colon', token: ':', name: 'Dois-pontos', explanation: 'Encerra a linha do for e indica que um bloco começa na linha seguinte. Sem ele, o Python acusa SyntaxError.' },
  { id: 'indent', token: '····', name: 'Indentação', explanation: 'Quatro espaços no início da linha. É a indentação que diz quais linhas pertencem ao laço.' },
  { id: 'body', token: 'total = total + preco', name: 'Corpo do laço', explanation: 'A instrução que se repete: executada uma vez para cada item, sempre com o valor atual de preco.' },
];

export const exercises: Exercise[] = [
  {
    id: 'soma-pontos',
    title: 'Some os pontos das fases',
    statement: 'A lista pontos guarda a pontuação de três fases de um jogo. Use um laço for para somar todos os valores em total. A última linha já mostra o resultado.',
    starter: 'pontos = [10, 20, 30]\ntotal = 0\n\n# Escreva o laço aqui\n\nprint(total)\n',
    expected: '60',
    hints: [
      'Que linha pede ao Python para passar por cada item de pontos? Compare com a linha do for no exemplo da aula.',
      'Dentro do laço, total precisa receber o valor que já tinha mais o item da volta atual.',
      'O corpo do laço fica na linha de baixo, com quatro espaços de recuo. print(total) continua sem recuo, para rodar uma vez só.',
    ],
    outputHints: {
      '0': 'total continuou em 0. Existe uma linha dentro do laço somando o item e guardando o resultado em total?',
      '30': '30 é só o último item. A linha do corpo está somando ao valor anterior de total ou substituindo esse valor?',
      '10\n30\n60': 'Os valores estão certos, mas print(total) está dentro do laço e roda a cada volta. Tire o recuo dessa linha para mostrar só o total final.',
    },
  },
  {
    id: 'conta-aprovados',
    title: 'Conte quem atingiu a meta',
    statement: 'A lista notas guarda quatro notas. Conte quantas são maiores ou iguais a 6 e guarde a contagem em aprovados. Você pode usar um if dentro do corpo do laço: ele fica indentado um nível a mais.',
    starter: 'notas = [7, 4, 9, 6]\naprovados = 0\n\n# Para cada nota que atingir a meta, some 1 em aprovados\n\nprint(aprovados)\n',
    expected: '3',
    hints: [
      'Comece percorrendo a lista: uma nota por volta.',
      'Dentro do laço, que condição separa as notas que atingiram a meta? Lembre que a nota 6 também conta.',
      'Quando a condição for verdadeira, aprovados aumenta em 1: aqui o acumulador conta, em vez de somar a nota.',
    ],
    outputHints: {
      '0': 'aprovados continuou em 0. A linha que soma 1 está dentro do if, e o if dentro do laço?',
      '4': '4 é a quantidade de notas. Falta a condição que deixa de fora a nota abaixo de 6.',
      '2': 'Faltou uma nota: 6 também atinge a meta. A comparação aceita valores iguais a 6?',
      '26': '26 é a soma das notas. O desafio pede contar: some 1 a cada nota aprovada, não o valor da nota.',
      '22': '22 é a soma das notas aprovadas. Para contar, some 1 em vez do valor da nota.',
    },
  },
];

export const glossary: { term: string; meaning: string }[] = [
  { term: 'Lista', meaning: 'Sequência de valores entre colchetes, separados por vírgula.' },
  { term: 'Laço (loop)', meaning: 'Estrutura que repete um bloco de instruções.' },
  { term: 'Volta (iteração)', meaning: 'Cada execução do corpo do laço, uma para cada item.' },
  { term: 'Variável do laço', meaning: 'Nome que recebe o item da volta atual.' },
  { term: 'Corpo', meaning: 'Linhas indentadas abaixo do for: o que se repete.' },
  { term: 'Acumulador', meaning: 'Variável criada antes do laço para guardar um resultado parcial, como uma soma ou contagem.' },
];

export const commonMistakes: { title: string; code: string; explanation: string }[] = [
  {
    title: 'Esquecer os dois-pontos',
    code: 'for preco in precos\n    total = total + preco',
    explanation: 'Sem os dois-pontos no fim da linha do for, o Python para com SyntaxError antes de executar qualquer linha.',
  },
  {
    title: 'Não indentar o corpo',
    code: 'for preco in precos:\ntotal = total + preco',
    explanation: 'O for exige ao menos uma linha indentada. Sem o recuo, o Python acusa IndentationError.',
  },
  {
    title: 'Criar o acumulador dentro do laço',
    code: 'for preco in precos:\n    total = 0\n    total = total + preco',
    explanation: 'total volta a 0 a cada volta. No fim, sobra apenas o último item, e não a soma.',
  },
];
