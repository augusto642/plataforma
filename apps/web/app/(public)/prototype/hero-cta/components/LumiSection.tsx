'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { TrackedLink } from '../../../../components/landing/TrackedLink';
import styles from '../hero-cta.module.css';
import { handleTabKeyNav, SOCRATIC_LEVELS } from '../prototype-data';
import { useSlidingPill } from './useSlidingPill';

export interface LumiSectionProps {
  animationsEnabled: boolean;
  isPageVisible: boolean;
}

export function LumiSection({ animationsEnabled, isPageVisible }: LumiSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const levelRowRef = useRef<HTMLDivElement>(null);
  const levelPillRef = useRef<HTMLSpanElement>(null);
  const socraticQuoteRef = useRef<HTMLDivElement>(null);

  const [sectionVisible, setSectionVisible] = useState(false);
  const [socraticLevel, setSocraticLevel] = useState<1 | 2 | 3>(1);
  const [socraticUserSelected, setSocraticUserSelected] = useState(false);
  const [typedTutorChars, setTypedTutorChars] = useState<number>(SOCRATIC_LEVELS[1].reply.length);
  const [tutorTypingPhase, setTutorTypingPhase] = useState<'thinking' | 'typing' | 'done'>('done');

  const activeSocratic = SOCRATIC_LEVELS[socraticLevel];
  const socraticCycleLive = animationsEnabled && !socraticUserSelected;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setSectionVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => setSectionVisible(entry.isIntersecting));
      },
      { rootMargin: '140px 0px', threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useSlidingPill(levelRowRef, levelPillRef, socraticLevel, '[aria-selected="true"]', false, animationsEnabled);

  useGSAP(
    () => {
      const fullReply = SOCRATIC_LEVELS[socraticLevel].reply;
      if (!animationsEnabled || !sectionVisible || !isPageVisible) {
        setTutorTypingPhase('done');
        setTypedTutorChars(fullReply.length);
        return;
      }

      let lastChars = -1;
      const proxy = { chars: 0 };
      const tl = gsap.timeline();

      setTutorTypingPhase('thinking');
      setTypedTutorChars(0);

      tl.to({}, { duration: 0.45 })
        .call(() => setTutorTypingPhase('typing'))
        .to(proxy, {
          chars: fullReply.length,
          duration: 1.7,
          ease: 'none',
          onUpdate: () => {
            const next = Math.floor(proxy.chars);
            if (next !== lastChars) {
              lastChars = next;
              setTypedTutorChars(next);
            }
          },
        })
        .call(() => setTutorTypingPhase('done'));

      if (!socraticUserSelected) {
        tl.to({}, { duration: 3.3 }).call(() => {
          setSocraticLevel((prev) => (prev === 3 ? 1 : ((prev + 1) as 1 | 2 | 3)));
        });
      }

      return () => {
        tl.kill();
      };
    },
    { dependencies: [socraticLevel, animationsEnabled, sectionVisible, socraticUserSelected, isPageVisible], scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className={styles.section} id="tutoria-socratica" aria-labelledby="tutoria-title">
      <div className={styles.sectionHead} data-reveal="head">
        <span className={styles.sectionLabel}>Tutoria socrática</span>
        <h2 id="tutoria-title">Por que a tutora dá pistas em vez da resposta pronta</h2>
        <p>
          Copiar código resolvido passa no teste imediato, mas trava no exercício seguinte. Veja no chat como a tutora
          Lumi avança por 3 níveis até você corrigir o erro.
        </p>
      </div>

      <div className={styles.compareGrid}>
        <article className={styles.compareCard} data-reveal="item">
          <span className={`${styles.sectionLabel} ${styles.amberLabel}`}>Chat genérico</span>
          <h3>Entrega o código corrigido</h3>
          <p className={styles.compareQuote}>
            “Aqui está a solução: <code>return valor * 2;</code>. Copie e cole no seu arquivo.”
          </p>
          <p className={styles.mutedNote13}>
            Os testes ficam verdes agora, porém na próxima tela em branco você continua sem saber diagnosticar a falha.
          </p>
        </article>

        <article className={`${styles.compareCard} ${styles.compareCardSocratic}`} data-reveal="item">
          <span className={`${styles.sectionLabel} ${styles.violetLabel}`}>Tutora Lumi na Nexus Code</span>
          <h3>Chat em 3 níveis baseado nos testes</h3>
          <div ref={levelRowRef} className={styles.levelRow} role="tablist" aria-label="Nível de pista socrática">
            <span ref={levelPillRef} className={styles.levelPill} aria-hidden="true" />
            {([1, 2, 3] as const).map((lvl) => {
              const isSelected = socraticLevel === lvl;
              return (
                <button
                  key={lvl}
                  id={`socratic-tab-${lvl}`}
                  role="tab"
                  type="button"
                  className={styles.levelBtn}
                  aria-selected={isSelected}
                  aria-controls="socratic-panel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => {
                    setSocraticUserSelected(true);
                    setSocraticLevel(lvl);
                  }}
                  onKeyDown={(e) =>
                    handleTabKeyNav(e, ['1', '2', '3'], String(socraticLevel), (k) => {
                      setSocraticUserSelected(true);
                      setSocraticLevel(Number(k) as 1 | 2 | 3);
                    })
                  }
                >
                  Nível {lvl}
                </button>
              );
            })}
          </div>

          <div id="socratic-panel" role="tabpanel" aria-labelledby={`socratic-tab-${socraticLevel}`} className={styles.socraticChatBox}>
            <div className={styles.socraticChatTop}>
              <span>{activeSocratic.badge}</span>
              <span className={styles.socraticTypingBadge}>
                <span
                  className={`${styles.modeLiveDot} ${
                    animationsEnabled && (tutorTypingPhase === 'thinking' || tutorTypingPhase === 'typing')
                      ? styles.modeLiveDotActive
                      : ''
                  }`}
                  aria-hidden="true"
                />
                {tutorTypingPhase === 'thinking'
                  ? 'Lumi pensando...'
                  : tutorTypingPhase === 'typing'
                    ? 'Lumi digitando...'
                    : socraticCycleLive
                      ? 'Avanço automático ativo'
                      : 'Respondido'}
              </span>
            </div>

            <div className={styles.studentChatBubble}>
              <code>{activeSocratic.student}</code>
            </div>

            <div ref={socraticQuoteRef} className={styles.tutorChatBubble} aria-live="polite">
              <span className={styles.tutorChatGhost} aria-hidden="true">
                {activeSocratic.reply}
              </span>
              <div className={styles.tutorChatLive}>
                {tutorTypingPhase === 'thinking' ? (
                  <span className={styles.typingDots} aria-label="Lumi escrevendo resposta">
                    <span className={styles.typingDot} />
                    <span className={styles.typingDot} />
                    <span className={styles.typingDot} />
                  </span>
                ) : (
                  <span>
                    {activeSocratic.reply.slice(0, typedTutorChars)}
                    {tutorTypingPhase === 'typing' && <span className={styles.codeCursor} aria-hidden="true" />}
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className={styles.mutedNote13}>
            Aqui as respostas são locais. Na conta gratuita, a Lumi lê o seu código e os erros reais do sandbox,
            indicando a origem de cada orientação.
          </p>
        </article>
      </div>

      <aside className={styles.midBridge} data-reveal="item" aria-label="Ponte para montar sua trilha gratuita">
        <div>
          <span className={styles.sectionLabel}>Próximo passo</span>
          <h3>Quer pistas no seu próprio código?</h3>
          <p>
            Crie sua conta gratuita para testar exercícios completos no Piston e acompanhar as perguntas da Lumi sobre as
            suas falhas.
          </p>
        </div>
        <div className={styles.midBridgeActions}>
          <TrackedLink className={styles.primaryBtn} href="/register" ctaId="proto_mid_signup" event="trilha_cta">
            Criar conta gratuita <span className={styles.ctaArrow} aria-hidden="true">↗</span>
          </TrackedLink>
          <span className={styles.mutedNote12}>Cadastro em 1 passo, sem cartão de crédito</span>
        </div>
      </aside>
    </section>
  );
}
