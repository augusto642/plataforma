export interface LessonScene {
  line: number;
  title: string;
  detail: string;
  memory: { name: string; value: string }[];
  output?: string;
  input?: string;
  action?: { label: string; expression: string; result: string };
}

export interface LessonStep {
  eyebrow: string;
  nav: string;
  duration: string;
  title: string;
  intro: string;
  conceptTitle: string;
  concept: string;
  example: string;
  output: string;
  input?: string;
  tip: string;
  lineNotes: string[];
  mistake: string;
  challenge: string;
  challengeAnswer: string;
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  optionFeedback: (string | null)[];
  scenes: LessonScene[];
}

export const steps: LessonStep[] = [
  {
    eyebrow: 'CONCEITO 01',
    nav: 'Guardando informações',
    duration: '4 min',
    title: 'Dê um nome ao que você quer guardar.',
    intro: 'Imagine que seu programa vai dar boas-vindas a alguém. Primeiro, ele precisa guardar o nome para poder usá-lo depois. Em Python, uma variável associa um nome a um valor.',
    conceptTitle: 'Uma etiqueta para um valor',
    concept: 'Para guardar um valor, escreva o nome da variável, o sinal = e o valor, nessa ordem. Aqui, nome passa a se referir ao texto "Ana". Esse = é uma atribuição: ele guarda o valor; não está perguntando se os dois lados são iguais.',
    example: 'nome = "Ana"\nprint(nome)',
    output: 'Ana',
    tip: 'Aspas delimitam o texto que será guardado. Para consultar a variável, escreva seu nome sem aspas: nome.',
    lineNotes: ['Atribui o texto "Ana" ao nome da variável.', 'Consulta o valor associado a nome e o mostra na tela.'],
    mistake: 'Em print("nome"), as aspas fazem de nome um texto literal: a tela mostra a palavra nome. Em print(nome), sem aspas, Python procura o valor guardado na variável.',
    challenge: 'Troque "Ana" por "Bia" na primeira linha. O que a segunda linha mostrará? Explique o que mudou.',
    challengeAnswer: 'Mostrará Bia. A atribuição agora associa o texto "Bia" a nome, e print(nome) consulta o valor atual.',
    question: 'Ao chegar a print(nome), que valor a variável nome contém?',
    options: ['O texto "Ana"', 'A palavra nome', 'O número 1'],
    correct: 0,
    explanation: 'A linha de atribuição guardou o texto "Ana" em nome. A variável é o nome usado para acessar esse valor.',
    optionFeedback: [null, 'A palavra nome identifica a variável; ela não é o texto atribuído a ela.', 'O exemplo atribui um texto entre aspas, não um número.'],
    scenes: [
      { line: 0, title: 'Tudo pronto', detail: 'Vamos seguir o exemplo original, uma linha por vez.', memory: [] },
      { line: 1, title: 'O nome fica guardado', detail: 'A atribuição associa o texto "Ana" à variável nome.', memory: [{ name: 'nome', value: '"Ana"' }] },
      { line: 2, title: 'A variável é consultada', detail: 'print(nome) lê o valor associado e mostra Ana.', memory: [{ name: 'nome', value: '"Ana"' }], output: 'Ana' },
    ],
  },
  {
    eyebrow: 'CONCEITO 02',
    nav: 'Mostrando na tela',
    duration: '4 min',
    title: 'Mostre sua mensagem na tela.',
    intro: 'Já vimos como guardar um valor. Agora, como o programa pode compartilhar uma mensagem com quem está usando? Com print(), ele mostra um valor na tela.',
    conceptTitle: 'Da variável para a tela',
    concept: 'Dentro dos parênteses de print(), coloque o que quer mostrar: uma variável, um texto entre aspas ou até mais de um valor separados por vírgula. Neste exemplo, print() consulta mensagem.',
    example: 'mensagem = "Olá, mundo!"\nprint(mensagem)',
    output: 'Olá, mundo!',
    tip: 'As aspas mudam o que print() recebe: print(mensagem) consulta a variável; print("mensagem") mostra literalmente a palavra mensagem.',
    lineNotes: ['Associa o texto "Olá, mundo!" à variável mensagem.', 'Consulta mensagem e mostra o texto que ela guarda.'],
    mistake: 'Confira cada letra do nome: mensagem e menssagem são nomes diferentes. Se menssagem não tiver sido criada, tentar consultá-la causa um NameError.',
    challenge: 'Sem criar variável, escreva uma linha que mostre exatamente o texto Bem-vinda! na tela.',
    challengeAnswer: 'Use print("Bem-vinda!"). As aspas marcam o texto e os parênteses indicam o valor que print() deve mostrar.',
    question: 'O que acontece quando print(mensagem) é executado neste exemplo?',
    options: ['Altera a variável', 'Mostra o valor da variável', 'Apaga a mensagem'],
    correct: 1,
    explanation: 'A variável mensagem guarda "Olá, mundo!". print() consulta esse valor e o mostra; não altera nem apaga a variável.',
    optionFeedback: ['print() mostra o valor; não faz uma nova atribuição.', null, 'Mostrar um valor não apaga o conteúdo da variável.'],
    scenes: [
      { line: 0, title: 'Tudo pronto', detail: 'Acompanhe o caminho do texto até a saída de referência.', memory: [] },
      { line: 1, title: 'A mensagem fica guardada', detail: 'O texto "Olá, mundo!" é associado à variável mensagem.', memory: [{ name: 'mensagem', value: '"Olá, mundo!"' }] },
      { line: 2, title: 'A mensagem é mostrada', detail: 'print() consulta a variável e mostra o valor guardado.', memory: [{ name: 'mensagem', value: '"Olá, mundo!"' }], output: 'Olá, mundo!' },
    ],
  },
  {
    eyebrow: 'CONCEITO 03',
    nav: 'Textos e números',
    duration: '5 min',
    title: 'Texto ou número? O tipo faz diferença.',
    intro: 'Uma mensagem e uma pontuação podem parecer apenas valores, mas Python distingue seus tipos. Essa diferença importa quando você faz contas.',
    conceptTitle: 'Cada valor tem seu tipo',
    concept: 'Um valor entre aspas, como "3", é texto (string). Sem aspas, 3 é um número inteiro (int). O inteiro pode ser somado matematicamente; o texto não é automaticamente convertido em número.',
    example: 'pontos = 3\npontos = pontos + 2\nprint(pontos)',
    output: '5',
    tip: 'A expressão pontos + 2 usa o valor atual de pontos. O resultado é associado novamente a pontos, substituindo o valor anterior.',
    lineNotes: ['Associa o inteiro 3 à variável pontos.', 'Calcula pontos + 2 e associa o resultado, 5, novamente a pontos.', 'Consulta e mostra o valor atualizado de pontos.'],
    mistake: '"3" + 2 não soma: "3" é texto e 2 é inteiro, então Python sinaliza um erro de tipo. Para somar, use inteiros, como 3 + 2.',
    challenge: 'Imagine que pontos começa em 3 e você soma mais 4. Qual valor fica guardado? Como você chegou a ele?',
    challengeAnswer: 'Fica guardado 7: some o valor inicial, 3, aos 4 pontos recebidos (3 + 4).',
    question: 'Depois de executar a segunda linha, qual inteiro está associado a pontos?',
    options: ['3', '5', '"3"'],
    correct: 1,
    explanation: 'pontos começa como inteiro 3. A segunda linha calcula 3 + 2 e guarda o inteiro 5 no mesmo nome.',
    optionFeedback: ['3 era o valor inicial; considere também a soma da segunda linha.', null, 'Além da soma, repare que pontos contém um inteiro, sem aspas.'],
    scenes: [
      { line: 0, title: 'Tudo pronto', detail: 'Veja como a pontuação muda a cada linha.', memory: [] },
      { line: 1, title: 'Pontuação inicial', detail: 'pontos recebe o inteiro 3.', memory: [{ name: 'pontos', value: '3' }] },
      { line: 2, title: 'A conta atualiza o valor', detail: 'Python calcula 3 + 2 e associa o inteiro 5 a pontos.', memory: [{ name: 'pontos', value: '5' }], action: { label: 'CÁLCULO', expression: '3 + 2', result: '5' } },
      { line: 3, title: 'O total aparece', detail: 'print(pontos) consulta o valor atualizado, 5.', memory: [{ name: 'pontos', value: '5' }], output: '5' },
    ],
  },
  {
    eyebrow: 'CONCEITO 04',
    nav: 'Recebendo uma entrada',
    duration: '4 min',
    title: 'Deixe a pessoa responder.',
    intro: 'Um programa de boas-vindas fica mais pessoal quando recebe um nome digitado. input() lê essa resposta para que o programa possa usá-la.',
    conceptTitle: 'Lendo com input()',
    concept: 'input() espera uma linha digitada e devolve esse conteúdo como texto. A atribuição associa o texto a uma variável; depois, o programa pode consultá-lo. Neste exemplo não há mensagem dentro de input(), então a entrada é digitada quando o programa a solicita.',
    example: 'nome = input()\nprint("Olá,", nome)',
    input: 'Ana',
    output: 'Olá, Ana',
    tip: 'Mesmo que a pessoa digite 3, input() devolve o texto "3". Para fazer contas com uma entrada numérica, converta-a explicitamente, por exemplo com int(), se ela representar um inteiro válido.',
    lineNotes: ['input() lê a linha digitada e a atribuição associa o texto recebido a nome.', 'Mostra a saudação e o valor de nome, separados por um espaço.'],
    mistake: 'Não trate automaticamente uma entrada como número. Se a pessoa digitar 3, nome guarda o texto "3"; antes de somá-lo, seria preciso convertê-lo com int(nome), desde que a entrada seja um inteiro válido.',
    challenge: 'Imagine que, neste exemplo, a pessoa digite Bia em vez de Ana. Qual seria a saudação e de onde viria o nome?',
    challengeAnswer: 'A saudação de referência será "Olá, Bia": input() recebe Bia, nome guarda esse texto e print() o inclui na mensagem.',
    question: 'Se a pessoa digitar 3 em input(), qual valor a variável receberá?',
    options: ['Sempre um número inteiro', 'Um texto', 'Uma variável chamada input'],
    correct: 1,
    explanation: 'input() devolve uma string. Portanto, ao digitar 3, a variável recebe o texto "3", não o inteiro 3.',
    optionFeedback: ['input() não converte automaticamente os dígitos em inteiro.', null, 'input() é a função de leitura; o valor recebido é associado à variável nome.'],
    scenes: [
      { line: 0, title: 'Tudo pronto', detail: 'Para acompanhar o exemplo, a entrada de referência é Ana.', memory: [], input: 'Ana' },
      { line: 1, title: 'A resposta é guardada', detail: 'input() lê o texto Ana e o associa à variável nome.', memory: [{ name: 'nome', value: '"Ana"' }], input: 'Ana' },
      { line: 2, title: 'A saudação usa a resposta', detail: 'print() mostra "Olá," e o valor de nome, separados por um espaço.', memory: [{ name: 'nome', value: '"Ana"' }], input: 'Ana', output: 'Olá, Ana' },
    ],
  },
  {
    eyebrow: 'CONCEITO 05',
    nav: 'Tomando decisões',
    duration: '5 min',
    title: 'Confira a meta antes de comemorar.',
    intro: 'A pontuação pode desbloquear uma mensagem de conquista. Mas ela só deve aparecer quando a meta for alcançada. if permite que o programa siga essa condição.',
    conceptTitle: 'Se a condição for verdadeira...',
    concept: 'Depois de if, escreva uma comparação e dois-pontos. O bloco indentado logo abaixo só é executado quando a comparação é verdadeira. Aqui, >= significa "maior ou igual".',
    example: 'pontos = 5\nif pontos >= 5:\n    print("Meta atingida!")',
    output: 'Meta atingida!',
    tip: 'Os espaços no início da linha formam a indentação. Ela mostra que print() pertence ao bloco do if e depende da condição.',
    lineNotes: ['Associa o inteiro 5 à variável pontos.', 'Verifica se pontos é maior ou igual a 5; os dois-pontos iniciam o bloco.', 'Só mostra a mensagem quando a condição é verdadeira; a indentação marca o bloco.'],
    mistake: 'Os dois-pontos encerram a condição, e a indentação marca o bloco que depende dela. Sem os dois, o bloco não fica definido corretamente; se a condição for falsa, a linha indentada é simplesmente pulada.',
    challenge: 'A meta continua sendo 5. Se pontos valer 3, a mensagem aparece? O que aconteceria com pontos igual a 5?',
    challengeAnswer: 'Com 3, a mensagem não aparece, pois 3 >= 5 é falso. Com 5, aparece: >= inclui o próprio limite da meta.',
    question: 'O que precisa ser verdade para print("Meta atingida!") ser executado?',
    options: ['A comparação pontos >= 5 seja verdadeira', 'Qualquer valor esteja guardado em pontos', 'print() esteja no programa, mesmo fora da condição'],
    correct: 0,
    explanation: 'pontos vale 5, então pontos >= 5 é verdadeiro. O bloco indentado só roda quando essa comparação é verdadeira.',
    optionFeedback: [null, 'Não basta haver um valor: ele precisa satisfazer a comparação.', 'Neste exemplo, print() está dentro do bloco e depende da condição.'],
    scenes: [
      { line: 0, title: 'Tudo pronto', detail: 'Acompanhe a verificação da meta antes da mensagem.', memory: [] },
      { line: 1, title: 'Pontuação atual', detail: 'pontos recebe o inteiro 5.', memory: [{ name: 'pontos', value: '5' }] },
      { line: 2, title: 'A meta é conferida', detail: '5 >= 5 é verdadeiro; o bloco indentado pode ser executado.', memory: [{ name: 'pontos', value: '5' }], action: { label: 'CONDIÇÃO', expression: '5 >= 5', result: 'Verdadeiro' } },
      { line: 3, title: 'A mensagem aparece', detail: 'Como a condição é verdadeira, print() mostra a conquista.', memory: [{ name: 'pontos', value: '5' }], action: { label: 'CONDIÇÃO', expression: '5 >= 5', result: 'Verdadeiro' }, output: 'Meta atingida!' },
    ],
  },
];
