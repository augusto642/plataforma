import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { TOWER_MILESTONES } from '../dashboard-data';
import styles from '../dashboard-stitch.module.css';
import { Icon } from './Icon';

export function MinimalTowerPanel() {
  return (
    <div className={styles.towerMinimalCard}>
      <div className={styles.towerVisualZone}>
        <div className={styles.towerVisualHeader}>
          <span className={styles.towerStatus}>
            <i aria-hidden="true" />
            Casa 7 de 30 · prévia ilustrativa
          </span>
          <span className={styles.towerFloorTag}>Andar 01 · dado diário</span>
        </div>

        <div className={styles.towerHeroRow}>
          <div className={styles.towerArtWrap}>
            <Image
              src="/images/torre-stitch.jpg"
              alt="Torre de Desafios Nexus Code"
              width={72}
              height={72}
            />
          </div>
          <div className={styles.towerMetric}>
            <strong>
              7 <em>/ 30 casas</em>
            </strong>
            <span>23,3% do Andar 01 concluído</span>
          </div>
        </div>

        <div
          className={styles.towerProgressBar}
          role="progressbar"
          aria-label="Progresso na Torre de Desafios"
          aria-valuemin={0}
          aria-valuemax={30}
          aria-valuenow={7}
          aria-valuetext="7 de 30 casas concluídas"
        >
          <span style={{ '--bar-scale': '0.2333' } as CSSProperties} />
        </div>

        <ol className={styles.towerMilestoneTrack} aria-label="Marcos do Andar 01">
          {TOWER_MILESTONES.map((m) => (
            <li
              key={m.step}
              className={
                m.state === 'done'
                  ? styles.milestoneDone
                  : m.state === 'current'
                    ? styles.milestoneCurrent
                    : m.state === 'boss'
                      ? styles.milestoneBoss
                      : styles.milestoneUpcoming
              }
            >
              <span className={styles.milestoneDot}>{m.step}</span>
              <small>{m.label}</small>
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.towerActionZone}>
        <div>
          <span className={styles.towerNextLabel}>Próximo passo · Casa 8</span>
          <h3>Desafio de lógica com retorno</h3>
          <p>Na plataforma real, role o dado diário na Torre para avançar até o guardião da casa 30.</p>
        </div>

        <div className={styles.towerActions}>
          <Link
            className={styles.primaryAction}
            href="/torre"
            aria-label="Continuar desafio da Casa 8 na Torre (requer login)"
          >
            Continuar
            <Icon name="arrow" className={styles.arrowShift} />
          </Link>
        </div>
      </div>
    </div>
  );
}
