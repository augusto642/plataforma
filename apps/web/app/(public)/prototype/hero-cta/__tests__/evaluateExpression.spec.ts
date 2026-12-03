import { describe, expect, it } from 'vitest';
import { evaluateExpression } from '../prototype-data';

describe('evaluateExpression — interpretador local restrito do protótipo', () => {
  it('avalia expressões válidas no desafio dobro (multiplicação, soma, com ponto e vírgula)', () => {
    expect(evaluateExpression('dobro', 'valor * 2', 4)).toEqual({ ok: true, value: 8 });
    expect(evaluateExpression('dobro', '2 * valor;', 0)).toEqual({ ok: true, value: 0 });
    expect(evaluateExpression('dobro', 'valor + valor', -3)).toEqual({ ok: true, value: -6 });
    expect(evaluateExpression('dobro', 'valor + 2', 4)).toEqual({ ok: true, value: 6 });
    expect(evaluateExpression('dobro', 'valor / 2', 5)).toEqual({ ok: true, value: 2.5 });
  });

  it('avalia expressões válidas no desafio conversao (minutos em segundos)', () => {
    expect(evaluateExpression('conversao', 'valor * 60', 2)).toEqual({ ok: true, value: 120 });
    expect(evaluateExpression('conversao', '60 * valor', 5)).toEqual({ ok: true, value: 300 });
    expect(evaluateExpression('conversao', 'valor * 1.5', 2)).toEqual({ ok: true, value: 3 });
  });

  it('avalia comparações válidas no desafio maioridade', () => {
    expect(evaluateExpression('maioridade', 'valor >= 18', 18)).toEqual({ ok: true, value: true });
    expect(evaluateExpression('maioridade', 'valor >= 18', 17)).toEqual({ ok: true, value: false });
    expect(evaluateExpression('maioridade', 'valor > 17', 25)).toEqual({ ok: true, value: true });
    expect(evaluateExpression('maioridade', 'valor === 18', 18)).toEqual({ ok: true, value: true });
    expect(evaluateExpression('maioridade', 'valor !== 18', 17)).toEqual({ ok: true, value: true });
    expect(evaluateExpression('maioridade', 'valor <= 18', 18)).toEqual({ ok: true, value: true });
    expect(evaluateExpression('maioridade', 'valor < 18', 17)).toEqual({ ok: true, value: true });
  });

  it('rejeita entrada vazia, vírgula decimal, divisão por zero e operando incompleto', () => {
    expect(evaluateExpression('dobro', '   ', 4)).toEqual({
      ok: false,
      reason: 'Digite uma expressão após return antes de executar.',
    });
    expect(evaluateExpression('dobro', 'valor * 2,5', 4)).toEqual({
      ok: false,
      reason: 'Use ponto decimal (ex.: 2.5) em vez de vírgula.',
    });
    expect(evaluateExpression('dobro', 'valor / 0', 4)).toEqual({
      ok: false,
      reason: 'Divisão por zero não é permitida.',
    });
    expect(evaluateExpression('dobro', 'valor *', 4)).toEqual({
      ok: false,
      reason: 'Complete a expressão: falta um número ou valor junto ao operador.',
    });
  });

  it('separa comparações de aritmética conforme o tipo do desafio', () => {
    const cmpInArith = evaluateExpression('dobro', 'valor >= 2', 4);
    expect(cmpInArith.ok).toBe(false);

    const arithInCmp = evaluateExpression('maioridade', 'valor * 2', 18);
    expect(arithInCmp.ok).toBe(false);
  });

  it('bloqueia tentativas de injeção de código arbitrário (fail-closed sem eval)', () => {
    const payloads = [
      'process.exit(1)',
      'eval("valor * 2")',
      'Function("return 1")()',
      'valor * 2; console.log(1)',
      'require("fs")',
      '`${valor}`',
      'window.location',
    ];
    for (const payload of payloads) {
      const res = evaluateExpression('dobro', payload, 4);
      expect(res.ok).toBe(false);
      const cmpRes = evaluateExpression('maioridade', payload, 18);
      expect(cmpRes.ok).toBe(false);
    }
  });
});
