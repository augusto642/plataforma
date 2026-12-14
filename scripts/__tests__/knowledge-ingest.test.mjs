import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { ingestBatch, ingestFile, readSourceText } from '../knowledge-ingest.mjs';
import { validateKnowledge } from '../validate-knowledge.mjs';

function fixture(mimeType = 'text/plain') {
  const root = mkdtempSync(join(tmpdir(), 'knowledge-ingest-test-'));
  const contentDir = join(root, 'content');
  mkdirSync(join(contentDir, 'knowledge'), { recursive: true });
  writeFileSync(join(contentDir, 'concept-spine.json'), JSON.stringify({ modules: [{ tag: 'funcoes' }] }));
  writeFileSync(join(contentDir, 'knowledge', 'course-map.json'), JSON.stringify({
    mappings: [{ courseSlug: 'python', courseName: 'Python' }],
  }));
  const meta = { id: 'abc-123', name: 'Aula', mimeType, size: '4', modifiedTime: '2026-01-01T00:00:00Z' };
  const entry = { driveFileId: meta.id, fileName: meta.name, mimeType, sizeBytes: 4, modifiedTime: meta.modifiedTime, status: 'pending' };
  const approval = { driveFileId: meta.id, courseSlug: 'python', license: 'autorização documentada', processingAuthorized: true, externalProcessingAuthorized: true };
  const summary = { summary: 'Resumo próprio.', topics: ['funcoes'], prerequisites: [], keyExamples: [], difficulty: 'beginner' };
  const drive = {
    getFileMetadata: async () => ({ ...meta }),
    downloadFile: async (_id, path, _size, { maxBytes }) => {
      assert.ok(maxBytes > 0);
      writeFileSync(path, 'dado');
    },
  };
  return { root, contentDir, meta, entry, approval, summary, drive };
}

for (const mimeType of ['text/plain', 'application/pdf', 'video/mp4']) {
  test(`gera rascunho validado para ${mimeType} sem persistir o texto`, async () => {
    const f = fixture(mimeType);
    try {
      const readText = async () => 'material privado transitório';
      const summarize = async () => f.summary;
      const result = await ingestFile({ ...f, readText, summarize });
      const file = join(f.contentDir, 'knowledge', 'lessons', 'python', `${result.lessonId.split('/')[1]}.json`);
      const raw = readFileSync(file, 'utf8');
      assert.doesNotMatch(raw, /material privado transitório/);
      assert.equal(JSON.parse(raw).reviewStatus, 'draft');
      assert.deepEqual(validateKnowledge(f.contentDir).failures, []);
      assert.equal((await ingestFile({ ...f, readText, summarize })).existing, true);
    } finally { rmSync(f.root, { recursive: true, force: true }); }
  });
}

