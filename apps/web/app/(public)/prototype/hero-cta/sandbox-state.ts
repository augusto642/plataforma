import { CHALLENGES, type ChallengeId, evaluateExpression } from './prototype-data';

export interface SandboxCaseOutcome {
  input: number;
  actual: string;
  expected: string;
  ok: boolean;
}

export interface TestRunState {
  ran: boolean;
  errorMsg: string | null;
  passedCount: number;
  cases: SandboxCaseOutcome[];
}

export type RunOutcome = 'idle' | 'pass' | 'fail' | 'invalid';

export interface ChallengeEvalSummary {
  outcome: RunOutcome;
  testRun: TestRunState;
  passedAll: boolean;
}

export function createInitialTestRun(challengeId: ChallengeId): TestRunState {
  const challenge = CHALLENGES[challengeId];
  return {
    ran: false,
    errorMsg: null,
    passedCount: 0,
    cases: challenge.cases.map((c) => ({
      input: c.input,
      actual: '—',
      expected: String(c.expected),
      ok: false,
    })),
  };
}

export function runChallengeAttempt(
  challengeId: ChallengeId,
  mode: 'code' | 'guided',
  expr: string,
  guidedOp: string,
  guidedNum: string,
): ChallengeEvalSummary {
  const challenge = CHALLENGES[challengeId];
  const activeExpr = mode === 'guided' ? (guidedNum.trim() ? `valor ${guidedOp} ${guidedNum.trim()}` : '') : expr;

  if (mode === 'guided' && !guidedNum.trim()) {
    return {
      outcome: 'invalid',
      passedAll: false,
      testRun: {
        ran: true,
        errorMsg: 'Informe um número no campo Número antes de executar.',
        passedCount: 0,
        cases: challenge.cases.map((c) => ({
          input: c.input,
          actual: 'erro',
          expected: String(c.expected),
          ok: false,
        })),
      },
    };
  }

  const firstEval = evaluateExpression(challenge.id, activeExpr, challenge.cases[0].input);
  if (!firstEval.ok) {
    return {
      outcome: 'invalid',
      passedAll: false,
      testRun: {
        ran: true,
        errorMsg: firstEval.reason,
        passedCount: 0,
        cases: challenge.cases.map((c) => ({
          input: c.input,
          actual: 'sintaxe',
          expected: String(c.expected),
          ok: false,
        })),
      },
    };
  }

  const evaluated = challenge.cases.map((item) => {
    const res = evaluateExpression(challenge.id, activeExpr, item.input);
    if (!res.ok) {
      return { input: item.input, actual: 'erro', expected: String(item.expected), ok: false, reason: res.reason };
    }
    const ok = res.value === item.expected;
    return { input: item.input, actual: String(res.value), expected: String(item.expected), ok, reason: null };
  });

  const runtimeErr = evaluated.find((c) => c.reason);
  if (runtimeErr?.reason) {
    return {
      outcome: 'invalid',
      passedAll: false,
      testRun: {
        ran: true,
        errorMsg: runtimeErr.reason,
        passedCount: 0,
        cases: evaluated.map(({ input, actual, expected }) => ({ input, actual, expected, ok: false })),
      },
    };
  }

  const passedCount = evaluated.filter((c) => c.ok).length;
  const passedAll = passedCount === challenge.cases.length;
  return {
    outcome: passedAll ? 'pass' : 'fail',
    passedAll,
    testRun: {
      ran: true,
      errorMsg: null,
      passedCount,
      cases: evaluated.map(({ input, actual, expected, ok }) => ({ input, actual, expected, ok })),
    },
  };
}

export function resolveModeSwitch(
  challengeId: ChallengeId,
  nextMode: 'code' | 'guided',
  expr: string,
  guidedOp: string,
  guidedNum: string,
): { expr: string; guidedOp: string; guidedNum: string } {
  const challenge = CHALLENGES[challengeId];
  if (nextMode === 'guided') {
    const m = expr
      .trim()
      .replace(/;+\s*$/, '')
      .match(/^valor\s*(===|!==|>=|<=|>|<|[+\-*/])\s*(-?(?:\d+(?:\.\d+)?|\.\d+))$/);
    if (m && challenge.ops.some(([op]) => op === m[1])) {
      return { expr, guidedOp: m[1], guidedNum: m[2] };
    }
    const nextNum = guidedNum.trim() ? guidedNum : challenge.defaultNum;
    return {
      expr: `valor ${guidedOp} ${nextNum}`,
      guidedOp,
      guidedNum: nextNum,
    };
  }

  const num = guidedNum.trim();
  return {
    expr: num ? `valor ${guidedOp} ${num}` : expr,
    guidedOp,
    guidedNum,
  };
}

export function advanceHintStep(currentStep: number): number {
  return currentStep >= 3 ? 0 : currentStep + 1;
}

export function getNextPendingChallenge(
  activeId: ChallengeId,
  completed: Record<ChallengeId, boolean>,
): ChallengeId | undefined {
  return (['dobro', 'conversao', 'maioridade'] as ChallengeId[]).find((id) => id !== activeId && !completed[id]);
}
