// Conteúdo autoral em rascunho. A publicação exige revisão e execução no Piston.
export const NODE_API_TRACK = {
  slug: 'backend-node-typescript',
  title: 'Fundamentos de API com Node.js e TypeScript',
};

const exercise = {
  slug: 'validar-titulo',
  title: 'Validar dados recebidos pela API',
  description: 'Implemente validarTitulo(valor). Retorne o texto sem espaços nas extremidades quando tiver de 1 a 80 caracteres; caso contrário, retorne null. A entrada pode ser de qualquer tipo.',
  instructions: 'Implemente apenas a função solicitada. Os testes verificam entradas válidas, tipos incorretos e limites.',
  language: 'typescript',
  initialCode: 'function validarTitulo(valor: unknown): string | null {\n  return null;\n}\n',
  referenceSolution: 'function validarTitulo(valor: unknown): string | null {\n  if (typeof valor !== "string") return null;\n  const titulo = valor.trim();\n  return titulo.length >= 1 && titulo.length <= 80 ? titulo : null;\n}\n',
  testCode: 'console.assert(validarTitulo("  Estudar  ") === "Estudar");\nconsole.assert(validarTitulo("") === null);',
  hiddenTests: 'console.assert(validarTitulo(null) === null);\nconsole.assert(validarTitulo(42) === null);\nconsole.assert(validarTitulo(new Array(81).join("a")) === new Array(81).join("a"));\nconsole.assert(validarTitulo(new Array(82).join("a")) === null);',
  conceptTags: ['funcoes', 'entrada-e-strings'],
  lessonPayload: { activityKind: 'exercise', reviewStatus: 'draft', authorship: 'original-ai-assisted' },
};

