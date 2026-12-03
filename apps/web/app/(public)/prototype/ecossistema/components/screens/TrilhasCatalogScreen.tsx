'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { COURSES_DATA, TRACKS_DATA, type CourseItem } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon, type ProtoIconName } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

const LANG_ICONS: Record<CourseItem['language'], ProtoIconName> = {
  JavaScript: 'code',
  TypeScript: 'terminal',
  Python: 'sparkles',
  'SQL & Dados': 'database',
};

export function TrilhasCatalogScreen({
  sharedState,
  onUpdateSharedState,
  onNavigate,
}: ScreenComponentProps) {
  const [levelFilter, setLevelFilter] = useState<string>('Todos');

  const filteredTracks = TRACKS_DATA.filter(
    (track) => levelFilter === 'Todos' || track.level === levelFilter
  );

  return (
    <div className={styles.stack}>
      <div className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.chipRow} role="group" aria-label="Filtrar trilhas por nível">
            {['Todos', 'Iniciante', 'Intermediário'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                aria-pressed={levelFilter === lvl}
                className={`${styles.chip} ${levelFilter === lvl ? styles.chipActive : ''}`}
                onClick={() => setLevelFilter(lvl)}
              >
                {lvl}
              </button>
            ))}
          </div>

          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate('courses')}>
            <ProtoIcon name="code" size={14} />
            <span>Ver cursos avulsos</span>
          </button>
        </div>

        <div className={styles.rowBetween}>
          <p className={styles.mutedText}>
            <strong className={styles.mono}>{filteredTracks.length}</strong> trilhas · cada trilha reúne múltiplos cursos em sequência
          </p>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate('diagnostico-nivel')}>
            <ProtoIcon name="compass" size={14} />
            <span>Descobrir meu nível</span>
          </button>
        </div>
      </div>

      <div key={levelFilter} className={styles.courseGrid}>
        {filteredTracks.map((track, idx) => {
          const includedCourses = COURSES_DATA.filter((c) => track.courseIds.includes(c.id));
          const isRecommended = sharedState.diagnosticCompleted && track.id === 'trilha-algoritmos';

          return (
            <article
              key={track.id}
              className={`${styles.courseCard} ${styles.staggerItem}`}
              style={{ '--stagger-index': idx } as CSSProperties}
            >
              <div className={styles.courseCover}>
                <Image
                  src={track.coverSrc}
                  alt={`Capa da trilha ${track.title}`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1120px) 50vw, 33vw"
                  style={{ objectFit: 'cover' }}
                />
                <div className={styles.courseCoverFade} />
                <span className={styles.courseCoverBadge}>
                  <ProtoIcon name="layers" size={12} />
                  <span>{includedCourses.length} cursos</span>
                </span>
              </div>

              <div className={styles.courseBody}>
                <div className={styles.rowBetween}>
                  <span className={isRecommended || track.progressPct ? styles.badgePurple : styles.badgeNeutral}>
                    {isRecommended ? 'Recomendada' : track.focus}
                  </span>
                  <span className={styles.metaText}>{track.level}</span>
                </div>

                <h2 className={styles.courseTitle}>{track.title}</h2>
                <p className={styles.courseSummary}>{track.summary}</p>

                <div className={styles.chipRow}>
                  {includedCourses.map((c) => (
                    <span key={c.id} className={styles.badgeNeutral}>
                      <ProtoIcon name={LANG_ICONS[c.language]} size={11} />
                      <span>{c.language}</span>
                    </span>
                  ))}
                </div>

                <div className={styles.courseMetaRow}>
                  <span className={styles.courseMetaItem}>
                    <ProtoIcon name="layers" size={12} />
                    <span>{includedCourses.length} cursos</span>
                  </span>
                  <span className={styles.courseMetaItem}>
                    <ProtoIcon name="clock" size={12} />
                    <span>{track.estimatedHours}</span>
                  </span>
                </div>

                {track.progressPct !== undefined && (
                  <ProgressBar label={`Progresso em ${track.title}`} value={sharedState.ideSolved ? 50 : track.progressPct} />
                )}
              </div>

              <div className={styles.courseFooter}>
                <span className={styles.metaText}>
                  {track.progressPct !== undefined
                    ? `${sharedState.ideSolved ? 50 : track.progressPct}% da trilha`
                    : 'Percurso completo'}
                </span>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => {
                    onUpdateSharedState({
                      selectedTrackId: track.id,
                      selectedCourseTitle: track.title,
                    });
                    onNavigate('trilha');
                  }}
                >
                  <span>{track.progressPct ? 'Continuar' : 'Abrir trilha'}</span>
                  <ProtoIcon name="arrowRight" size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
