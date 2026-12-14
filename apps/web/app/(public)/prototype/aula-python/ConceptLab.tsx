'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import styles from './aula-python.module.css';

const examples = [
  { label: 'Texto', code: 'nome = "Ana"', type: 'str', value: '"Ana"', description: 'Um texto pode guardar nomes, palavras ou frases.' },
  { label: 'Inteiro', code: 'pontos = 3', type: 'int', value: '3', description: 'Um inteiro representa um número sem parte decimal.' },
  { label: 'Decimal', code: 'altura = 1.65', type: 'float', value: '1.65', description: 'Um float representa um número de ponto flutuante, escrito com ponto decimal.' },
  { label: 'Lógico', code: 'ativo = True', type: 'bool', value: 'True', description: 'Um booleano representa um valor lógico: True ou False.' },
];

function TypesLab() {
  const [selected, setSelected] = useState(0);
  const example = examples[selected];
  return <section className={styles.labCard} aria-labelledby="types-title">
    <span className={styles.smallLabel}>EXPLORE OS VALORES</span><h2 id="types-title">Qual é o tipo?</h2>
    <p>Selecione um exemplo para comparar o valor e seu tipo em Python.</p>
    <div className={styles.labChoices} role="group" aria-label="Exemplos de valores">
      {examples.map((item, index) => <button key={item.label} type="button" aria-pressed={selected === index}
        className={selected === index ? styles.labChoiceActive : ''} onClick={() => setSelected(index)}>{item.label}</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true"><div className={styles.typeResult} key={selected}><code>{example.code}</code>
      <div><span>VALOR</span><strong>{example.value}</strong></div><div><span>TIPO</span><strong>{example.type}</strong></div>
      <p>{example.description}</p></div></div>
  </section>;
}

function DecisionLab() {
  const [points, setPoints] = useState(5);
  const container = useRef<HTMLDivElement>(null);
  const accepted = points >= 5;

  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('[data-branch-active]', { opacity: 0.65, scale: 0.98 }, { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' });
    });
    return () => media.revert();
  }, { scope: container, dependencies: [accepted], revertOnUpdate: true });

  return <section className={styles.labCard} aria-labelledby="decision-title">
    <span className={styles.smallLabel}>FLUXO INTERATIVO</span><h2 id="decision-title">Teste a condição</h2>
    <p>Altere o valor de pontos e observe se o bloco do exemplo seria executado.</p>
    <label className={styles.sliderLabel} htmlFor="decision-points"><span>pontos = <strong>{points}</strong></span>
      <input id="decision-points" type="range" min="0" max="10" value={points} onChange={(event) => setPoints(Number(event.target.value))} /></label>
    <div className={styles.decisionFlow} ref={container} aria-live="polite" aria-atomic="true">
      <code>{points} &gt;= 5</code><span aria-hidden="true">→</span>
      <div className={`${styles.decisionResult} ${accepted ? styles.decisionAccepted : styles.decisionRejected}`} data-branch-active><strong>{accepted ? 'Verdadeiro' : 'Falso'}</strong>
        <p>{accepted ? 'O bloco mostra “Meta atingida!”.' : 'O bloco não é executado; não há saída neste exemplo.'}</p></div>
    </div>
    <small>Visualização ilustrativa da regra fixa; não executa o código editado.</small>
  </section>;
}

export function ConceptLab({ stepIndex }: { stepIndex: number }) {
  if (stepIndex === 2) return <TypesLab />;
  if (stepIndex === 4) return <DecisionLab />;
  return null;
}
