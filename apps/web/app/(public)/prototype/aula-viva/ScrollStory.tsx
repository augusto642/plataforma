'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import styles from './aula-viva.module.css';
import { LoopFigure } from './LoopFigure';
import { SyntaxAnatomy } from './SyntaxAnatomy';
import { buildTrace, DEFAULT_VALUES } from './trace';

interface Beat {
  id: string;
  /** Passo da simulação mostrado na figura enquanto este trecho é lido. */
  step: number;
  kicker: string;
  title: string;
  body: ReactNode;
}

const beats: Beat[] = [
  {
    id: 'problema', step: 1, kicker: 'O PROBLEMA', title: 'Três preços hoje, trezentos amanhã',
    body: <>
      <p>Um carrinho de compras guarda três preços em uma <strong>lista</strong>: uma sequência de valores entre colchetes, separados por vírgula.</p>
      <p>Para somar tudo, você poderia escrever uma linha para cada preço. Com três itens, funciona. Com trezentos, vira copiar e colar, e o programa quebra assim que a lista muda de tamanho.</p>
      <p>Um <strong>laço de repetição</strong> resolve isso: você escreve a instrução uma vez e o Python a repete para cada item.</p>
    </>,
  },
  {
    id: 'acumulador', step: 2, kicker: 'LINHA 2', title: 'Antes do laço, um lugar para a soma',
    body: <>
      <p><code>total = 0</code> cria a variável que vai guardar a soma parcial. Esse papel tem nome: <strong>acumulador</strong>.</p>
      <p>Ela nasce <strong>antes</strong> do laço e começa em 0, porque ainda não somamos nenhum preço.</p>
    </>,
  },
  {
    id: 'for', step: 3, kicker: 'LINHA 3', title: 'for: um item por volta',
    body: <>
      <p><code>for preco in precos:</code> quer dizer: <em>para cada item de precos, chame esse item de preco e execute o bloco abaixo</em>.</p>
      <p>Cada repetição é uma <strong>volta</strong> (ou iteração). Na primeira, <code>preco</code> recebe o primeiro item da lista: 12.</p>
      <SyntaxAnatomy />
    </>,
  },
  {
    id: 'corpo', step: 4, kicker: 'LINHA 4', title: 'O corpo: o que se repete',
    body: <>
      <p>A linha indentada é o <strong>corpo</strong> do laço. Ela é executada uma vez em cada volta.</p>
      <p>Em <code>total = total + preco</code>, o Python resolve primeiro o lado direito com os valores atuais (0 + 12) e só então associa o resultado, 12, a <code>total</code>.</p>
    </>,
  },
  {
    id: 'volta', step: 6, kicker: 'DE VOLTA À LINHA 3', title: 'O Python volta e pega o próximo',
    body: <>
      <p>Terminado o corpo, a execução <strong>volta à linha do for</strong>. Como ainda há itens, <code>preco</code> recebe o próximo, 8, e o corpo roda de novo: 12 + 8 = 20.</p>
      <p>Na terceira volta acontece o mesmo com o 5. Repare que a linha 4 é sempre a mesma; o que muda é o valor de <code>preco</code>.</p>
    </>,
  },
  {
    id: 'fim', step: 9, kicker: 'FIM DO LAÇO', title: 'Acabaram os itens',
    body: <>
      <p>Depois do 5 não há mais itens, e o laço termina sozinho. Você não precisa contar as voltas nem avisar quando parar.</p>
      <p>A execução segue para a próxima linha <strong>sem indentação</strong>. É a indentação que separa o que se repete do que roda uma vez só.</p>
    </>,
  },
  {
    id: 'saida', step: 10, kicker: 'LINHA 5', title: 'Uma única saída',
    body: <>
      <p><code>print(total)</code> está fora do laço: roda uma vez e mostra 25.</p>
      <details className={styles.think}>
        <summary>Pense: e se print(total) estivesse indentado, dentro do laço?</summary>
        <p>Apareceriam três linhas, 12, 20 e 25: uma por volta, com a soma parcial daquele momento.</p>
      </details>
    </>,
  },
];

/**
 * Leitura guiada: em telas largas, a figura fica fixa e acompanha o trecho que
 * está no meio da tela; em telas estreitas, cada trecho traz a própria figura.
 */
export function ScrollStory() {
  const trace = useMemo(() => buildTrace(DEFAULT_VALUES), []);
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const index = refs.current.indexOf(entry.target as HTMLElement);
        if (index >= 0) setActive(index);
      }
    }, { rootMargin: '-45% 0px -45% 0px' });
    refs.current.forEach((element) => element && observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return <div className={styles.story}>
    <div className={styles.beats}>
      {beats.map((beat, index) => <article
        key={beat.id} ref={(element) => { refs.current[index] = element; }}
        className={styles.beat} data-active={index === active ? 'true' : undefined}>
        <span className={styles.kicker}>{beat.kicker}</span>
        <h3>{beat.title}</h3>
        {beat.body}
        <div className={styles.inlineFigure}>
          <LoopFigure values={DEFAULT_VALUES} step={trace[beat.step]} />
        </div>
      </article>)}
    </div>
    <aside className={styles.stickyFigure} aria-label="Visualização do trecho em leitura">
      <div className={styles.stickyHead}>
        <span className={styles.kicker}>{beats[active].kicker}</span>
        <span>{active + 1} de {beats.length}</span>
      </div>
      <LoopFigure values={DEFAULT_VALUES} step={trace[beats[active].step]} />
      <p className={styles.stickyCaption}>{trace[beats[active].step].detail}</p>
    </aside>
  </div>;
}
