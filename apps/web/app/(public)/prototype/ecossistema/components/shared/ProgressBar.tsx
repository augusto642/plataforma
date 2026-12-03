import styles from '../../ecosystem.module.css';

interface ProgressBarProps {
  label: string;
  value: number;
  tone?: 'purple' | 'green' | 'amber';
}

export function ProgressBar({ label, value, tone = 'purple' }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={styles.progressTrack}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`${styles.progressFill} ${tone === 'green' ? styles.progressFillGreen : ''}`}
        style={{
          transform: `scaleX(${clamped / 100})`,
          ...(tone === 'amber' ? { background: 'var(--amber)' } : {}),
        }}
      />
    </div>
  );
}
