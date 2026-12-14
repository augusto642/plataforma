'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import styles from './aula-python.module.css';
import { ActionWalkthrough } from './ActionWalkthrough';
import { GapChallenge } from './GapChallenge';
import { ConceptLab } from './ConceptLab';
import { VariableScene } from './VariableScene';
import { steps } from './lesson-data';

type IconName = 'arrowLeft' | 'arrowRight' | 'book' | 'check' | 'chevron' | 'code' | 'light' | 'spark';

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrowLeft: <><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></>,
    arrowRight: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5z" /><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    chevron: <path d="m9 18 6-6-6-6" />,
    code: <><path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16" /></>,
    light: <><path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2Z" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function AulaPythonPrototype() {
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [codes, setCodes] = useState<Record<number, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const step = steps[active];
  const code = codes[active] ?? step.example;
  const answer = answers[active];
  const answeredCount = Object.entries(answers).filter(([index, value]) => value === steps[Number(index)]?.correct).length;
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    heading.current?.focus();
  }, [active]);

  return <div className={styles.page}>
    <a className={styles.skipLink} href="#lesson-content">Pular para o conteúdo</a>
    <header className={styles.header}>
      <Link href="/prototype/ecossistema" className={styles.brand} aria-label="Nexus Code, voltar ao ecossistema">
        <Image src="/nexus-home/logo.svg" alt="" width={128} height={28} priority />
      </Link>
      <div className={styles.breadcrumb}><span>Fundamentos de Python</span><Icon name="chevron" size={14} /><strong>Seu primeiro programa</strong></div>
      <span className={styles.previewBadge}>Prévia</span>
      <Link href="/prototype/ecossistema" className={styles.exit}><Icon name="arrowLeft" size={15} /> <span>Voltar ao ecossistema</span></Link>
    </header>

    <div className={styles.layout}>
      <aside className={styles.sidebar} aria-label="Navegação da aula">
        <div className={styles.sidebarBrand}>
          <Link href="/prototype/ecossistema" aria-label="Nexus Code, voltar ao ecossistema">
            <Image src="/nexus-home/logo.svg" alt="" width={128} height={28} priority />
          </Link>
          <span className={styles.sidebarPreview}>Prévia</span>
        </div>
        <Link href="/prototype/ecossistema" className={styles.back}><Icon name="arrowLeft" size={15} /> Voltar ao ecossistema</Link>
        <div className={styles.courseLabel}>TRILHA DE APRENDIZADO</div>
        <div className={styles.courseTitle}><span className={styles.pythonIcon}>Py</span><span><strong>Python do zero</strong><small>Fundamentos · Iniciante</small></span></div>
        <div className={styles.sideRule} />
        <div className={styles.sideHeading}><span>ESTA AULA</span><span>{String(steps.length).padStart(2, '0')} etapas</span></div>
        <h2 className={styles.sideTitle}>Seu primeiro programa</h2>
        <nav className={styles.stepNav} aria-label="Etapas da aula">
          {steps.map((item, index) => {
            const correct = answers[index] === item.correct;
            return <button key={item.nav} type="button" className={`${styles.stepButton} ${index === active ? styles.stepActive : ''}`}
              aria-current={index === active ? 'step' : undefined} onClick={() => setActive(index)}>
              <span className={`${styles.stepNumber} ${correct ? styles.stepDone : ''}`}>{correct ? <Icon name="check" size={14} /> : `0${index + 1}`}</span>
              <span className={styles.stepText}><strong>{item.nav}</strong><small>{item.duration} · Leitura + prática</small></span>
              {index === active && <span className={styles.activeDot} />}
            </button>;
          })}
        </nav>
        <div className={styles.sideBottom}><div className={styles.sideBottomIcon}><Icon name="spark" size={17} /></div><div><strong>Aprenda no seu ritmo</strong><p>Explore as etapas e experimente as perguntas.</p></div></div>
      </aside>

      <main id="lesson-content" tabIndex={-1} className={styles.main}>
        <div className={styles.mainInner}>
          <div className={styles.previewNotice}><strong>Prévia interativa da aula</strong><span>Conteúdo ilustrativo · Respostas não são salvas</span></div>
          <div className={styles.meta}><span className={styles.eyebrow}><span /> AULA INTERATIVA</span><span className={styles.metaDot}>·</span><span>Fundamentos de Python</span></div>
          <h1>Seu primeiro programa</h1>
          <p className={styles.lead}>Leia a explicação, acompanhe o código linha por linha e pratique cada ideia.</p>
          <div className={styles.mobileSteps} aria-label="Etapas da aula">{steps.map((item, index) =>
            <button type="button" key={item.nav} aria-current={index === active ? 'step' : undefined}
              className={index === active ? styles.mobileStepActive : ''} onClick={() => setActive(index)}>{index + 1}. {item.nav}</button>)}</div>

          <div className={styles.lessonGrid}>
            <div className={styles.lessonColumn}>
              <section className={styles.conceptCard} aria-labelledby="concept-title">
                <div className={styles.cardTop}><span className={styles.conceptTag}><Icon name="book" size={15} /> {step.eyebrow}</span><span className={styles.time}>{step.duration} de leitura</span></div>
                <h2 id="concept-title" ref={heading} tabIndex={-1}>{step.title}</h2>
                <p className={styles.intro}>{step.intro}</p>
                <div className={styles.conceptBox}><div className={styles.conceptIcon}><Icon name="light" size={19} /></div><div><h3>{step.conceptTitle}</h3><p>{step.concept}</p></div></div>
                <div className={styles.miniLabel}><span>EXEMPLO EM PYTHON</span><span>EXPLORE O CÓDIGO</span></div>
                <div className={styles.codeCard}>
                  <div className={styles.codeHeader}><span><i /> exemplo.py</span><span>Python</span></div>
                  <div className={styles.codeBody}><div className={styles.lineNumbers} aria-hidden="true">{code.split('\n').map((_, index) => <span key={index}>{index + 1}</span>)}</div>
                    <textarea aria-label="Código de exemplo editável" spellCheck={false} value={code} rows={Math.max(3, Math.min(12, code.split('\n').length))}
                      onChange={(event) => setCodes((previous) => ({ ...previous, [active]: event.target.value }))} /></div>
                  {step.input && <div className={styles.output}><span>ENTRADA DE EXEMPLO</span><code>{step.input}</code></div>}
                  <div className={styles.output}><span>SAÍDA DE REFERÊNCIA</span><code>{code === step.example ? step.output : 'Disponível para o exemplo original.'}</code></div>
                </div>
                <div className={styles.codeCaption}><span>Edite livremente. Este protótipo não executa código.</span><button type="button" onClick={() => setCodes((previous) => ({ ...previous, [active]: step.example }))}>Restaurar exemplo</button></div>
                <section className={styles.annotatedCode} aria-label="Código comentado do exemplo original">
                  <div className={styles.annotatedHeader}><span className={styles.smallLabel}>CÓDIGO COMENTADO</span><span>Exemplo original</span></div>
                  <ol>{step.example.split('\n').map((line, index) => <li key={index}>
                    <span className={styles.annotatedNumber}>{index + 1}</span>
                    <div><code>{line}</code><p>{step.lineNotes[index]}</p></div>
                  </li>)}</ol>
                </section>
                {active === 0 && <VariableScene />}
                <ActionWalkthrough key={active} step={step} />
                <details className={styles.details}>
                  <summary>Evite um erro comum</summary>
                  <p><strong>Atenção:</strong> {step.mistake}</p>
                </details>
                <div className={styles.tip}><Icon name="spark" size={17} /><p><strong>Guarde essa ideia.</strong> {step.tip}</p></div>
              </section>

              <ConceptLab stepIndex={active} />
              <GapChallenge stepIndex={active} />

              <section className={styles.practiceCard} aria-labelledby="practice-title">
                <span className={styles.smallLabel}>EXPERIMENTE</span>
                <h2 id="practice-title">Pense antes de continuar</h2>
                <p>{step.challenge}</p>
                <details><summary>Revelar explicação</summary><p>{step.challengeAnswer}</p></details>
              </section>

              <section className={styles.quizCard} aria-labelledby="quiz-title">
                <div className={styles.quizHeader}><span className={styles.quizIcon}><Icon name="spark" size={19} /></span><div><span className={styles.smallLabel}>SUA VEZ</span><h2 id="quiz-title">Vamos conferir?</h2></div><span className={styles.formative}>SEM NOTA</span></div>
                <p className={styles.quizIntro}>Uma pergunta rápida para fixar a ideia.</p>
                <fieldset className={styles.options}><legend>{step.question}</legend>
                  {step.options.map((option, index) => <label key={option} className={`${styles.option} ${answer === index ? (index === step.correct ? styles.optionCorrect : styles.optionIncorrect) : ''}`}>
                    <input type="radio" name={`question-${active}`} value={index} checked={answer === index} onChange={() => setAnswers((previous) => ({ ...previous, [active]: index }))} />
                    <span className={styles.optionLetter}>{String.fromCharCode(65 + index)}</span><span>{option}</span>
                    {answer === index && index === step.correct && <Icon name="check" size={16} />}
                  </label>)}
                </fieldset>
                {answer !== undefined && <div role="status" className={`${styles.feedback} ${answer === step.correct ? styles.feedbackCorrect : ''}`}><strong>{answer === step.correct ? 'Isso mesmo!' : 'Quase lá.'}</strong> {answer === step.correct ? step.explanation : step.optionFeedback[answer]}</div>}
              </section>
              <div className={styles.bottomNav}><button type="button" className={styles.previous} disabled={active === 0} onClick={() => setActive(active - 1)}><Icon name="arrowLeft" size={16} /> Etapa anterior</button>
                {active < steps.length - 1 ? <button type="button" className={styles.next} onClick={() => setActive(active + 1)}>Próxima etapa <Icon name="arrowRight" size={16} /></button> :
                  <button type="button" className={styles.next} onClick={() => setActive(0)}>Revisar a aula <Icon name="arrowRight" size={16} /></button>}</div>
            </div>

            <aside className={styles.rightColumn} aria-label="Resumo da aula">
              <div className={styles.progressCard}><div className={styles.progressHeader}><span>SEU CAMINHO</span><Icon name="spark" size={17} /></div>
                <h2>Uma ideia por vez.</h2><p>Sem pressa: explore cada etapa e confira o que aprendeu.</p>
                <div className={styles.progressInfo}><span>Perguntas acertadas</span><strong>{answeredCount} de {steps.length}</strong></div>
                <div className={styles.progressTrack} role="progressbar" aria-label="Perguntas respondidas corretamente neste protótipo" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={answeredCount}><span style={{ width: `${answeredCount / steps.length * 100}%` }} /></div>
                <small>Progresso apenas nesta prévia.</small>
              </div>
              <div className={styles.learningCard}><span className={styles.smallLabel}>AO FINAL DESTA AULA</span><h2>Você vai entender</h2><ul><li><Icon name="check" size={15} /> Como guardar um valor</li><li><Icon name="check" size={15} /> Como mostrar e receber informações</li><li><Icon name="check" size={15} /> A diferença entre texto e número</li><li><Icon name="check" size={15} /> Como usar uma condição</li></ul></div>
              <div className={styles.noteCard}><Icon name="code" size={19} /><p><strong>Uma prévia para explorar</strong><br />Conteúdo de demonstração. Suas respostas não são salvas.</p></div>
            </aside>
          </div>
          <footer className={styles.footer}><span>NEXUS CODE <span>·</span> APRENDER É CONSTRUIR</span><span>FEITO PARA QUEM ESTÁ COMEÇANDO</span></footer>
        </div>
      </main>
    </div>
  </div>;
}
