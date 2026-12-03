export type Tallies = Record<string, { correct: string; total: string }>;

export function makeDomainScores(domains: string[], tallies: Tallies):
  | { scores: Record<string, { correct: number; total: number }> }
  | { error: string } {
  if (!domains.length) return { error: 'Não há domínios disponíveis para registro.' };
  const scores: Record<string, { correct: number; total: number }> = {};
  for (const domain of domains) {
    const tally = tallies[domain];
    if (!tally || tally.correct.trim() === '' || tally.total.trim() === '') {
      return { error: `Domínio "${domain}": informe os acertos e o total de questões.` };
    }
    const correct = Number(tally.correct);
    const total = Number(tally.total);
    if (!Number.isInteger(correct) || !Number.isInteger(total) || total <= 0 || correct < 0 || correct > total) {
      return { error: `Domínio "${domain}": informe números inteiros, com total maior que zero e acertos entre zero e o total.` };
    }
    scores[domain] = { correct, total };
  }
  return { scores };
}
