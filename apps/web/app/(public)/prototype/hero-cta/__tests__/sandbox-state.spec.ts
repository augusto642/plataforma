import { describe, expect, it } from 'vitest';
import { CHALLENGES, describeGuidedMeaning } from '../prototype-data';
import {
  advanceHintStep,
  createInitialTestRun,
  getNextPendingChallenge,
  resolveModeSwitch,
  runChallengeAttempt,
} from '../sandbox-state';

describe('estado e fluxo dos 3 desafios do sandbox', () => {
  it('inicializa os 3 desafios aguardando execução sem aprovações prévias', () => {
    for (const id of ['dobro', 'conversao', 'maioridade'] as const) {
      const run = createInitialTestRun(id);
      expect(run.ran).toBe(false);
      expect(run.errorMsg).toBeNull();
      expect(run.passedCount).toBe(0);
      expect(run.cases).toHaveLength(CHALLENGES[id].cases.length);
      expect(run.cases.every((c) => c.actual === '—' && !c.ok)).toBe(true);
    }
  });

  it('executa tentativa incorreta, inválida no modo guiado e tentativa aprovada 3/3', () => {
    const wrong = runChallengeAttempt('dobro', 'code', 'valor + 2', '*', '2');
    expect(wrong.outcome).toBe('fail');
    expect(wrong.passedAll).toBe(false);
    expect(wrong.testRun.passedCount).toBe(0);

    const missingNum = runChallengeAttempt('dobro', 'guided', 'valor + 2', '*', '   ');
    expect(missingNum.outcome).toBe('invalid');
    expect(missingNum.passedAll).toBe(false);
    expect(missingNum.testRun.errorMsg).toContain('Número');

    const passedDobro = runChallengeAttempt('dobro', 'code', 'valor * 2', '*', '2');
    expect(passedDobro.outcome).toBe('pass');
    expect(passedDobro.passedAll).toBe(true);
    expect(passedDobro.testRun.passedCount).toBe(3);

    const passedConv = runChallengeAttempt('conversao', 'guided', '', '*', '60');
    expect(passedConv.outcome).toBe('pass');
    expect(passedConv.passedAll).toBe(true);

    const passedMaior = runChallengeAttempt('maioridade', 'code', 'valor >= 18', '>=', '18');
    expect(passedMaior.outcome).toBe('pass');
    expect(passedMaior.passedAll).toBe(true);
  });

  it('sincroniza expressão entre os modos "Editar código" e "Montar com ajuda"', () => {
    const toGuided = resolveModeSwitch('maioridade', 'guided', 'valor >= 18', '>', '18');
    expect(toGuided.guidedOp).toBe('>=');
    expect(toGuided.guidedNum).toBe('18');

    const fallbackGuided = resolveModeSwitch('dobro', 'guided', 'valor + valor', '*', '2');
    expect(fallbackGuided.expr).toBe('valor * 2');

    const backToCode = resolveModeSwitch('conversao', 'code', '', '*', '60');
    expect(backToCode.expr).toBe('valor * 60');
  });

  it('avança pistas progressivas (0 -> 1 -> 2 -> 3 -> 0) e sugere próximo desafio pendente', () => {
    expect(advanceHintStep(0)).toBe(1);
    expect(advanceHintStep(1)).toBe(2);
    expect(advanceHintStep(2)).toBe(3);
    expect(advanceHintStep(3)).toBe(0);

    expect(getNextPendingChallenge('dobro', { dobro: true, conversao: false, maioridade: false })).toBe('conversao');
    expect(getNextPendingChallenge('conversao', { dobro: true, conversao: true, maioridade: false })).toBe('maioridade');
    expect(getNextPendingChallenge('maioridade', { dobro: true, conversao: true, maioridade: true })).toBeUndefined();
  });

  it('descreve operações do modo guiado em português claro', () => {
    expect(describeGuidedMeaning('*', '60')).toBe('multiplicar o valor recebido por 60');
    expect(describeGuidedMeaning('>=', '18')).toBe('verificar se valor é maior ou igual a 18');
  });
});
