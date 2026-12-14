import type { KnowledgeRepository } from './knowledge.service';

export interface RetrievalEvaluationCase {
  id: string;
  query: string;
  topics: string[];
  relevantLessonIds: string[];
}

export interface RetrievalEvaluationReport {
  cases: number;
  recallAtK: number;
  meanReciprocalRank: number;
  missedCaseIds: string[];
}

export async function evaluateKnowledgeRetrieval(
  repository: Pick<KnowledgeRepository, 'findByTopics'>,
  cases: RetrievalEvaluationCase[],
  k = 3,
): Promise<RetrievalEvaluationReport> {
  if (!cases.length || !Number.isInteger(k) || k < 1) {
    throw new Error('A avaliação exige casos e um limite k inteiro positivo.');
  }

  let relevantRetrieved = 0;
  let totalRelevant = 0;
  let reciprocalRankTotal = 0;
  const missedCaseIds: string[] = [];

  for (const testCase of cases) {
    if (!testCase.relevantLessonIds.length) {
      throw new Error(`O caso ${testCase.id} não declara fontes relevantes.`);
    }
    const results = await repository.findByTopics(testCase.topics, {
      limit: k,
      query: testCase.query,
    });
    const resultIds = results.map((result) => result.id);
    const relevant = new Set(testCase.relevantLessonIds);
    const hits = resultIds.filter((id) => relevant.has(id));
    totalRelevant += relevant.size;
    relevantRetrieved += new Set(hits).size;

    const firstRelevantRank = resultIds.findIndex((id) => relevant.has(id));
    if (firstRelevantRank < 0) missedCaseIds.push(testCase.id);
    else reciprocalRankTotal += 1 / (firstRelevantRank + 1);
  }

  return {
    cases: cases.length,
    recallAtK: relevantRetrieved / totalRelevant,
    meanReciprocalRank: reciprocalRankTotal / cases.length,
    missedCaseIds,
  };
}
