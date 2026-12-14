'use client';

import type { ReactNode } from 'react';
import styles from './aula-viva.module.css';
import { programLines, type TraceStep } from './trace';

function ordinal(index: number): string {
  return `${index + 1}º`;
}

/** Itens da lista em 2D: o item da volta atual sobe; os já somados ficam marcados. */
export function ItemRow({ values, step }: { values: number[]; step: TraceStep }) {
  if (!step.listReady) return <p className={styles.itemsPending}>ainda não existe</p>;
  if (values.length === 0) return <p className={styles.itemsPending}>lista vazia: [ ]</p>;
  return <ol className={styles.items} aria-label="Itens da lista precos">
    {values.map((value, index) => {
      const state = index === step.current ? 'current' : index < step.visited ? 'done' : 'waiting';
      return <li key={index} data-state={state}>
        <span className={styles.itemValue}>{value}</span>
        <span className={styles.itemNote}>{state === 'current' ? 'preco' : state === 'done' ? 'somado' : ordinal(index)}</span>
      </li>;
    })}
  </ol>;
}

/**
 * Figura do programa de exemplo em um passo da simulação: código com a linha
 * destacada, lista, variáveis e saída. É função pura do passo recebido.
 */
export function LoopFigure({ values, step, listVisual, listLabel }: {
  values: number[];
  step: TraceStep;
  listVisual?: ReactNode;
  listLabel?: ReactNode;
}) {
  const lines = programLines(values);
  return <div className={styles.figure} data-phase={step.phase}>
    <div className={styles.codePanel}>
      <div className={styles.codeBar}>
        <span><i aria-hidden="true" /> soma.py</span>
        <span>{step.line ? `linha ${step.line}` : 'pronto para começar'}</span>
      </div>
      <ol className={styles.codeLines}>
        {lines.map((line, index) => <li key={index} data-active={step.line === index + 1 ? 'true' : undefined}>
          <span aria-hidden="true">{index + 1}</span><code>{line}</code>
        </li>)}
      </ol>
    </div>

    <div className={styles.memory}>
      <div className={styles.listBox}>
        <span className={styles.tag}>{listLabel ?? <>LISTA <code>precos</code></>}</span>
        {listVisual ?? <ItemRow values={values} step={step} />}
      </div>

      <div className={styles.vars}>
        <div className={styles.varCard} data-kind="loop" data-hot={step.phase === 'pega' ? 'true' : undefined}>
          <span className={styles.tag}>VARIÁVEL DO LAÇO</span>
          <code className={styles.varName}>preco</code>
          {step.preco === null
            ? <span className={styles.varEmpty}>ainda não existe</span>
            : <strong key={`${step.lap}-${step.preco}`} className={styles.varValue}>{step.preco}</strong>}
        </div>
        <div className={styles.varCard} data-kind="acc" data-hot={step.phase === 'soma' || step.phase === 'acumulador' ? 'true' : undefined}>
          <span className={styles.tag}>ACUMULADOR</span>
          <code className={styles.varName}>total</code>
          {step.total === null
            ? <span className={styles.varEmpty}>ainda não existe</span>
            : <strong key={step.total} className={styles.varValue}>{step.total}</strong>}
          {step.calc && <span className={styles.calc}>{step.calc.left} + {step.calc.right} = {step.calc.result}</span>}
        </div>
      </div>

      <div className={styles.screen} data-on={step.output !== null ? 'true' : undefined}>
        <span className={styles.tag}>SAÍDA NA TELA</span>
        <code key={step.output ?? 'vazio'}>{step.output ?? '—'}</code>
      </div>
    </div>
  </div>;
}
