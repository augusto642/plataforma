'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import {
  COURSES_DATA,
  TRACKS_DATA,
  TRACK_ACTIVITIES,
  TRACK_MODULES,
  type CourseItem,
  type TrackActivity,
} from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon, type ProtoIconName } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

type ActivityFilter = 'all' | 'pending' | 'done';

function languageIcon(language: CourseItem['language']): ProtoIconName {
  if (language === 'TypeScript') return 'terminal';
  if (language === 'Python') return 'sparkles';
  if (language === 'SQL & Dados') return 'database';
  return 'code';
}

function activityIcon(type: TrackActivity['type']): ProtoIconName {
  if (type === 'Aula') return 'book';
  if (type === 'Sandbox') return 'terminal';
  if (type === 'Torre') return 'sparkles';
  return 'layers';
}

export function TrilhaScreen({ sharedState, onUpdateSharedState, onNavigate }: ScreenComponentProps) {
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');

  const activeTrack = TRACKS_DATA.find((t) => t.id === sharedState.selectedTrackId) ?? TRACKS_DATA[0];
  const trackCourses = COURSES_DATA.filter((c) => activeTrack.courseIds.includes(c.id));

  const trackPct = sharedState.ideSolved ? 76 : 68;
  const doneActivitiesCount = TRACK_ACTIVITIES.filter(
    (act) => (sharedState.ideSolved && act.id === 8 ? 'done' : act.status) === 'done',
  ).length;
  const totalActivitiesCount = TRACK_ACTIVITIES.length;
  const accuracyPct = sharedState.ideSolved ? 96 : 93;
  const remainingHours = sharedState.ideSolved ? 14 : 18;

  const filteredActivities = TRACK_ACTIVITIES.filter((act) => {
    const effectiveStatus =
      sharedState.ideSolved && act.id === 8
        ? 'done'
        : sharedState.ideSolved && act.id === 9
          ? 'current'
          : act.status;
    if (activityFilter === 'done') return effectiveStatus === 'done';
    if (activityFilter === 'pending') return effectiveStatus !== 'done';
    return true;
  });

  return (
    <div className={styles.stack}>
      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.trackHero}>
          <div className={styles.stackSm}>
            <div className={styles.rowWrap}>
              <span className={styles.kicker}>
                {activeTrack.focus} · {trackCourses.length} cursos · {activeTrack.estimatedHours}
              </span>
              <span className={styles.badgePurple}>Módulo 2</span>
            </div>
            <h2 className={styles.cardHeading}>{activeTrack.title}</h2>
            <ProgressBar label="Progresso na trilha" value={trackPct} />
            <div className={styles.rowWrap}>
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => onNavigate(sharedState.ideSolved ? 'torre' : 'desafios')}
              >
                <ProtoIcon name="play" size={13} />
                <span>{sharedState.ideSolved ? 'Atividade 9' : 'Continuar atividade 8'}</span>
              </button>
            </div>
          </div>

          <div className={styles.trackHeroVisual}>
            <Image
              src={activeTrack.coverSrc}
              alt={`Capa da trilha ${activeTrack.title}`}
              width={600}
              height={210}
              unoptimized
              priority
            />
            <div className={styles.courseCoverFade} />
            <span className={styles.courseCoverBadge}>
              <ProtoIcon name="clock" size={11} />
              <span>~{remainingHours}h restantes</span>
            </span>
          </div>
        </div>

        <div className={styles.metricStrip} aria-label="Métricas da trilha">
          <div className={styles.metricItem}>
            <span className={styles.metricIconBox}>
              <ProtoIcon name="layers" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>{trackPct}%</div>
              <div className={styles.metaText}>{doneActivitiesCount}/{totalActivitiesCount} no módulo</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
              <ProtoIcon name="trophy" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>{sharedState.xpEarned} XP</div>
              <div className={styles.metaText}>{sharedState.ideSolved ? '+140 hoje' : '+60 hoje'}</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
              <ProtoIcon name="check" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>{accuracyPct}%</div>
              <div className={styles.metaText}>{sharedState.ideSolved ? '15/15 testes' : '14/15 testes'}</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconAmber}`}>
              <ProtoIcon name="flame" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>5 dias</div>
              <div className={styles.metaText}>Sequência ativa</div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <h2 className={styles.cardHeading}>Cursos da trilha</h2>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate('courses')}>
            <ProtoIcon name="compass" size={14} />
            <span>Catálogo</span>
          </button>
        </div>

        <div className={styles.courseGrid}>
          {trackCourses.map((course, idx) => {
            const isSelected =
              sharedState.selectedCourseTitle === course.title ||
              (idx === 0 && sharedState.selectedCourseTitle === activeTrack.title);
            const coursePct = idx === 0 ? trackPct : idx === 1 ? 15 : 0;

            return (
              <button
                key={course.id}
                type="button"
                className={`${styles.trackCourseCard} ${isSelected ? styles.trackCourseCardActive : ''}`}
                onClick={() => onUpdateSharedState({ selectedCourseTitle: course.title })}
              >
                <div className={styles.trackCourseThumb}>
                  <Image
                    src={course.coverSrc}
                    alt={`Capa do curso ${course.title}`}
                    width={600}
                    height={210}
                    unoptimized
                  />
                  <div className={styles.courseCoverFade} />
                  <span className={styles.courseCoverBadge}>
                    <ProtoIcon name={languageIcon(course.language)} size={11} />
                    <span>{course.language}</span>
                  </span>
                </div>

                <div className={styles.trackCourseBody}>
                  <div className={styles.rowBetween}>
                    <strong style={{ fontSize: 14, color: 'var(--text)' }}>{course.title}</strong>
                    <span className={styles.metaText}>{coursePct}%</span>
                  </div>
                  <div className={styles.courseMetaRow}>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="layers" size={11} />
                      {course.modulesCount} mód.
                    </span>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="clock" size={11} />
                      {course.estimatedHours}
                    </span>
                  </div>
                  <ProgressBar label={course.title} value={coursePct} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.stackSm} style={{ gap: 6 }}>
            <h2 className={styles.cardHeading}>Módulo 2 · Funções e escopo</h2>
            <div className={styles.moduleStepper} aria-label="Módulos do curso">
              {TRACK_MODULES.map((mod) => (
                <span
                  key={mod.id}
                  className={`${styles.moduleStepPill} ${
                    mod.status === 'done'
                      ? styles.moduleStepDone
                      : mod.status === 'current'
                        ? styles.moduleStepActive
                        : ''
                  }`}
                >
                  <ProtoIcon name={mod.status === 'done' ? 'check' : mod.status === 'current' ? 'play' : 'lock'} size={10} />
                  <span>Mód. {mod.number}</span>
                </span>
              ))}
            </div>
          </div>

          <div className={styles.chipRow} role="tablist" aria-label="Filtrar atividades do módulo">
            <button
              type="button"
              role="tab"
              aria-selected={activityFilter === 'all'}
              className={`${styles.chip} ${activityFilter === 'all' ? styles.chipActive : ''}`}
              onClick={() => setActivityFilter('all')}
            >
              Todas ({TRACK_ACTIVITIES.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activityFilter === 'pending'}
              className={`${styles.chip} ${activityFilter === 'pending' ? styles.chipActive : ''}`}
              onClick={() => setActivityFilter('pending')}
            >
              Em aberto
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activityFilter === 'done'}
              className={`${styles.chip} ${activityFilter === 'done' ? styles.chipActive : ''}`}
              onClick={() => setActivityFilter('done')}
            >
              Concluídas ({doneActivitiesCount})
            </button>
          </div>
        </div>

        {filteredActivities.map((act, idx) => {
          const effectiveStatus =
            sharedState.ideSolved && act.id === 8
              ? 'done'
              : sharedState.ideSolved && act.id === 9
                ? 'current'
                : act.status;

          const iconClass =
            effectiveStatus === 'done'
              ? `${styles.activityIconBox} ${styles.activityIconDone}`
              : effectiveStatus === 'current'
                ? `${styles.activityIconBox} ${styles.activityIconCurrent}`
                : styles.activityIconBox;

          return (
            <div
              key={act.id}
              className={`${styles.activityRowCompact} ${styles.staggerItem}`}
              style={{ '--stagger-index': idx } as CSSProperties}
            >
              <div className={styles.rowWrap} style={{ gap: 10, flex: '1 1 280px' }}>
                <span className={iconClass} aria-hidden="true">
                  <ProtoIcon
                    name={effectiveStatus === 'done' ? 'check' : effectiveStatus === 'locked' ? 'lock' : activityIcon(act.type)}
                    size={14}
                  />
                </span>
                <span className={styles.mono} style={{ fontSize: 12, color: 'var(--muted)' }}>#{act.id}</span>
                <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{act.title}</strong>
                <span className={styles.badgeNeutral}>{act.type}</span>
              </div>

              <div className={styles.rowWrap} style={{ gap: 10 }}>
                <span className={styles.courseMetaItem}>
                  <ProtoIcon name="clock" size={11} />
                  {act.duration}
                </span>
                <span className={styles.courseMetaItem}>
                  <ProtoIcon name="sparkles" size={11} />
                  +{act.xp} XP
                </span>
                {effectiveStatus === 'done' && (
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => onNavigate('desafios')}
                  >
                    Revisar
                  </button>
                )}
                {effectiveStatus === 'current' && (
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => onNavigate(act.type === 'Torre' ? 'torre' : 'desafios')}
                  >
                    <ProtoIcon name="play" size={12} />
                    <span>Retomar</span>
                  </button>
                )}
                {effectiveStatus === 'locked' && (
                  <span className={styles.badgeNeutral}>Aguarda #{act.id - 1}</span>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
