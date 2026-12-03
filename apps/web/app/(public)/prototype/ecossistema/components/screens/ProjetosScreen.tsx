'use client';

import Image from 'next/image';
import type { CSSProperties } from 'react';
import { PROJECTS_DATA, type GuidedProjectItem } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

interface ProjetosScreenProps extends ScreenComponentProps {
  onStartProject?: (proj: GuidedProjectItem) => void;
}

export function ProjetosScreen({ onUpdateSharedState, onNavigate, onStartProject }: ProjetosScreenProps) {
  return (
    <div className={styles.stack}>
      <section className={`${styles.surfaceCard} ${styles.rowBetween}`}>
        <div className={styles.stackSm} style={{ gap: 2 }}>
          <span className={styles.kicker}>Portfólio prático · Repositórios Gitea</span>
          <h2 className={styles.cardHeading}>Projetos guiados por etapas</h2>
          <p className={styles.metaText}>
            Cada etapa é validada por testes automatizados no repositório antes de liberar a próxima entrega.
          </p>
        </div>
        <span className={styles.badgePurple}>
          <ProtoIcon name="layers" size={12} /> {PROJECTS_DATA.length} projetos ativos
        </span>
      </section>

      <div className={styles.grid2}>
        {PROJECTS_DATA.map((proj, idx) => {
          const pct = Math.round((proj.completedMilestones / proj.totalMilestones) * 100);
          return (
            <article
              key={proj.id}
              className={`${styles.courseCard} ${styles.staggerItem}`}
              style={{ '--stagger-index': idx } as CSSProperties}
            >
              <div className={styles.courseCover}>
                <Image
                  src={proj.coverSrc}
                  alt={`Capa do projeto ${proj.title}`}
                  width={600}
                  height={210}
                  unoptimized
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div className={styles.courseCoverFade} />
                <span className={styles.challengeCoverBadgeLeft}>
                  <span className={proj.status === 'in_progress' ? styles.badgeSuccess : styles.badgeNeutral}>
                    {proj.status === 'in_progress' ? 'Em andamento' : 'Não iniciado'}
                  </span>
                </span>
                <span className={styles.courseCoverBadge}>
                  <ProtoIcon name="terminal" size={11} />
                  <span>{proj.level}</span>
                </span>
              </div>

              <div className={styles.courseBody}>
                <div className={styles.rowBetween}>
                  <span className={styles.badgePurple}>{proj.stack}</span>
                  <span className={styles.mono} style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {proj.repoName}
                  </span>
                </div>

                <h3 className={styles.courseTitle}>{proj.title}</h3>
                <p className={styles.courseSummary}>{proj.summary}</p>

                <div className={styles.courseMetaRow}>
                  <span className={styles.courseMetaItem}>
                    <ProtoIcon name="clock" size={11} />
                    {proj.estimatedHours}
                  </span>
                  <span className={styles.courseMetaItem}>
                    <ProtoIcon name="sparkles" size={11} />+{proj.xp} XP
                  </span>
                  <span className={styles.courseMetaItem}>
                    <ProtoIcon name="check" size={11} />
                    {proj.completedMilestones}/{proj.totalMilestones} etapas
                  </span>
                </div>

                <ProgressBar label={`Progresso de ${proj.title}`} value={pct} />

                <ul className={styles.briefingChecklist}>
                  {proj.milestones.map((m, mIdx) => {
                    const done = mIdx < proj.completedMilestones;
                    return (
                      <li
                        key={m}
                        className={styles.briefingCheckItem}
                        style={{ color: done ? 'var(--green)' : 'var(--body)' }}
                      >
                        <ProtoIcon name={done ? 'check' : 'lock'} size={13} />
                        <span>{m}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className={styles.courseFooter}>
                <span className={styles.metaText}>{pct}% concluído</span>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => {
                    if (onStartProject) {
                      onStartProject(proj);
                      return;
                    }
                    onUpdateSharedState({
                      activeExerciseId: proj.id === 'cli-financeiro' ? 'cli-financeiro' : 'aplicar-taxa',
                      activeIdeTitle: `Projeto · ${proj.title}`,
                    });
                    onNavigate('desafios');
                  }}
                >
                  <ProtoIcon name="play" size={12} />
                  <span>{proj.status === 'in_progress' ? 'Continuar projeto' : 'Começar projeto'}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
