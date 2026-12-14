'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef, useState } from 'react';
import styles from './aula-python.module.css';

type Challenge = {
  prompt: string;
  lines: (string | number)[][];
  blocks: string[];
  answer: string[];
  hint: string;
  success: string;
};

const challenges: Challenge[] = [
  {
    prompt: 'Escolha o texto que associa o nome Ana à variável.',
    lines: [['nome = ', 0], ['print(nome)']],
    blocks: ['"Ana"', 'Ana', '"nome"'], answer: ['"Ana"'],
    hint: 'Um texto literal precisa estar entre aspas.',
    success: 'Isso! "Ana" é um texto e nome passa a se referir a ele.',
  },
  {
    prompt: 'Complete o comando para mostrar a mensagem Olá, mundo! na tela.',
    lines: [[0, '(', 1, ')']],
    blocks: ['input', 'print', '"Olá, mundo!"', 'mensagem'],
    answer: ['print', '"Olá, mundo!"'],
    hint: 'Use a função que mostra valores e um texto entre aspas.',
    success: 'Correto! print() mostra o texto passado entre parênteses.',
  },
  {
    prompt: 'Complete a operação para que pontos passe de 3 para 5.',
    lines: [['pontos = 3'], ['pontos = pontos ', 0, ' 2'], ['print(pontos)']],
    blocks: ['+', '-', '*'], answer: ['+'],
    hint: 'Qual operador soma dois números?',
    success: 'Isso! O novo valor é o resultado de 3 + 2.',
  },
  {
    prompt: 'Complete a função que recebe uma linha digitada.',
    lines: [['nome = ', 0, '()'], ['print("Olá,", nome)']],
    blocks: ['print', 'input', 'type'], answer: ['input'],
    hint: 'A função para ler uma entrada é diferente de print().',
    success: 'Isso! input() lê uma linha e devolve um texto.',
  },
  {
    prompt: 'Escolha a comparação que seja verdadeira quando pontos for 5 ou mais.',
    lines: [['pontos = 5'], ['if pontos ', 0, ' 5:'], ['    print("Meta atingida!")']],
    blocks: ['>', '>=', '=='], answer: ['>='],
    hint: 'A comparação deve aceitar tanto 5 quanto valores maiores.',
    success: 'Correto! >= significa maior ou igual.',
  },
];

type Result = 'idle' | 'incomplete' | 'wrong' | 'correct';
type Progress = { slots: (string | null)[]; result: Result };

export function GapChallenge({ stepIndex }: { stepIndex: number }) {
  const challenge = challenges[stepIndex];
  const [progress, setProgress] = useState<Record<number, Progress>>({});
  const container = useRef<HTMLDivElement>(null);
  const current = progress[stepIndex] ?? { slots: challenge.answer.map(() => null), result: 'idle' };
  const filled = current.slots.filter((slot) => slot !== null).length;
  const message = current.result === 'correct' ? challenge.success : current.result === 'wrong' ? challenge.hint
    : current.result === 'incomplete' ? 'Preencha todas as lacunas antes de verificar.'
      : filled ? `${filled} de ${current.slots.length} lacunas preenchidas. ${filled === current.slots.length ? 'Confira sua resposta.' : 'Escolha o próximo bloco.'}`
        : 'Escolha os blocos na ordem das lacunas.';

  useGSAP(() => {
    if (current.result === 'idle') return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo('[data-feedback]', { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' });
    });
    return () => media.revert();
  }, { scope: container, dependencies: [stepIndex, current.result], revertOnUpdate: true });

  function update(slots: (string | null)[], result: Result = 'idle') {
    setProgress((previous) => ({ ...previous, [stepIndex]: { slots, result } }));
  }

  function choose(block: string) {
    const empty = current.slots.indexOf(null);
    if (empty === -1 || current.slots.includes(block)) return;
    update(current.slots.map((slot, index) => index === empty ? block : slot));
  }

  function check() {
    if (current.slots.some((slot) => slot === null)) return update(current.slots, 'incomplete');
    update(current.slots, current.slots.every((slot, index) => slot === challenge.answer[index]) ? 'correct' : 'wrong');
  }

  return <section className={styles.gapCard} ref={container} aria-labelledby="gap-title">
    <div className={styles.gapHeading}><div><span className={styles.smallLabel}>MONTE O CÓDIGO</span><h2 id="gap-title">Complete as lacunas</h2></div>
      {current.result === 'correct' && <span className={styles.gapSuccess}>Concluído nesta prévia</span>}</div>
    <p>{challenge.prompt}</p>
    <div className={styles.gapProgress} aria-hidden="true">
      {current.slots.map((slot, index) => <span key={index} className={slot !== null ? styles.gapProgressFilled : ''} />)}
    </div>
    <div className={styles.gapCode} aria-label="Código para completar">
      {challenge.lines.map((line, lineIndex) => <div key={lineIndex} className={styles.gapLine}>
        <span className={styles.gapLineNumber} aria-hidden="true">{lineIndex + 1}</span>
        <code>{line.map((part, partIndex) => typeof part === 'string' ? <span key={partIndex}>{part}</span> :
          <button type="button" className={styles.gapSlot} key={partIndex}
            aria-label={`Lacuna ${part + 1}: ${current.slots[part] ?? 'vazia'}${current.slots[part] ? ', clique para remover' : ''}`}
            onClick={() => update(current.slots.map((slot, index) => index === part ? null : slot))}>
            <span key={current.slots[part] ?? 'empty'} className={current.slots[part] ? styles.slotArrival : undefined}>{current.slots[part] ?? '___'}</span>
          </button>)}</code>
      </div>)}
    </div>
    <div className={styles.blockArea}><span>Blocos disponíveis</span><div className={styles.blocks}>
      {challenge.blocks.map((block) => <button type="button" key={block} className={styles.block}
        aria-disabled={current.slots.includes(block)} onClick={() => choose(block)}>{block}</button>)}
    </div><small>Clique em uma lacuna preenchida para remover o bloco.</small></div>
    <div className={styles.gapFooter}><p role="status" data-feedback className={current.result === 'correct' ? styles.gapFeedbackSuccess : current.result === 'wrong' || current.result === 'incomplete' ? styles.gapFeedbackError : ''}>{message}</p>
      <div><button type="button" className={styles.gapReset} onClick={() => update(challenge.answer.map(() => null))}>Reiniciar</button>
        <button type="button" className={styles.gapCheck} onClick={check}>Verificar resposta</button></div>
    </div>
    <small>Desafio formativo: verifica estes blocos, sem executar código ou conceder XP.</small>
  </section>;
}