test('exige autorização antes de consultar ou baixar fonte', async () => {
  const f = fixture();
  try {
    let queried = false;
    f.drive.getFileMetadata = async () => { queried = true; return f.meta; };
    await assert.rejects(ingestFile({ ...f, approval: { ...f.approval, externalProcessingAuthorized: false } }), (error) => error.stage === 'autorizacao');
    assert.equal(queried, false);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('não resume nem publica quando o arquivo muda durante o download', async () => {
  const f = fixture();
  try {
    let calls = 0, summarized = false;
    f.drive.getFileMetadata = async () => ({ ...f.meta, modifiedTime: ++calls === 1 ? f.meta.modifiedTime : '2026-02-01T00:00:00Z' });
    await assert.rejects(ingestFile({ ...f, readText: async () => 'texto', summarize: async () => { summarized = true; return f.summary; } }), (error) => error.stage === 'metadados');
    assert.equal(summarized, false);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('rejeita resumo com tópico fora do acervo antes de gravar', async () => {
  const f = fixture();
  try {
    await assert.rejects(ingestFile({ ...f, readText: async () => 'texto', summarize: async () => ({ ...f.summary, topics: ['desconhecido'] }) }), (error) => error.stage === 'validacao');
    assert.deepEqual(validateKnowledge(f.contentDir).failures, []);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('extrai texto de notas UTF-8 sem converter caracteres inválidos silenciosamente', async () => {
  const f = fixture();
  try {
    const path = join(f.root, 'note.txt');
    writeFileSync(path, 'Olá');
    assert.equal(await readSourceText(path, 'text/plain'), 'Olá');
    writeFileSync(path, Buffer.from([0xff]));
    await assert.rejects(readSourceText(path, 'text/plain'));
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('exporta documento Google como texto, sem depender de tamanho do binário', async () => {
  const f = fixture('application/vnd.google-apps.document');
  try {
    delete f.meta.size;
    delete f.entry.sizeBytes;
    let exported = false;
    f.drive.exportDocumentText = async (_id, path, { maxBytes }) => {
      exported = true;
      assert.equal(maxBytes, 2 * 1024 * 1024);
      writeFileSync(path, 'Nota');
    };
    const result = await ingestFile({ ...f, summarize: async () => f.summary });
    assert.ok(exported);
    assert.equal(result.existing, false);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('extrai texto de um PDF real quando pdftotext está instalado', async (t) => {
  if (spawnSync('pdftotext', ['-v']).error) return t.skip('pdftotext indisponível');
  const f = fixture();
  try {
    const stream = 'BT /F1 14 Tf 50 700 Td (Teste de funcoes) Tj ET';
    const objects = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    ];
    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (const [index, object] of objects.entries()) {
      offsets.push(Buffer.byteLength(pdf));
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    }
    const xref = Buffer.byteLength(pdf);
    pdf += `xref\n0 ${offsets.length}\n0000000000 65535 f \n`;
    for (const offset of offsets.slice(1)) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const path = join(f.root, 'document.pdf');
    writeFileSync(path, pdf);
    assert.match(await readSourceText(path, 'application/pdf'), /Teste de funcoes/);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('lote persiste falhas por etapa e evita processar novamente a mesma revisão', async () => {
  const f = fixture();
  try {
    const state = { version: 1, files: Object.create(null) };
    const args = {
      registry: { records: [f.entry] }, approvals: new Map([[f.entry.driveFileId, f.approval]]),
      state, statePath: join(f.root, 'state.json'), contentDir: f.contentDir, drive: f.drive, limit: 5,
      readText: async () => 'fonte', summarize: async () => { throw new Error('dado sensível não deve ir ao estado'); },
    };
    assert.deepEqual(await ingestBatch(args), { attempted: 1, failed: 1 });
    const failed = readFileSync(args.statePath, 'utf8');
    assert.equal(JSON.parse(failed).files[f.entry.driveFileId].stage, 'resumo');
    assert.doesNotMatch(failed, /dado sensível/);
    args.summarize = async () => f.summary;
    assert.deepEqual(await ingestBatch(args), { attempted: 1, failed: 0 });
    assert.deepEqual(await ingestBatch(args), { attempted: 0, failed: 0 });
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('um arquivo com falha anterior não bloqueia arquivos novos quando o lote é limitado', async () => {
  const f = fixture();
  try {
    const newEntry = { ...f.entry, driveFileId: 'new-id' };
    const newApproval = { ...f.approval, driveFileId: 'new-id' };
    const state = { version: 1, files: { [f.entry.driveFileId]: { status: 'failed' } } };
    const queried = [];
    const drive = {
      ...f.drive,
      getFileMetadata: async (id) => { queried.push(id); return { ...f.meta, id }; },
    };
    const result = await ingestBatch({
      registry: { records: [f.entry, newEntry] },
      approvals: new Map([[f.entry.driveFileId, f.approval], [newEntry.driveFileId, newApproval]]),
      state, statePath: join(f.root, 'state.json'), contentDir: f.contentDir, drive, limit: 1,
      readText: async () => 'fonte', summarize: async () => f.summary,
    });

    assert.deepEqual(result, { attempted: 1, failed: 0 });
    assert.ok(queried.length > 0);
    assert.ok(queried.every((id) => id === 'new-id'));
    assert.equal(state.files['new-id'].status, 'completed');
    assert.equal(state.files[f.entry.driveFileId].status, 'failed');
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});

test('preserva a última versão processada para comparação após mudança e falha', async () => {
  const f = fixture();
  try {
    const state = { version: 1, files: Object.create(null) };
    const args = {
      registry: { records: [f.entry] }, approvals: new Map([[f.entry.driveFileId, f.approval]]),
      state, statePath: join(f.root, 'state.json'), contentDir: f.contentDir, drive: f.drive, limit: 1,
      readText: async () => 'fonte', summarize: async () => f.summary,
    };
    await ingestBatch(args);
    const original = { revision: state.files[f.entry.driveFileId].revision, lessonId: state.files[f.entry.driveFileId].lessonId };
    f.entry.modifiedTime = '2026-02-01T00:00:00Z';
    f.meta.modifiedTime = f.entry.modifiedTime;
    args.summarize = async () => { throw new Error('falha'); };
    await ingestBatch(args);
    assert.deepEqual(state.files[f.entry.driveFileId].previous, original);
    args.summarize = async () => f.summary;
    await ingestBatch(args);
    assert.deepEqual(state.files[f.entry.driveFileId].previous, original);
    assert.notEqual(state.files[f.entry.driveFileId].lessonId, original.lessonId);
  } finally { rmSync(f.root, { recursive: true, force: true }); }
});
