'use client';

import { useState } from 'react';
import styles from './aula-viva.module.css';
import { anatomy } from './lesson';

/** Linha do for e corpo do laço: cada parte é um botão que explica o próprio papel. */
export function SyntaxAnatomy() {
  const [selected, setSelected] = useState('for');
  const part = anatomy.find((item) => item.id === selected) ?? anatomy[0];
  const header = anatomy.filter((item) => item.id !== 'indent' && item.id !== 'body');
  const body = anatomy.filter((item) => item.id === 'indent' || item.id === 'body');

  const renderPart = (item: (typeof anatomy)[number]) => <button
    key={item.id} type="button" className={styles.anatomyToken} data-part={item.id}
    aria-pressed={selected === item.id} aria-label={`${item.name}: ${item.token === '····' ? 'quatro espaços' : item.token}`}
    onClick={() => setSelected(item.id)}>{item.token}</button>;

  return <div className={styles.anatomy}>
    <p className={styles.anatomyIntro}>Selecione cada parte para ver o papel dela.</p>
    <div className={styles.anatomyCode} role="group" aria-label="Partes da linha do for e do corpo do laço">
      <div>{header.map(renderPart)}</div>
      <div>{body.map(renderPart)}</div>
    </div>
    <div className={styles.anatomyNote} aria-live="polite" aria-atomic="true">
      <strong key={part.id}>{part.name}</strong>
      <p>{part.explanation}</p>
    </div>
  </div>;
}
