'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import styles from './aula-viva.module.css';
import { ItemRow, LoopFigure } from './LoopFigure';
import {
  buildTrace, DEFAULT_VALUES, judgePrediction, MAX_ITEMS, MAX_VALUE, MIN_VALUE, sumOf, type PredictionVerdict,
} from './trace';

const StackScene = dynamic(() => import('./StackScene'), {
  ssr: false,
  loading: () => <div className={styles.scene3dLoading} role="status">Carregando bancada 3D...</div>,
});

const AUTOPLAY_MS = 1400;

function predictionFeedback(verdict: PredictionVerdict, values: number[]): string {
  const sum = sumOf(values);
  switch (verdict) {
    case 'correct':
      return values.length === 0
        ? 'Isso: sem itens, o corpo do laço não roda e total continua 0. Reproduza o passo a passo para conferir.'
        : `Isso: ${['0', ...values].join(' + ')} = ${sum}. Reproduza o passo a passo para conferir cada volta.`;
    case 'last-item':
      return 'Esse é o último valor que preco recebe. total não é substituído a cada volta: ele acumula todos os itens.';
    case 'first-item':
      return 'Esse é só o primeiro item. O laço continua até a lista acabar.';
    case 'lap-count':
      return 'Esse é o número de voltas do laço. A cada volta, total soma o valor do item, não 1.';
    default:
      return 'Ainda não. Acompanhe o valor de total a cada volta no passo a passo e tente de novo.';
  }
}

/**
 * Exemplo explorável: o aluno altera a lista, arrisca a saída e percorre a
 * simulação passo a passo. Segue as regras do programa de exemplo; não executa Python.
 */
export function Explorer() {
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [guess, setGuess] = useState('');
  const [verdict, setVerdict] = useState<PredictionVerdict | null>(null);
  const [flat, setFlat] = useState(false);
  const trace = useMemo(() => buildTrace(values), [values]);
  const last = trace.length - 1;
  const step = trace[Math.min(index, last)];
  const showFlat = useCallback(() => setFlat(true), []);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setIndex((value) => Math.min(value + 1, last)), AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, last]);

  function changeValues(next: number[]) {
    setValues(next);
    setIndex(0);
    setPlaying(false);
    setVerdict(null);
  }

  function nudge(position: number, delta: number) {
    changeValues(values.map((value, item) => item === position ? Math.min(MAX_VALUE, Math.max(MIN_VALUE, value + delta)) : value));
  }

  function checkGuess(event: FormEvent) {
    event.preventDefault();
    if (guess.trim() === '' || Number.isNaN(Number(guess))) return;
    setVerdict(judgePrediction(values, Number(guess)));
  }

  function go(next: number) {
    setPlaying(false);
    setIndex(Math.min(last, Math.max(0, next)));
  }

  return <div className={styles.explorer}>
    <div className={styles.explorerSide}>
      <div className={styles.panel}>
        <span className={styles.kicker}>1 · MUDE A LISTA</span>
        <h3>O que acontece com outros preços?</h3>
        <p>Altere os valores, remova itens ou acrescente outros. O código e a simulação acompanham.</p>
        <ul className={styles.editor}>
          {values.map((value, position) => <li key={position}>
            <span className={styles.editorPos}>{position + 1}º</span>
            <button type="button" aria-label={`Diminuir o ${position + 1}º preço (${value})`} disabled={value <= MIN_VALUE} onClick={() => nudge(position, -1)}>−</button>
            <output aria-label={`${position + 1}º preço`}>{value}</output>
            <button type="button" aria-label={`Aumentar o ${position + 1}º preço (${value})`} disabled={value >= MAX_VALUE} onClick={() => nudge(position, 1)}>+</button>
            <button type="button" className={styles.editorRemove} aria-label={`Remover o ${position + 1}º preço (${value})`}
              onClick={() => changeValues(values.filter((_, item) => item !== position))}>Remover</button>
          </li>)}
        </ul>
        {values.length === 0 && <p className={styles.editorEmpty}>A lista está vazia. Veja o que o laço faz neste caso.</p>}
        <div className={styles.editorActions}>
          <button type="button" disabled={values.length >= MAX_ITEMS} onClick={() => changeValues([...values, 5])}>+ Adicionar preço</button>
          <button type="button" onClick={() => changeValues(DEFAULT_VALUES)}>Restaurar exemplo</button>
        </div>
      </div>

      <form className={styles.panel} onSubmit={checkGuess}>
        <span className={styles.kicker}>2 · ARRISQUE UM PALPITE</span>
        <h3>Que número print(total) vai mostrar?</h3>
        <p>Responda antes de reproduzir. Prever e depois conferir ajuda a fixar como o laço funciona.</p>
        <div className={styles.guessRow}>
          <label htmlFor="explorer-guess">Seu palpite</label>
          <input id="explorer-guess" type="number" inputMode="numeric" value={guess}
            onChange={(event) => { setGuess(event.target.value); setVerdict(null); }} />
          <button type="submit" disabled={guess.trim() === ''}>Conferir palpite</button>
        </div>
        <p role="status" className={styles.guessFeedback} data-correct={verdict === 'correct' ? 'true' : undefined}>
          {verdict && predictionFeedback(verdict, values)}
        </p>
      </form>
    </div>

    <div className={styles.explorerStage}>
      <span className={styles.kicker}>3 · ACOMPANHE PASSO A PASSO</span>
      <LoopFigure
        values={values} step={step}
        listLabel={flat ? undefined : <>BLOCOS: <code>precos</code> → <code>total</code></>}
        listVisual={flat
          ? <ItemRow values={values} step={step} />
          : <StackScene valuesKey={values.join(',')} listReady={step.listReady} current={step.current}
              visited={step.visited} total={step.total} onUnavailable={showFlat} />}
      />
      {flat
        ? <p className={styles.stageNote} role="status">Bancada 3D indisponível neste dispositivo. A simulação continua na versão plana.</p>
        : <p className={styles.stageNote}>A altura de cada bloco representa o valor. Ao ser somado, o valor é copiado para a pilha total; a lista continua igual.</p>}

      <div className={styles.caption} role="status" aria-live="polite" aria-atomic="true">
        <strong>{step.title}</strong>
        <p>{step.detail}</p>
      </div>

      <div className={styles.controls}>
        <button type="button" onClick={() => go(0)} disabled={index === 0}>Reiniciar</button>
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>← Voltar</button>
        <button type="button" className={styles.primary}
          onClick={() => { if (index >= last) setIndex(0); setPlaying((value) => !value); }}>
          {playing ? 'Pausar' : index >= last ? 'Reproduzir de novo' : 'Reproduzir'}
        </button>
        <button type="button" onClick={() => go(index + 1)} disabled={index >= last}>Avançar →</button>
      </div>
      <label className={styles.scrub}>
        <span>Passo {index + 1} de {trace.length}</span>
        <input type="range" min={0} max={last} value={index} onChange={(event) => go(Number(event.target.value))} />
      </label>
      <small className={styles.disclaimer}>Simulação do programa de exemplo: segue as regras do laço for, mas não executa Python. Para executar código de verdade, use os exercícios abaixo.</small>
    </div>
  </div>;
}
