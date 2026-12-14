'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import styles from './aula-python.module.css';

const VariableSceneCanvas = dynamic(() => import('./VariableSceneCanvas'), {
  ssr: false,
  loading: () => <div className={styles.scene3dLoading} role="status">Carregando visualização 3D...</div>,
});

export function VariableScene() {
  const stage = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [playId, setPlayId] = useState(0);
  const [phase, setPhase] = useState<'valor' | 'saida' | 'concluida'>('concluida');
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <section className={styles.scene3d} aria-labelledby="scene-3d-title">
    <div className={styles.scene3dHeading}>
      <div><span className={styles.smallLabel}>MAPA VISUAL</span><h2 id="scene-3d-title">Da variável à tela</h2></div>
      <span className={styles.scene3dBadge}>ANIMAÇÃO 3D</span>
    </div>
    <p>Acompanhe o texto associado a <code>nome</code> e depois exibido por <code>print(nome)</code>.</p>
    <div className={styles.scene3dStage} ref={stage}>
      <VariableSceneCanvas visible={visible} playId={playId} onPhaseChange={setPhase} onUnavailable={setUnavailable} onReady={setReady} />
      <div className={styles.scene3dLabels} aria-hidden="true">
        <span>VARIÁVEL <strong>nome</strong><b>&quot;Ana&quot;</b></span>
        <span>SAÍDA <strong>tela</strong><b>{phase === 'concluida' ? 'Ana' : '—'}</b></span>
      </div>
    </div>
    <div className={styles.scene3dStatus} aria-live="polite" aria-atomic="true">
      <span aria-hidden="true" />
      {phase === 'valor' ? 'O texto está associado à variável nome.' :
        phase === 'saida' ? 'print(nome) consulta o valor; ele continua associado à variável.' :
          'A tela mostra Ana; a variável continua com o mesmo valor.'}
    </div>
    <ol className={styles.scene3dExplanation}>
      <li data-active={phase === 'valor'}><span>1</span><div><code>nome = &quot;Ana&quot;</code><p><strong>nome</strong> é a variável; <strong>&quot;Ana&quot;</strong> é o texto associado a ela.</p></div></li>
      <li data-active={phase === 'saida'}><span>2</span><div><code>print(nome)</code><p>O Python consulta o valor de <strong>nome</strong> e mostra <strong>Ana</strong> na tela.</p></div></li>
    </ol>
    {!unavailable && <button className={styles.scene3dReplay} type="button" disabled={!ready} onClick={() => { setVisible(true); setPlayId((value) => value + 1); }}>↻ Rever animação</button>}
    <small>Representação ilustrativa do exemplo original; não executa nem acompanha alterações no código editado.</small>
  </section>;
}
