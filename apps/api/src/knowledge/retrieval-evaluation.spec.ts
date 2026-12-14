import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FileKnowledgeRepository, resolveKnowledgeContentDir } from './knowledge.service';
import { evaluateKnowledgeRetrieval, type RetrievalEvaluationCase } from './retrieval-evaluation';

interface RetrievalGoldenSet {
  version: number;
  retrievalVersion: string;
  cases: RetrievalEvaluationCase[];
}

const goldenSet = JSON.parse(readFileSync(join(__dirname, 'evaluation', 'retrieval-golden.v2.json'), 'utf8')) as RetrievalGoldenSet;

describe('avaliação versionada da recuperação de conhecimento', () => {
  it('mantém recall@3 e ranking recíproco no acervo aprovado', async () => {
    expect(goldenSet.version).toBe(2);
    expect(goldenSet.retrievalVersion).toBe('lexical-topic-graph-v1');

    const repository = new FileKnowledgeRepository(resolveKnowledgeContentDir());
    const report = await evaluateKnowledgeRetrieval(repository, goldenSet.cases, 3);

    expect(report.cases).toBeGreaterThanOrEqual(10);
    expect(report.recallAtK).toBe(1);
    expect(report.meanReciprocalRank).toBeGreaterThanOrEqual(0.9);
    expect(report.missedCaseIds).toEqual([]);
  });

  it('contabiliza ausência de fonte relevante sem esconder falhas', async () => {
    const repository = {
      findByTopics: jest.fn().mockResolvedValue([{ id: 'wrong', title: '', courseName: '', summary: '', topics: [], prerequisites: [], difficulty: '' }]),
    };
    const report = await evaluateKnowledgeRetrieval(repository, [{
      id: 'missed-source',
      query: 'consulta',
      topics: ['funcoes'],
      relevantLessonIds: ['expected'],
    }]);

    expect(report).toMatchObject({
      recallAtK: 0,
      meanReciprocalRank: 0,
      missedCaseIds: ['missed-source'],
    });
  });
});
