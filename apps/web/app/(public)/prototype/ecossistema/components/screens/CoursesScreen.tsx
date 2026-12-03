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

export function CoursesScreen({
  sharedState,
  onUpdateSharedState,
  onNavigate,
}: ScreenComponentProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState<string>('Todas');
  const [levelFilter, setLevelFilter] = useState<string>('Todos');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCourses = COURSES_DATA.filter((course) => {
    const langOk = langFilter === 'Todas' || course.language === langFilter;
    const levelOk = levelFilter === 'Todos' || course.level === levelFilter;
    const queryOk =
      !normalizedQuery ||
      course.title.toLowerCase().includes(normalizedQuery) ||
      course.summary.toLowerCase().includes(normalizedQuery) ||
      course.language.toLowerCase().includes(normalizedQuery);
    return langOk && levelOk && queryOk;
  });

  const resetFilters = () => {
    setSearchQuery('');
    setLangFilter('Todas');
    setLevelFilter('Todos');
  };

  return (
    <div className={styles.stack}>
      <div className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.searchField}>
            <span className={styles.searchIcon}>
              <ProtoIcon name="search" size={14} />
            </span>
            <input
              type="search"
              aria-label="Buscar curso por nome ou tecnologia"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar curso (ex.: JavaScript, APIs, SQL)..."
              className={styles.searchInput}
            />
          </div>

          <div className={styles.chipRow} role="group" aria-label="Filtrar por nível">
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
        </div>

        <div className={styles.chipRow} role="group" aria-label="Filtrar por linguagem">
          {(['Todas', 'JavaScript', 'TypeScript', 'Python', 'SQL & Dados'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              aria-pressed={langFilter === lang}
              className={`${styles.chip} ${langFilter === lang ? styles.chipActive : ''}`}
              onClick={() => setLangFilter(lang)}
            >
              <ProtoIcon name={lang === 'Todas' ? 'filter' : LANG_ICONS[lang]} size={13} />
              <span>{lang}</span>
            </button>
          ))}
        </div>

        <div className={styles.rowBetween}>
          <p className={styles.mutedText}>
            <strong className={styles.mono}>{filteredCourses.length}</strong> de {COURSES_DATA.length} cursos individuais · execução no navegador
          </p>
          <button type="button" className={styles.btnSecondary} onClick={() => onNavigate('trilhas')}>
            <ProtoIcon name="layers" size={14} />
            <span>Ver trilhas completas</span>
          </button>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className={`${styles.surfaceCard} ${styles.rowBetween}`}>
          <p className={styles.mutedText}>
            Nenhum curso encontrado para essa busca ou filtro.
          </p>
          <button type="button" className={styles.btnSecondary} onClick={resetFilters}>
            Limpar filtros
          </button>
        </div>
      ) : (
        <div key={`${normalizedQuery}-${langFilter}-${levelFilter}`} className={styles.courseGrid}>
          {filteredCourses.map((course, idx) => {
            const isRecommended = sharedState.diagnosticCompleted && course.id === 'js-fundamentos';
            const progress = course.progressPct !== undefined ? (sharedState.ideSolved ? 76 : course.progressPct) : null;
            const parentTrack = TRACKS_DATA.find((t) => t.courseIds.includes(course.id));

            return (
              <article
                key={course.id}
                className={`${styles.courseCard} ${styles.staggerItem}`}
                style={{ '--stagger-index': idx } as CSSProperties}
              >
                <div className={styles.courseCover}>
                  <Image
                    src={course.coverSrc}
                    alt={`Capa do curso ${course.title}`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1120px) 50vw, 33vw"
                    style={{ objectFit: 'cover' }}
                  />
                  <div className={styles.courseCoverFade} />
                  <span className={styles.courseCoverBadge}>
                    <ProtoIcon name={LANG_ICONS[course.language]} size={12} />
                    <span>{course.language}</span>
                  </span>
                </div>

                <div className={styles.courseBody}>
                  <div className={styles.rowBetween}>
                    <span className={isRecommended || course.progressPct ? styles.badgePurple : styles.badgeNeutral}>
                      {isRecommended ? 'Recomendado' : course.fitTag}
                    </span>
                    <span className={styles.metaText}>{course.level}</span>
                  </div>

                  <h2 className={styles.courseTitle}>{course.title}</h2>
                  <p className={styles.courseSummary}>{course.summary}</p>

                  <div className={styles.courseMetaRow}>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="layers" size={12} />
                      <span>{course.modulesCount} mód.</span>
                    </span>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="terminal" size={12} />
                      <span>{course.challengesCount} desafios</span>
                    </span>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="clock" size={12} />
                      <span>{course.estimatedHours}</span>
                    </span>
                  </div>

                  {parentTrack && (
                    <p className={styles.metaText}>
                      Integra a trilha: <strong style={{ color: 'var(--body)' }}>{parentTrack.title}</strong>
                    </p>
                  )}

                  {progress !== null && (
                    <ProgressBar label={`Progresso em ${course.title}`} value={progress} />
                  )}
                </div>

                <div className={styles.courseFooter}>
                  <span className={styles.metaText}>
                    {progress !== null ? `${progress}% concluído` : 'Sandbox interativo'}
                  </span>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => {
                      onUpdateSharedState({ selectedCourseTitle: course.title });
                      onNavigate('trilha');
                    }}
                  >
                    <span>{course.progressPct ? 'Continuar' : 'Explorar'}</span>
                    <ProtoIcon name="arrowRight" size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
