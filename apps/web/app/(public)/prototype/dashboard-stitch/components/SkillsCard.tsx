import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import { SKILLS_DATA, type SkillFilter } from '../dashboard-data';
import styles from '../dashboard-stitch.module.css';
import { Icon } from './Icon';

type ViewMode = 'split' | 'radar' | 'table';

const FILTER_OPTIONS: ReadonlyArray<{ key: SkillFilter; label: string }> = [
  { key: 'all', label: 'Todas' },
  { key: 'tech', label: 'Técnicas' },
  { key: 'soft', label: 'Comportamentais' },
];

export function SkillsCard({
  filter,
  onFilterChange,
}: {
  filter: SkillFilter;
  onFilterChange: (next: SkillFilter) => void;
}) {
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  const cx = 170;
  const cy = 170;
  const radius = 112;

  const visibleSkills =
    filter === 'all' ? SKILLS_DATA : SKILLS_DATA.filter((s) => s.category === filter);

  const avgCurrent = (
    visibleSkills.reduce((sum, s) => sum + s.current, 0) / visibleSkills.length
  )
    .toFixed(1)
    .replace('.', ',');
  const avgInitial = (
    visibleSkills.reduce((sum, s) => sum + s.initial, 0) / visibleSkills.length
  )
    .toFixed(1)
    .replace('.', ',');

  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / SKILLS_DATA.length - Math.PI / 2;
    const r = radius * (value / 100);
    return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
  };

  const polygon = (field: 'current' | 'initial') =>
    SKILLS_DATA.map((skill, index) => point(index, skill[field])).join(' ');

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const nextIndex =
      event.key === 'ArrowRight'
        ? (index + 1) % FILTER_OPTIONS.length
        : (index - 1 + FILTER_OPTIONS.length) % FILTER_OPTIONS.length;
    const next = FILTER_OPTIONS[nextIndex];
    onFilterChange(next.key);
    const parent = event.currentTarget.parentElement;
    const buttons = parent?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[nextIndex]?.focus();
  }

  return (
    <article className={styles.skillsCard}>
      <div className={styles.skillsHeader}>
        <div>
          <span>Desempenho</span>
          <strong>Competências práticas</strong>
        </div>

        <div className={styles.skillsControls}>
          <div className={styles.skillTabs} role="tablist" aria-label="Filtrar competências">
            {FILTER_OPTIONS.map((opt, idx) => (
              <button
                key={opt.key}
                type="button"
                role="tab"
                id={`skill-tab-${opt.key}`}
                aria-selected={filter === opt.key}
                aria-controls="skills-tabpanel"
                tabIndex={filter === opt.key ? 0 : -1}
                className={`${styles.skillTabBtn} ${filter === opt.key ? styles.skillTabOn : ''}`}
                onClick={() => onFilterChange(opt.key)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className={styles.viewToggle} role="group" aria-label="Modo de visualização">
            {(
              [
                ['split', 'Ambos'],
                ['radar', 'Radar'],
                ['table', 'Tabela'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                aria-pressed={viewMode === mode}
                className={`${styles.skillTabBtn} ${viewMode === mode ? styles.skillTabOn : ''}`}
                onClick={() => setViewMode(mode)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        id="skills-tabpanel"
        role="tabpanel"
        aria-labelledby={`skill-tab-${filter}`}
        className={`${styles.skillsProfile} ${viewMode !== 'split' ? styles.skillsProfileSingle : ''}`}
      >
        {viewMode !== 'table' && (
          <div className={styles.skillsVisual}>
            <svg
              className={styles.skillsRadar}
              viewBox="-36 -10 412 360"
              role="img"
              aria-label="Radar de habilidades: JavaScript, lógica, HTML/CSS, Git, persistência, colaboração e comunicação"
            >
              {[0.25, 0.5, 0.75, 1].map((scale) => {
                const points = SKILLS_DATA.map((_, index) => {
                  const angle = (Math.PI * 2 * index) / SKILLS_DATA.length - Math.PI / 2;
                  const r = radius * scale;
                  return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
                }).join(' ');
                return <polygon key={scale} className={styles.radarGrid} points={points} />;
              })}
              <polygon className={styles.radarInitial} points={polygon('initial')} />
              <polygon className={styles.radarCurrent} points={polygon('current')} />
              {SKILLS_DATA.map((skill, index) => {
                const angle = (Math.PI * 2 * index) / SKILLS_DATA.length - Math.PI / 2;
                const pointRadius = radius * (skill.current / 100);
                const px = cx + pointRadius * Math.cos(angle);
                const py = cy + pointRadius * Math.sin(angle);
                const labelRadius = radius + 20;
                const x = cx + labelRadius * Math.cos(angle);
                const y = cy + labelRadius * Math.sin(angle) + 3;
                const anchor =
                  Math.cos(angle) > 0.35 ? 'start' : Math.cos(angle) < -0.35 ? 'end' : 'middle';
                const dimmed = filter !== 'all' && skill.category !== filter;
                return (
                  <g key={skill.name} opacity={dimmed ? 0.25 : 1}>
                    <circle
                      cx={px}
                      cy={py}
                      r="4.5"
                      fill="var(--purple-light)"
                      stroke="#070a12"
                      strokeWidth="2"
                    />
                    <text x={x} y={y} textAnchor={anchor} className={styles.radarLabel}>
                      {skill.name}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className={styles.radarLegend}>
              <span><i className={styles.radarLegendCurrent} /> Nível atual</span>
              <span><i className={styles.radarLegendInitial} /> Diagnóstico inicial</span>
            </div>
          </div>
        )}

        {viewMode !== 'radar' && (
          <div className={styles.skillTable}>
            <div className={styles.skillTableHeader}>
              <span>Competência</span>
              <span>Progresso</span>
              <span>Atual</span>
              <span>Início</span>
            </div>
            {visibleSkills.map((skill, index) => (
              <div
                className={styles.skillTableRow}
                key={skill.name}
                style={{ '--row-index': index } as CSSProperties}
              >
                <strong>
                  <span className={styles.skillIcon}>
                    <Icon name={skill.icon} />
                  </span>
                  {skill.name}
                </strong>
                <div className={styles.skillTableBar} aria-hidden="true">
                  <i style={{ '--bar-scale': skill.current / 100 } as CSSProperties} />
                </div>
                <b>{skill.current}</b>
                <span>{skill.initial}</span>
              </div>
            ))}
            <div className={styles.skillTableAverage}>
              <strong>Média do filtro</strong>
              <span />
              <b>{avgCurrent}</b>
              <span>{avgInitial}</span>
            </div>
          </div>
        )}
      </div>

      <span className={styles.skillsNote}>
        Dados fictícios desta prévia · escala 0–100.
      </span>
    </article>
  );
}
