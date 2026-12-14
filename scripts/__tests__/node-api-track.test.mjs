import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { NODE_API_SNAPSHOTS, levelsForNodeApiCourses } from '../node-api-track-content.mjs';

const require = createRequire(new URL('../../apps/api/package.json', import.meta.url));
const ts = require('typescript');
const assertShim = 'console.assert = (ok, ...args) => { if (!ok) throw new Error(args.join(" ") || "Assertion failed"); };';

function runCase(code, expression) {
  const compiled = ts.transpileModule(`${assertShim}\n${code}\n${expression}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    reportDiagnostics: true,
  });

  assert.deepEqual(compiled.diagnostics, []);
  return spawnSync(process.execPath, ['--eval', compiled.outputText], { encoding: 'utf8', timeout: 5000 });
}

function typecheck(code) {
  const file = 'piston-content.ts';
  const options = { noEmit: true, types: [], target: ts.ScriptTarget.ES5 };
  const host = ts.createCompilerHost(options);
  const originalRead = host.readFile.bind(host);
  const originalExists = host.fileExists.bind(host);
  host.readFile = (name) => name === file ? code : originalRead(name);
  host.fileExists = (name) => name === file || originalExists(name);
  const program = ts.createProgram([file], options, host);
  return ts.getPreEmitDiagnostics(program).map((diagnostic) =>
    ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
}

test('soluções autorais satisfazem cada caso; código inicial não satisfaz todos', () => {
  for (const snapshot of NODE_API_SNAPSHOTS) {
    for (const activity of snapshot.activities) {
      const cases = `${activity.testCode}\n${activity.hiddenTests}`.split('\n').filter(Boolean);
      assert.ok(cases.length > 1, activity.slug);
      assert.deepEqual(typecheck(`${activity.referenceSolution}\n${cases.map((item) => `{ ${item} }`).join('\n')}`), [], activity.slug);
      for (const expression of cases) {
        const result = runCase(activity.referenceSolution, expression);
        assert.equal(result.status, 0, `${activity.slug}: ${expression}\n${result.stderr}`);
      }
      assert.ok(cases.some((expression) => runCase(activity.initialCode, expression).status !== 0), activity.slug);
    }
  }
});

test('classificação preserva curadoria e só inclui revisões autorais reconhecidas', () => {
  const courses = [
    { courseId: 'original', level: null },
    { courseId: 'curated', level: 'junior' },
    { courseId: 'changed', level: null },
    { courseId: 'unknown', level: null },
  ];
  const revisions = [
    { courseId: 'original', stageSlug: 'projeto-api', contentHash: 'expected' },
    { courseId: 'curated', stageSlug: 'projeto-api', contentHash: 'expected' },
    { courseId: 'changed', stageSlug: 'projeto-api', contentHash: 'different' },
    { courseId: 'unknown', stageSlug: 'unknown', contentHash: 'expected' },
  ];
  assert.deepEqual(levelsForNodeApiCourses(courses, revisions, { 'projeto-api': 'expected' }), ['mid', 'junior', null, null]);
});