const project = {
  slug: 'api-tarefas',
  title: 'Projeto: API HTTP de tarefas',
  description: 'Crie uma API HTTP em Node.js/TypeScript. POST /tarefas recebe JSON { titulo } e devolve status 201 com a tarefa criada, incluindo id numérico sequencial a partir de 1, titulo sem espaços nas extremidades e concluida=false. O título deve ter de 1 a 80 caracteres após remover espaços; entradas inválidas devolvem status 400. GET /tarefas devolve status 200 e uma cópia da lista e das tarefas. PATCH /tarefas/{id} recebe JSON { concluida: boolean }; atualiza uma tarefa existente e devolve status 200 e uma cópia da tarefa, ou status 404 para id inexistente. Corpo inválido ou JSON malformado devolve 400; corpos maiores que 4096 bytes devolvem 413. Outras rotas devolvem 404. Respostas usam JSON e erros têm corpo null. Os dados ficam somente na memória de cada instância.',
  instructions: 'Implemente criarApi(), criarHandler() e criarServidor(). O núcleo criarApi(): (metodo: string, caminho: string, corpo?: unknown) => { status: number; corpo: unknown } pode ser reaproveitado da atividade anterior. criarHandler() retorna um manipulador HTTP com estado próprio; criarServidor() usa node:http.createServer com esse manipulador, sem chamar listen. Os testes simulam requisições e respostas Node.js, sem abrir rede. Persistência, autenticação e deploy não fazem parte desta avaliação.',
  language: 'typescript',
  initialCode: `type Requisicao = { method?: string; url?: string; on(evento: string, callback: (chunk?: unknown) => void): unknown };
type Resposta = { writeHead(status: number, headers: Record<string, string>): unknown; end(corpo: string): unknown };
declare function require(nome: 'node:http'): { createServer(handler: (req: Requisicao, res: Resposta) => void): { listen: unknown; emit(evento: string, ...args: unknown[]): boolean } };
function criarApi(): (metodo: string, caminho: string, corpo?: unknown) => { status: number; corpo: unknown } {
  return () => ({ status: 501, corpo: null });
}
function criarHandler(): (req: Requisicao, res: Resposta) => void {
  return (_req, res) => { res.writeHead(501, { 'content-type': 'application/json' }); res.end('null'); };
}
function criarServidor() { return require('node:http').createServer(criarHandler()); }
`,
  referenceSolution: `type Requisicao = { method?: string; url?: string; on(evento: string, callback: (chunk?: unknown) => void): unknown };
type Resposta = { writeHead(status: number, headers: Record<string, string>): unknown; end(corpo: string): unknown };
declare function require(nome: 'node:http'): { createServer(handler: (req: Requisicao, res: Resposta) => void): { listen: unknown; emit(evento: string, ...args: unknown[]): boolean } };
declare const Buffer: { from(value: string): Uint8Array; concat(chunks: Uint8Array[]): { toString(encoding: 'utf8'): string } };
function criarApi(): (metodo: string, caminho: string, corpo?: unknown) => { status: number; corpo: unknown } {
  const tarefas: Array<{ id: number; titulo: string; concluida: boolean }> = [];
  let proximoId = 1;
  return (metodo, caminho, corpo) => {
    if (metodo === "GET" && caminho === "/tarefas") return { status: 200, corpo: tarefas.map((t) => ({ ...t })) };
    if (metodo === "POST" && caminho === "/tarefas") {
      if (!corpo || typeof corpo !== "object" || Array.isArray(corpo) || !("titulo" in corpo) || typeof corpo.titulo !== "string") return { status: 400, corpo: null };
      const titulo = corpo.titulo.trim();
      if (!titulo || titulo.length > 80) return { status: 400, corpo: null };
      const tarefa = { id: proximoId++, titulo, concluida: false };
      tarefas.push(tarefa);
      return { status: 201, corpo: { ...tarefa } };
    }
    const rota = /^\\/tarefas\\/([1-9][0-9]*)$/.exec(caminho);
    if (metodo === "PATCH" && rota) {
      const tarefa = tarefas.filter((t) => String(t.id) === rota[1])[0];
      if (!tarefa) return { status: 404, corpo: null };
      if (!corpo || typeof corpo !== "object" || Array.isArray(corpo) || !("concluida" in corpo) || typeof corpo.concluida !== "boolean") return { status: 400, corpo: null };
      tarefa.concluida = corpo.concluida;
      return { status: 200, corpo: { ...tarefa } };
    }
    return { status: 404, corpo: null };
  };
}
function criarHandler(): (req: Requisicao, res: Resposta) => void {
  const api = criarApi();
  return (req, res) => {
    let tamanho = 0;
    let encerrado = false;
    const partes: Uint8Array[] = [];
    const responder = (status: number, corpo: unknown) => {
      if (encerrado) return;
      encerrado = true;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(corpo));
    };
    req.on('data', (chunk) => {
      if (encerrado) return;
      if (typeof chunk !== 'string' && !(chunk instanceof Uint8Array)) { responder(400, null); return; }
      const bytes = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      tamanho += bytes.length;
      if (tamanho > 4096) { responder(413, null); return; }
      partes.push(bytes);
    });
    req.on('error', () => responder(400, null));
    req.on('end', () => {
      if (encerrado) return;
      const texto = Buffer.concat(partes).toString('utf8');
      let corpo: unknown;
      if (texto) {
        try { corpo = JSON.parse(texto); } catch { responder(400, null); return; }
      }
      const resultado = api(req.method ?? '', req.url ?? '', corpo);
      responder(resultado.status, resultado.corpo);
    });
  };
}
function criarServidor() { return require('node:http').createServer(criarHandler()); }
`,
  testCode: [
    'const api = criarApi(); const criada = api("POST", "/tarefas", { titulo: "  Estudar  " }); console.assert(criada.status === 201 && JSON.stringify(criada.corpo) === JSON.stringify({ id: 1, titulo: "Estudar", concluida: false }));',
    'const api = criarApi(); console.assert(api("POST", "/tarefas", { titulo: " " }).status === 400);',
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); console.assert(JSON.stringify(api("GET", "/tarefas").corpo) === JSON.stringify([{ id: 1, titulo: "A", concluida: false }]));',
    `const h = criarHandler(); const eventos: Record<string, (chunk?: unknown) => void> = {}; let status = 0; let saida = ''; let tipo = ''; const req = { method: 'POST', url: '/tarefas', on: (evento: string, fn: (chunk?: unknown) => void) => { eventos[evento] = fn; } }; const res = { writeHead: (s: number, headers: Record<string, string>) => { status = s; tipo = headers['content-type']; }, end: (s: string) => { saida = s; } }; h(req, res); eventos.data('{"titulo":"  A  "}'); eventos.end(); console.assert(status === 201 && tipo === 'application/json' && JSON.parse(saida).titulo === 'A');`,
    `console.assert(typeof criarServidor().listen === 'function');`,
    `const servidor = criarServidor(); const eventos: Record<string, (chunk?: unknown) => void> = {}; let status = 0; const req = { method: 'GET', url: '/tarefas', on: (e: string, f: (chunk?: unknown) => void) => { eventos[e] = f; } }; const res = { writeHead: (s: number) => { status = s; }, end: (_s: string) => {} }; servidor.emit('request', req, res); eventos.end(); console.assert(status === 200);`,
  ].map((expression) => `{ ${expression} }`).join('\n'),
  hiddenTests: [
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); console.assert(api("PATCH", "/tarefas/1", { concluida: true }).status === 200 && JSON.stringify(api("GET", "/tarefas").corpo) === JSON.stringify([{ id: 1, titulo: "A", concluida: true }]));',
    'const api = criarApi(); console.assert(api("PATCH", "/tarefas/1", { concluida: true }).status === 404);',
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); console.assert(api("PATCH", "/tarefas/1", { concluida: "true" }).status === 400);',
    'const api = criarApi(); console.assert(api("POST", "/tarefas", null).status === 400 && api("GET", "/outra").status === 404);',
    'const api = criarApi(); console.assert(api("POST", "/tarefas", { titulo: new Array(82).join("a") }).status === 400 && api("POST", "/tarefas", { titulo: 2 }).status === 400);',
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); console.assert(JSON.stringify(api("POST", "/tarefas", { titulo: "B" }).corpo) === JSON.stringify({ id: 2, titulo: "B", concluida: false }));',
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); console.assert(api("PATCH", "/tarefas/01", { concluida: true }).status === 404 && api("DELETE", "/tarefas/1").status === 404);',
    'const api = criarApi(); const tarefa = api("POST", "/tarefas", { titulo: "A" }).corpo as { titulo: string }; tarefa.titulo = "alterado"; console.assert(JSON.stringify(api("GET", "/tarefas").corpo) === JSON.stringify([{ id: 1, titulo: "A", concluida: false }]));',
    'const a = criarApi(); const b = criarApi(); a("POST", "/tarefas", { titulo: "A" }); console.assert(JSON.stringify(b("GET", "/tarefas").corpo) === "[]");',
    'const api = criarApi(); api("POST", "/tarefas", { titulo: "A" }); const lista = api("GET", "/tarefas").corpo as Array<{ titulo: string }>; lista[0].titulo = "alterado"; console.assert(JSON.stringify(api("GET", "/tarefas").corpo) === JSON.stringify([{ id: 1, titulo: "A", concluida: false }]));',
    `const h = criarHandler(); const eventos: Record<string, (chunk?: unknown) => void> = {}; let status = 0; let saida = ''; const req = { method: 'POST', url: '/tarefas', on: (e: string, f: (chunk?: unknown) => void) => { eventos[e] = f; } }; const res = { writeHead: (s: number) => { status = s; }, end: (s: string) => { saida = s; } }; h(req, res); eventos.data('{'); eventos.end(); console.assert(status === 400 && saida === 'null');`,
    `const h = criarHandler(); const eventos: Record<string, (chunk?: unknown) => void> = {}; let status = 0; let respostas = 0; const req = { method: 'POST', url: '/tarefas', on: (e: string, f: (chunk?: unknown) => void) => { eventos[e] = f; } }; const res = { writeHead: (s: number) => { status = s; }, end: () => { respostas++; } }; h(req, res); eventos.data(new Array(4098).join('a')); eventos.end(); console.assert(status === 413 && respostas === 1);`,
    `const h = criarHandler(); const pedir = (method: string, url: string, body: string) => { const eventos: Record<string, (chunk?: unknown) => void> = {}; let status = 0; let saida = ''; h({ method, url, on: (e, f) => { eventos[e] = f; } }, { writeHead: (s) => { status = s; }, end: (s) => { saida = s; } }); if (body) eventos.data(body); eventos.end(); return { status, corpo: JSON.parse(saida) }; }; pedir('POST', '/tarefas', '{"titulo":"A"}'); console.assert(pedir('PATCH', '/tarefas/1', '{"concluida":true}').status === 200 && pedir('GET', '/tarefas', '').corpo[0].concluida === true);`,
  ].map((expression) => `{ ${expression} }`).join('\n'),
  conceptTags: ['funcoes', 'condicionais', 'listas'],
  lessonPayload: { activityKind: 'project', reviewStatus: 'draft', authorship: 'original-ai-assisted' },
};

export const NODE_API_SNAPSHOTS = [
  { trackSlug: NODE_API_TRACK.slug, stageSlug: 'validacao-api', title: 'Validação de entradas', order: 1, segmentVersion: 1, activities: [exercise] },
  { trackSlug: NODE_API_TRACK.slug, stageSlug: 'projeto-api', title: 'Projeto de API de tarefas', order: 2, segmentVersion: 1, activities: [project] },
];

export function levelsForNodeApiCourses(courses, revisions, approvedHashes) {
  const knownCourses = new Set(revisions
    .filter((revision) => Object.hasOwn(approvedHashes, revision.stageSlug)
      && typeof revision.contentHash === 'string'
      && approvedHashes[revision.stageSlug] === revision.contentHash)
    .map((revision) => revision.courseId));
  return courses.map((course) => course.level ?? (knownCourses.has(course.courseId) ? 'mid' : null));
}
