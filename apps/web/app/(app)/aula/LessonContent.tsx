'use client';

import Link from 'next/link';
import { useState } from 'react';
import { readInteractiveLesson } from '@plataforma/contracts';
import { CuratedReferences } from '../ide/components/CuratedReferences';
import { KnowledgeContext } from '../ide/components/KnowledgeContext';
import { LessonExample } from './LessonExample';
import { LessonVisual } from './LessonVisual';
import styles from './lesson.module.css';

export interface LessonActivity {
  id: string;
  title: string;
  description: string;
  instructions?: string | null;
  language: string;
  conceptTags?: string[];
  lessonPayload?: unknown;
  personalizedGuidance?: { text: string } | null;
  course: { id: string; title: string; slug: string };
}

export interface LessonNextActivity {
  id: string;
  title: string;
  lessonPayload?: unknown;
}

export function isTheory(payload: unknown): boolean {
  return !!payload && typeof payload === 'object' && 'activityKind' in payload && payload.activityKind === 'theory';
}

export function activityHref(activity: LessonNextActivity, courseId: string): string {
  return isTheory(activity.lessonPayload)
    ? `/aula/${encodeURIComponent(activity.id)}`
    : `/ide?course=${encodeURIComponent(courseId)}&activity=${encodeURIComponent(activity.id)}`;
}

export function LessonContent({ activity, next }: { activity: LessonActivity; next: LessonNextActivity | null }) {
  const [sectionIndex, setSectionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const payload = activity.lessonPayload;
  const hasInteractive = !!payload && typeof payload === 'object' && 'interactiveLesson' in payload;
  const lesson = hasInteractive ? readInteractiveLesson(payload.interactiveLesson) : null;
  const section = lesson?.sections[sectionIndex];
  const answer = answers[sectionIndex];

  return <div className={styles.page}>
    <a className={styles.skip} href="#conteudo">Pular para o conteúdo</a>
    <header className={styles.header}>
      <Link href="/courses" className={styles.brand}>NEXUS CODE</Link>
      <span className={styles.course}>{activity.course.title}</span>
      <Link href={`/courses/${encodeURIComponent(activity.course.slug)}`}>Voltar ao curso</Link>
    </header>
    <main id="conteudo" tabIndex={-1} className={styles.main}>
      <section className={styles.hero}>
        <div>
          <span className={styles.kicker}>AULA · {activity.language}</span>
          <h1>{activity.title}</h1>
          <p className={styles.lead}>{activity.description}</p>
        </div>
        {lesson && <div className={styles.overview} aria-label="Etapas da aula">
          <span className={styles.kicker}>SEU PERCURSO</span>
          {lesson.sections.map((item, index) => <button key={index} type="button"
            className={styles.step} aria-current={sectionIndex === index ? 'step' : undefined}
            onClick={() => setSectionIndex(index)}>
            <span>{String(index + 1).padStart(2, '0')}</span>{item.title}
          </button>)}
        </div>}
      </section>

      {activity.personalizedGuidance?.text && <aside className={styles.panel}>
        <h2>Orientação para você</h2><p>{activity.personalizedGuidance.text}</p>
      </aside>}
      {hasInteractive && !lesson && <p className={styles.error} role="alert">Não foi possível carregar as etapas interativas desta aula. Informe a equipe responsável.</p>}
      {section && lesson && <section className={styles.learning} aria-labelledby="etapa-atual">
        <div className={styles.panel}>
          <span className={styles.kicker}>ENTENDA · ETAPA {sectionIndex + 1} DE {lesson.sections.length}</span>
          <h2 id="etapa-atual">{section.title}</h2>
          <p className={styles.content}>{section.content}</p>
          <fieldset className={styles.question}>
            <legend>{section.question.prompt}</legend>
            {section.question.options.map((option, index) => <label key={index}>
              <input type="radio" name={`question-${sectionIndex}`} checked={answer === index}
                onChange={() => setAnswers((previous) => ({ ...previous, [sectionIndex]: index }))} />
              {option}
            </label>)}
          </fieldset>
          {answer !== undefined && <p role="status" className={styles.feedback}>
            <strong>{answer === section.question.correctIndex ? 'Correto. ' : 'Ainda não. '}</strong>{section.question.explanation}
          </p>}
          <div className={styles.controls}>
            <button type="button" disabled={sectionIndex === 0} onClick={() => setSectionIndex((value) => value - 1)}>← Anterior</button>
            <button type="button" disabled={sectionIndex === lesson.sections.length - 1} onClick={() => setSectionIndex((value) => value + 1)}>Próxima etapa →</button>
          </div>
        </div>
        <aside className={styles.example} aria-label="Exemplo da aula">
          <span className={styles.kicker}>EXEMPLO · {activity.language}</span>
          <LessonExample activityId={activity.id} example={lesson.example} />
        </aside>
      </section>}

      {lesson?.visual && <LessonVisual visual={lesson.visual} />}

      {activity.instructions && <section className={styles.panel}>
        <h2>Orientações da aula</h2><p className={styles.content}>{activity.instructions}</p>
      </section>}

      <div className={styles.references}>
        <CuratedReferences topics={activity.conceptTags ?? []} />
        <KnowledgeContext topics={activity.conceptTags ?? []} title="Conhecimento para esta aula" />
      </div>

      <section className={styles.next}>
        <div>
          <span className={styles.kicker}>PRÓXIMO PASSO</span>
          <h2>{next ? next.title : 'Você chegou ao fim das atividades'}</h2>
          <p>As respostas desta leitura são formativas e não concedem nota ou XP.</p>
        </div>
        {next ? <Link className={styles.primary} href={activityHref(next, activity.course.id)}>
          {isTheory(next.lessonPayload) ? 'Próxima aula' : 'Ir para a atividade'} →
        </Link> : <Link className={styles.primary} href={`/courses/${encodeURIComponent(activity.course.slug)}`}>Voltar ao curso →</Link>}
      </section>
    </main>
  </div>;
}
