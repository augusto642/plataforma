'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import type { LessonVisual as LessonVisualData } from '@plataforma/contracts';
import styles from './lesson.module.css';

const ConceptScene = dynamic(() => import('./ConceptScene'), {
  ssr: false,
  loading: () => <div className={styles.conceptScene} role="status">Carregando visualização 3D...</div>,
});

export function LessonVisual({ visual }: { visual: LessonVisualData }) {
  const [index, setIndex] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const showFallback = useCallback(() => setUnavailable(true), []);
  const step = visual.steps[index];

  return <section className={styles.visual} aria-labelledby="visual-title">
    <span className={styles.kicker}>EXPLORE · VISUALIZAÇÃO CONCEITUAL</span>
    <h2 id="visual-title">{visual.title}</h2>
    <p>Selecione os passos para destacar cada elemento. Esta ilustração não executa código.</p>
    {!unavailable && <ConceptScene count={visual.objects.length} active={step.activeObject} onUnavailable={showFallback} />}
    {unavailable && <p role="status">Visualização 3D indisponível neste dispositivo. Acompanhe os mesmos passos pela lista abaixo.</p>}
    <ol className={styles.visualObjects} aria-label="Elementos da visualização">
      {visual.objects.map((object, position) => <li key={position} data-active={position === step.activeObject ? 'true' : undefined}>
        <span aria-hidden="true">{position + 1}</span> {object}{position === step.activeObject && <strong> · em destaque</strong>}
      </li>)}
    </ol>
    <div className={styles.visualCaption} role="status" aria-live="polite">
      <span className={styles.kicker}>PASSO {index + 1} DE {visual.steps.length}</span>
      <strong>{step.title}</strong>
      <p>{step.description}</p>
    </div>
    <div className={styles.controls}>
      <button type="button" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>← Passo anterior</button>
      <button type="button" disabled={index === visual.steps.length - 1} onClick={() => setIndex((value) => value + 1)}>Próximo passo →</button>
    </div>
  </section>;
}
