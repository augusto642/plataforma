'use client';

import { useState } from 'react';
import { REVIEW_QUEUE_DATA } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { CodeSnippet } from '../CodeSnippet';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

export function RevisaoScreen({ sharedState, onOpenTutor, onAnnounce }: ScreenComponentProps) {
  const [reviewMode, setReviewMode] = useState<'lumi' | 'exercicio'>('lumi');
  const [reviewIndex, setReviewIndex] = useState(0);
  const [showReviewHint, setShowReviewHint] = useState(false);
  const [clozeChoice, setClozeChoice] = useState<string | null>(null);
  const [completedReviews, setCompletedReviews] = useState<string[]>([]);

  const activeCard = REVIEW_QUEUE_DATA[reviewIndex % REVIEW_QUEUE_DATA.length];
  const progressPct = Math.round((completedReviews.length / REVIEW_QUEUE_DATA.length) * 100);

  const markReview = (grade: string, nextDays: number) => {
    setCompletedReviews((prev) => (prev.includes(activeCard.id) ? prev : [...prev, activeCard.id]));
    setShowReviewHint(false);
    setClozeChoice(null);
    setReviewIndex((i) => (i + 1) % REVIEW_QUEUE_DATA.length);
    onAnnounce(`Revisão "${activeCard.title}" agendada (${grade}, +${nextDays}d).`);
  };

  return (
    <div className={styles.stack}>
      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.stackSm} style={{ gap: 4, maxWidth: 680 }}>
            <span className={styles.kicker}>
              Retenção ativa · {sharedState.dailyReviewGoal} cartões por dia (~4 min)
            </span>
            <h2 className={styles.cardHeading}>Fixe o que você já aprendeu antes de esquecer</h2>
            <p className={styles.bodyText}>
              Esta fila reúne automaticamente conceitos e erros reais dos desafios que você resolveu. Em poucos minutos
              por dia, você pratica lembrar da solução antes que ela saia da memória.
            </p>
          </div>
          <div className={styles.chipRow} role="group" aria-label="Modo de revisão">
            <button
              type="button"
              aria-pressed={reviewMode === 'lumi'}
              className={`${styles.chip} ${reviewMode === 'lumi' ? styles.chipActive : ''}`}
              onClick={() => setReviewMode('lumi')}
            >
              <ProtoIcon name="sparkles" size={12} />
              <span>Tutora Lumi</span>
            </button>
            <button
              type="button"
              aria-pressed={reviewMode === 'exercicio'}
              className={`${styles.chip} ${reviewMode === 'exercicio' ? styles.chipActive : ''}`}
              onClick={() => setReviewMode('exercicio')}
            >
              <ProtoIcon name="code" size={12} />
              <span>Lacuna de código</span>
            </button>
          </div>
        </div>

        <div className={styles.moduleGrid} aria-label="Como funciona a revisão espaçada">
          <div className={styles.wellBox}>
            <div className={styles.rowWrap} style={{ marginBottom: 4 }}>
              <span className={styles.metricIconBox} style={{ width: 24, height: 24 }}>
                <ProtoIcon name="book" size={12} />
              </span>
              <strong style={{ fontSize: 13, color: 'var(--text)' }}>1. Lembre primeiro</strong>
            </div>
            <p className={styles.metaText}>Tente responder de memória antes de revelar qualquer dica.</p>
          </div>

          <div className={styles.wellBox}>
            <div className={styles.rowWrap} style={{ marginBottom: 4 }}>
              <span className={styles.metricIconBox} style={{ width: 24, height: 24 }}>
                <ProtoIcon name="code" size={12} />
              </span>
              <strong style={{ fontSize: 13, color: 'var(--text)' }}>2. Valide no código</strong>
            </div>
            <p className={styles.metaText}>Alterne para “Lacuna de código” ou debata com a Lumi.</p>
          </div>

          <div className={styles.wellBox}>
            <div className={styles.rowWrap} style={{ marginBottom: 4 }}>
              <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`} style={{ width: 24, height: 24 }}>
                <ProtoIcon name="clock" size={12} />
              </span>
              <strong style={{ fontSize: 13, color: 'var(--text)' }}>3. Espaçe o retorno</strong>
            </div>
            <p className={styles.metaText}>Quanto mais fácil lembrar, maior o intervalo até a próxima revisão.</p>
          </div>
        </div>

        <ProgressBar label="Meta diária de revisão" value={progressPct} />

        <div className={styles.metricStrip} style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', paddingTop: 4, borderTop: 'none' }}>
          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
              <ProtoIcon name="check" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>
                {completedReviews.length}/{REVIEW_QUEUE_DATA.length}
              </div>
              <div className={styles.metaText}>Revisados hoje</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={styles.metricIconBox}>
              <ProtoIcon name="clock" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>{activeCard.intervalDays} dias</div>
              <div className={styles.metaText}>Intervalo deste conceito</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconAmber}`}>
              <ProtoIcon name="flame" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>94%</div>
              <div className={styles.metaText}>Taxa de retenção</div>
            </div>
          </div>
        </div>
      </section>

      <article
        key={activeCard.id}
        aria-live="polite"
        className={`${styles.surfaceCard} ${styles.stack} ${styles.fadeInPanel}`}
      >
        <div className={styles.rowBetween}>
          <div className={styles.rowWrap}>
            <span className={styles.badgeWarning}>
              <ProtoIcon name="clock" size={11} /> {activeCard.dueLabel}
            </span>
            <span className={styles.badgePurple}>
              <ProtoIcon name="book" size={11} /> {activeCard.concept}
            </span>
          </div>
          <span className={styles.metaText}>
            Cartão {(reviewIndex % REVIEW_QUEUE_DATA.length) + 1} de {REVIEW_QUEUE_DATA.length} · +15 XP
          </span>
        </div>

        <div className={styles.stackSm} style={{ gap: 4 }}>
          <h3 className={styles.cardHeading}>{activeCard.title}</h3>
          <span className={styles.metaText}>
            Origem: gerado a partir da sua prática anterior neste tópico para evitar esquecimento.
          </span>
        </div>

        <p style={{ margin: 0, fontSize: 15, color: 'var(--text)', lineHeight: 1.55 }}>{activeCard.prompt}</p>

        {reviewMode === 'exercicio' && (
          <div className={styles.stackSm}>
            <CodeSnippet code={activeCard.codeSnippet} />
            <div className={styles.wellBox}>
              <p className={styles.bodyText} style={{ marginBottom: 8 }}>
                Complete mentalmente a lacuna de recordação ativa:{' '}
                <code className={styles.mono}>{activeCard.clozePrompt}</code>
              </p>
              <div className={styles.chipRow} role="group" aria-label="Completar lacuna de código">
                {activeCard.clozeOptions.map((op) => (
                  <button
                    key={op}
                    type="button"
                    aria-pressed={clozeChoice === op}
                    className={`${styles.chip} ${clozeChoice === op ? styles.chipActive : ''}`}
                    onClick={() => setClozeChoice(op)}
                  >
                    {op}
                  </button>
                ))}
              </div>
              {clozeChoice && (
                <p
                  style={{
                    margin: '8px 0 0',
                    fontSize: 12,
                    color: clozeChoice === activeCard.clozeAnswer ? 'var(--green)' : 'var(--amber)',
                  }}
                >
                  {clozeChoice === activeCard.clozeAnswer
                    ? `Exato! ${activeCard.clozeExplanation}`
                    : `Quase: ${activeCard.clozeExplanation}`}
                </p>
              )}
            </div>
          </div>
        )}

        {showReviewHint ? (
          <div className={`${styles.wellBox} ${styles.fadeInPanel} ${styles.bodyText}`}>
            <strong>Dica socrática:</strong> {activeCard.hint}
          </div>
        ) : (
          <div className={`${styles.wellBox} ${styles.rowBetween}`}>
            <span className={styles.mutedText}>Tente responder de memória antes de revelar a dica.</span>
            <button type="button" className={styles.btnSecondary} onClick={() => setShowReviewHint(true)}>
              <ProtoIcon name="sparkles" size={13} />
              <span>Mostrar dica socrática</span>
            </button>
          </div>
        )}

        <div className={styles.rowBetween}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() =>
              onOpenTutor(
                `Revisão · ${activeCard.title}`,
                activeCard.hint,
                `Relembre o conceito de "${activeCard.concept}" aplicado ao exemplo.`,
                'Explique qual efeito colateral ou bug essa prática evita antes de classificar sua retenção.'
              )
            }
          >
            <ProtoIcon name="sparkles" size={13} />
            <span>Debater com a Tutora Lumi</span>
          </button>
          <div className={styles.chipRow}>
            <button type="button" className={styles.btnSecondary} onClick={() => markReview('Difícil', 1)}>
              Difícil · amanhã (1d)
            </button>
            <button type="button" className={styles.btnSecondary} onClick={() => markReview('Bom', 4)}>
              Bom · em 4 dias
            </button>
            <button type="button" className={styles.btnPrimary} onClick={() => markReview('Fácil', 9)}>
              <ProtoIcon name="check" size={13} />
              <span>Fácil · em 9 dias</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
