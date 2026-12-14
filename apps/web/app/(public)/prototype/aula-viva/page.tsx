'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import styles from './aula-viva.module.css';
import { Explorer } from './Explorer';
import { commonMistakes, glossary } from './lesson';
import { ScrollStory } from './ScrollStory';

const sections = [
  { id: 'entenda', label: 'Entenda' },
  { id: 'explore', label: 'Explore' },
  { id: 'revise', label: 'Revise' },
];

export default function AulaVivaPrototype() {
  const progress = useRef<HTMLSpanElement>(null);
  const [loopPaused, setLoopPaused] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
      if (progress.current) progress.current.style.transform = `scaleX(${ratio})`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return <div className={styles.page}>
    <a className={styles.skipLink} href="#conteudo">Pular para o conteúdo</a>
    <header className={styles.header}>
      <Link href="/prototype/ecossistema" className={styles.brand} aria-label="Nexus Code, voltar ao ecossistema">
        <Image src="/nexus-home/logo.svg" alt="" width={128} height={28} priority />
      </Link>
      <div className={styles.breadcrumb}><span>Python do zero</span><span aria-hidden="true">›</span><strong>Repetição com for</strong></div>
      <nav className={styles.sectionNav} aria-label="Seções da aula">
        {sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.label}</a>)}
        <Link href="/prototype/aula-viva/exercicios">Exercícios</Link>
      </nav>
      <span className={styles.badge}>Protótipo</span>
      <span className={styles.progress} aria-hidden="true"><span ref={progress} /></span>
    </header>

    <main id="conteudo" tabIndex={-1} className={styles.main}>
      <section className={styles.hero} aria-labelledby="titulo-aula">
        <div className={styles.heroText}>
          <span className={styles.kicker}>PYTHON DO ZERO · REPETIÇÃO</span>
          <h1 id="titulo-aula">Repita sem copiar e colar: o laço <code>for</code></h1>
          <p className={styles.lead}>Nesta aula você lê a explicação, vê o programa funcionar passo a passo e testa as suas próprias listas. Depois, pratique escrevendo código em uma página separada.</p>
          <ul className={styles.metaChips}>
            <li>Cerca de 15 min</li>
            <li>Pré-requisitos: variáveis, print e if</li>
            <li>2 exercícios com execução real</li>
          </ul>
          <div className={styles.goals}>
            <span className={styles.kicker}>AO FINAL, VOCÊ CONSEGUE</span>
            <ul>
              <li>Ler um <code>for</code> e dizer quantas vezes o corpo será executado.</li>
              <li>Explicar o papel da variável do laço e do acumulador.</li>
              <li>Escrever um laço que soma ou conta os itens de uma lista.</li>
            </ul>
          </div>
        </div>
        <figure className={styles.loopCard} data-paused={loopPaused ? 'true' : undefined}>
          <code className={styles.loopCode}>for preco in precos:</code>
          <div className={styles.loopTrack} aria-hidden="true">
            <span>12</span><span>8</span><span>5</span>
            <i className={styles.loopCursor} />
          </div>
          <figcaption>A mesma instrução, uma vez para cada item da lista.</figcaption>
          <button type="button" className={styles.loopToggle} aria-pressed={loopPaused} onClick={() => setLoopPaused((value) => !value)}>
            {loopPaused ? 'Retomar animação' : 'Pausar animação'}
          </button>
        </figure>
      </section>

      <section id="entenda" className={styles.section} aria-labelledby="titulo-entenda">
        <header className={styles.sectionHead}>
          <span className={styles.sectionStep}>1</span>
          <div>
            <h2 id="titulo-entenda">Como o Python percorre uma lista</h2>
            <p>Role a página: a figura acompanha a leitura e mostra o estado do programa em cada momento.</p>
          </div>
        </header>
        <ScrollStory />
      </section>

      <section id="explore" className={styles.section} aria-labelledby="titulo-explore">
        <header className={styles.sectionHead}>
          <span className={styles.sectionStep}>2</span>
          <div>
            <h2 id="titulo-explore">Mude a lista e preveja o resultado</h2>
            <p>Entender de verdade é conseguir prever. Troque os valores, arrisque a saída e confira passo a passo.</p>
          </div>
        </header>
        <Explorer />
      </section>

      <section id="revise" className={styles.section} aria-labelledby="titulo-revise">
        <header className={styles.sectionHead}>
          <span className={styles.sectionStep}>3</span>
          <div>
            <h2 id="titulo-revise">Resumo técnico</h2>
            <p>O essencial da aula, para consultar quando precisar.</p>
          </div>
        </header>
        <div className={styles.recap}>
          <div className={styles.panel}>
            <span className={styles.kicker}>FORMA GERAL</span>
            <pre className={styles.snippet}>{'for item in sequencia:\n    # corpo: roda uma vez para cada item\n# aqui o laço já terminou'}</pre>
            <p>O corpo é definido pela indentação. A linha do for sempre termina com dois-pontos.</p>
          </div>
          <div className={styles.panel}>
            <span className={styles.kicker}>VOCABULÁRIO</span>
            <dl className={styles.glossary}>
              {glossary.map((entry) => <div key={entry.term}><dt>{entry.term}</dt><dd>{entry.meaning}</dd></div>)}
            </dl>
          </div>
          <div className={`${styles.panel} ${styles.mistakes}`}>
            <span className={styles.kicker}>TRÊS ERROS COMUNS</span>
            <ul>
              {commonMistakes.map((mistake) => <li key={mistake.title}>
                <strong>{mistake.title}</strong>
                <pre className={styles.snippet}>{mistake.code}</pre>
                <p>{mistake.explanation}</p>
              </li>)}
            </ul>
          </div>
        </div>
      </section>

      <section className={styles.practiceCta} aria-labelledby="titulo-pratica">
        <div>
          <span className={styles.kicker}>PRÓXIMO PASSO</span>
          <h2 id="titulo-pratica">Pronto para escrever seu próprio laço?</h2>
          <p>Coloque a teoria em prática com dois exercícios em uma página dedicada.</p>
        </div>
        <Link className={styles.practiceLink} href="/prototype/aula-viva/exercicios">Ir para os exercícios <span aria-hidden="true">→</span></Link>
      </section>

      <footer className={styles.footer}>
        <p><strong>Protótipo de apresentação de conteúdo.</strong> As visualizações são simulações do programa de exemplo. Os exercícios ficam em uma página separada.</p>
      </footer>
    </main>
  </div>;
}
