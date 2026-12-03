import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { PracticeResult } from '../../ide/practice';

vi.mock('../../ide/components/IdeEditorPane', () => ({ IdeEditorPane: () => null }));

import { DebouncePractice, debounceTestProgram, debounceTestsPassed } from '../DebouncePractice';

const passed: PracticeResult = {
  status: 'passed',
  kind: 'passed',
  durationMs: 120,
  stdout: '✓ Chamadas repetidas\nNEXUS_DEBOUNCE_TESTS_PASSED\n',
  stderr: '',
};

describe('prática independente de debounce', () => {
  it('inclui o código e os dois testes no programa enviado ao sandbox', () => {
    const program = debounceTestProgram('function debounce(fn, delay) { return fn; }');
    expect(program).toContain('function debounce(fn, delay) { return fn; }');
    expect(program).toContain('calls !== 1');
    expect(program).toContain("lastArgs[0] !== 'c'");
    expect(program).toContain('process.exitCode = 1');
  });

  it('exige execução bem-sucedida e confirmação dos testes', () => {
    expect(debounceTestsPassed(passed)).toBe(true);
    expect(debounceTestsPassed({ ...passed, status: 'error', kind: 'sandbox_unavailable' })).toBe(false);
    expect(debounceTestsPassed({ ...passed, status: 'failed' })).toBe(false);
    expect(debounceTestsPassed({ ...passed, stdout: '' })).toBe(false);
  });

  it('identifica o exercício como independente da entrevista', () => {
    const html = renderToStaticMarkup(React.createElement(DebouncePractice));
    expect(html).toContain('prática independente');
    expect(html).toContain('não está vinculada à pergunta nem à avaliação');
    expect(html).toContain('Testar implementação');
  });
});
