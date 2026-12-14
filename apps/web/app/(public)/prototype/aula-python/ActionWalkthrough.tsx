'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import type { LessonStep } from './lesson-data';
import styles from './aula-python.module.css';

gsap.registerPlugin(useGSAP);

export function ActionWalkthrough({ step }: { step: LessonStep }) {
  const [index, setIndex] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const scene = step.scenes[index];
  const previous = step.scenes[index - 1];
  const memoryChanged = !!previous && JSON.stringify(scene.memory) !== JSON.stringify(previous.memory);
  const outputChanged = !!previous && scene.output !== undefined && scene.output !== previous.output;
  const actionChanged = !!previous && scene.action !== undefined && JSON.stringify(scene.action) !== JSON.stringify(previous.action);

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('[data-scene-content]', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out', stagger: 0.06 });
      if (container.current?.querySelector('[data-arrival]')) {
        gsap.fromTo('[data-arrival]', { scale: 0.92, backgroundColor: '#382a62' }, { scale: 1, backgroundColor: '#161b2e', duration: 0.45, ease: 'back.out(1.5)', clearProps: 'transform,backgroundColor' });
      }
      if (container.current?.querySelector('[data-arrow-active]')) {
        gsap.fromTo('[data-arrow-active]', { opacity: 0.2, x: -7 }, { opacity: 1, x: 0, duration: 0.35, ease: 'power2.out' });
      }
    });
    return () => media.revert();
  }, { scope: container, dependencies: [index], revertOnUpdate: true });

  return <section className={styles.walkthrough} aria-label="Visualização guiada do exemplo">
    <div className={styles.walkHeader}><div><span className={styles.smallLabel}>VISUALIZAÇÃO GUIADA</span><h3>Veja cada linha em ação</h3></div>
      <span className={styles.walkCount}>{index + 1} / {step.scenes.length}</span></div>
    <p className={styles.walkIntro}>Avance para acompanhar a linha destacada e observar como os valores mudam. Esta animação é ilustrativa e não executa o código editado.</p>
    <div className={styles.walkProgress} aria-hidden="true">
      {step.scenes.map((_, sceneIndex) => <span key={sceneIndex} className={sceneIndex <= index ? styles.walkProgressDone : ''} />)}
    </div>
    <div className={styles.walkStage} ref={container}>
      <div className={styles.walkCode} aria-label="Linhas do exemplo original">
        {step.example.split('\n').map((line, lineIndex) => <div key={lineIndex} className={scene.line === lineIndex + 1 ? styles.walkLineActive : ''}>
          <span>{lineIndex + 1}</span><code>{line}</code>
        </div>)}
      </div>
      <div className={styles.walkFlow} data-scene-content>
        {step.input && <div className={styles.walkNode}><span>ENTRADA DE EXEMPLO</span><code>{scene.input ?? '—'}</code></div>}
        {step.input && <span className={styles.flowArrow} aria-hidden="true" data-arrow-active={memoryChanged ? '' : undefined}>→</span>}
        <div className={`${styles.walkNode} ${styles.variableNode}`} data-arrival={memoryChanged ? '' : undefined}><span>VARIÁVEIS</span>
          {scene.memory.length ? scene.memory.map((item) => <div className={styles.variableObject} key={item.name}>
            <div><small>NOME</small><code>{item.name}</code></div>
            <div><small>VALOR ASSOCIADO</small><code>{item.value}</code></div>
          </div>) : <small>Nenhuma ainda</small>}
        </div>
        {scene.action && <><span className={styles.flowArrow} aria-hidden="true">→</span>
          <div className={`${styles.walkNode} ${styles.actionNode}`} data-arrival={actionChanged ? '' : undefined}>
            <span>{scene.action.label}</span><code>{scene.action.expression}</code><strong>{scene.action.result}</strong>
          </div></>}
        <span className={styles.flowArrow} aria-hidden="true" data-arrow-active={outputChanged ? '' : undefined}>→</span>
        <div className={`${styles.walkNode} ${styles.screenNode}`} data-arrival={outputChanged ? '' : undefined}><span>SAÍDA NA TELA</span><code>{scene.output ?? '—'}</code></div>
      </div>
      <div className={styles.sceneDetail} aria-live="polite" aria-atomic="true" data-scene-content><strong>Passo {index + 1}: {scene.title}</strong><p>{scene.detail}</p></div>
    </div>
    <div className={styles.walkActions}>
      <button type="button" className={styles.walkReset} onClick={() => setIndex(0)} aria-disabled={index === 0}>Recomeçar</button>
      <div className={styles.walkNavigation}>
        <button type="button" className={styles.walkReset} aria-disabled={index === 0} onClick={() => setIndex((previous) => Math.max(previous - 1, 0))}>← Anterior</button>
        <button type="button" className={styles.walkNext} onClick={() => setIndex((previous) => Math.min(previous + 1, step.scenes.length - 1))}
          aria-disabled={index === step.scenes.length - 1}>{index === step.scenes.length - 1 ? 'Fim da visualização' : 'Próximo passo →'}</button>
      </div>
    </div>
  </section>;
}
