'use client';

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import { useState } from 'react';
import type { FaqItem } from '../../../../components/landing/faq-data';
import { TrackedLink } from '../../../../components/landing/TrackedLink';
import styles from '../hero-cta.module.css';

export interface PlanosFaqCtaSectionProps {
  isPrototypePreview?: boolean;
  isFreeAlphaMode: boolean;
  proMonthlyLabel: string;
  proAnnualMonthlyLabel: string;
  proAnnualTotalLabel: string;
  faqItems: FaqItem[];
}

export function PlanosFaqCtaSection({
  isPrototypePreview = false,
  isFreeAlphaMode,
  proMonthlyLabel,
  proAnnualMonthlyLabel,
  proAnnualTotalLabel,
  faqItems,
}: PlanosFaqCtaSectionProps) {
  const [openFaqIndices, setOpenFaqIndices] = useState<Set<number>>(() => new Set());

  function toggleFaq(idx: number) {
    setOpenFaqIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
    setTimeout(() => ScrollTrigger.refresh(), 280);
  }

  return (
    <>
      <section className={styles.section} id="planos" aria-labelledby="planos-title">
        <div className={styles.sectionHead} data-reveal="head">
          <span className={styles.sectionLabel}>Planos</span>
          <h2 id="planos-title">Comece grátis. Valores abertos desde o início.</h2>
          <p>
            {isFreeAlphaMode
              ? 'Durante o alfa, você acessa o plano Iniciante gratuitamente, sem cartão ou cobrança.'
              : 'Plano Iniciante gratuito disponível agora. Planos pagos listados em referência transparente.'}
          </p>
        </div>

        <div className={isFreeAlphaMode ? styles.pricingGridAlpha : styles.pricingGrid}>
          <article className={`${styles.planCard} ${styles.planActionable}`} data-reveal="item">
            <div>
              <span className={styles.planKicker}>PLANO GRATUITO · ATIVO</span>
              <h3>Iniciante</h3>
              <p className={styles.mutedNote14}>
                Para praticar lógica, usar a tutoria socrática e jogar a Torre desde o primeiro acesso.
              </p>
            </div>
            <div className={styles.planPrice}>
              <strong>R$ 0</strong>
              <p>{isFreeAlphaMode ? 'Gratuito durante o alfa, sem cobrança.' : 'Sem cartão para começar.'}</p>
            </div>
            <ul className={styles.bulletList}>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span>
                <span>Trilha recomendada e Torre de Desafios</span>
              </li>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span>
                <span>Tutoria de IA socrática com histórico na conta</span>
              </li>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span>
                <span>Execução em sandbox Piston e comunidade</span>
              </li>
            </ul>
            <TrackedLink className={styles.primaryBtn} href="/register" ctaId="proto_plan_free" event="pricing_cta">
              Começar no plano Iniciante <span className={styles.ctaArrow} aria-hidden="true">↗</span>
            </TrackedLink>
          </article>

          {!isFreeAlphaMode && (
            <>
              <article className={`${styles.planCard} ${styles.planFeatured}`} data-reveal="item">
                <div>
                  <span className={styles.planKicker}>PLANO PAGO · REFERÊNCIA</span>
                  <h3>Pro</h3>
                  <p className={styles.mutedNote14}>
                    Para avançar nas trilhas Júnior e Pleno com simulador e revisão detalhada.
                  </p>
                </div>
                <div className={styles.planPrice}>
                  <strong>{proMonthlyLabel}</strong>
                  <p>
                    No anual: {proAnnualMonthlyLabel}/mês ({proAnnualTotalLabel}/ano).
                  </p>
                </div>
                <ul className={styles.bulletList}>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Trilhas completas de Júnior e Pleno</span>
                  </li>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Certificado verificado por código SHA-256</span>
                  </li>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Simulador de entrevista e revisão linha a linha por IA</span>
                  </li>
                </ul>
                <div className={styles.planStatus}>Cobrança ainda não ativada (valor de referência)</div>
              </article>

              <article className={styles.planCard} data-reveal="item">
                <div>
                  <span className={styles.planKicker}>PLANO PAGO · EM DEFINIÇÃO</span>
                  <h3>Carreira</h3>
                  <p className={styles.mutedNote14}>Preparação direcionada para processos seletivos e histórico técnico.</p>
                </div>
                <div className={styles.planPrice}>
                  <strong>Preço a definir</strong>
                  <p>Benefícios previstos; contratação ainda não disponível.</p>
                </div>
                <ul className={styles.bulletList}>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Tudo previsto no plano Pro</span>
                  </li>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Preparação técnica orientada a vagas</span>
                  </li>
                  <li>
                    <span className={styles.pillCheck} aria-hidden="true">✓</span>
                    <span>Simulações de entrevista com histórico detalhado</span>
                  </li>
                </ul>
                <div className={styles.planStatus}>Em planejamento (sem venda ativa)</div>
              </article>
            </>
          )}
        </div>
      </section>

      <section className={styles.section} id="duvidas" aria-labelledby="duvidas-title">
        <div className={styles.faqGrid} data-reveal="item">
          <div>
            <span className={styles.sectionLabel}>Perguntas frequentes</span>
            <h2 id="duvidas-title" className={styles.sectionHeading}>
              Dúvidas antes de começar
            </h2>
            <p className={styles.mutedNote15}>
              Respostas diretas sobre execução em sandbox, nível iniciante, certificados verificáveis e cobrança.
            </p>
          </div>
          <div>
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIndices.has(idx);
              return (
                <div key={item.question} className={styles.faqItem} data-open={isOpen}>
                  <button
                    type="button"
                    className={styles.faqTrigger}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    id={`faq-trigger-${idx}`}
                    onClick={() => toggleFaq(idx)}
                  >
                    <span>{item.question}</span>
                    <span className={styles.faqChevron} aria-hidden="true">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M4 6.5L8 10.5L12 6.5"
                          stroke="currentColor"
                          strokeWidth="1.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </button>
                  <div
                    id={`faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`faq-trigger-${idx}`}
                    className={styles.faqPanel}
                  >
                    <div className={styles.faqPanelInner}>
                      <p>{item.answer}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.section} id="conta-gratuita" aria-labelledby="final-cta-title">
        <div className={styles.finalCard} data-reveal="item">
          <div className={styles.finalMain}>
            <span className={styles.sectionLabel}>Conta gratuita</span>
            <h2 id="final-cta-title">Continue sua prática dentro da plataforma.</h2>
            <p>
              Passe das expressões desta prévia para atividades completas no editor, com validação automática no sandbox e
              pistas da Lumi sem custo para iniciar.
            </p>
            <div className={styles.heroCtaGroup}>
              <TrackedLink className={styles.primaryBtn} href="/register" ctaId="proto_final_primary" event="final_cta">
                Criar conta gratuita <span className={styles.ctaArrow} aria-hidden="true">↗</span>
              </TrackedLink>
            </div>
            <ul className={styles.pills} aria-label="Condições da conta gratuita">
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span>{' '}
                {isFreeAlphaMode ? 'Gratuito durante o alfa' : 'Plano Iniciante gratuito'}
              </li>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span> Sem cartão de crédito
              </li>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span> E-mail, senha e aceite (18+)
              </li>
              <li>
                <span className={styles.pillCheck} aria-hidden="true">✓</span> Exportação de dados (LGPD)
              </li>
            </ul>
          </div>

          <aside className={styles.finalAside} aria-label="Recursos liberados ao criar conta">
            <div>
              <span className={styles.sectionLabel}>Incluído na conta gratuita</span>
              <ul className={styles.valueList}>
                <li>
                  <span className={styles.pillCheck} aria-hidden="true">✓</span>
                  <span>Rode código real em JS, TS, Python, Java e Portugol no sandbox Piston sem instalar nada.</span>
                </li>
                <li>
                  <span className={styles.pillCheck} aria-hidden="true">✓</span>
                  <span>Receba perguntas da tutora Lumi com base nas falhas reais do seu código.</span>
                </li>
                <li>
                  <span className={styles.pillCheck} aria-hidden="true">✓</span>
                  <span>Organize sua trilha com revisão espaçada e versionamento Git no Gitea.</span>
                </li>
                <li>
                  <span className={styles.pillCheck} aria-hidden="true">✓</span>
                  <span>Jogue a Torre de Desafios em turnos e emita certificados verificáveis por SHA-256.</span>
                </li>
              </ul>
            </div>
            <p className={styles.fineNote}>
              As tentativas desta prévia não são transferidas para a conta. Já tem cadastro?{' '}
              <Link href="/login">Entrar →</Link>
            </p>
          </aside>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>{isPrototypePreview ? 'Nexus Code · Protótipo para aprovação.' : '© 2026 Nexus Code · Aprenda programação na prática.'}</span>
        <span>
          {isPrototypePreview ? (
            <>
              <Link href="/">Voltar para a página atual</Link> ·{' '}
            </>
          ) : null}
          <Link href="/privacidade">Privacidade</Link> · <Link href="/termos">Termos</Link> ·{' '}
          <Link href="/contato">Contato</Link> · <Link href="/register">Criar conta</Link> ·{' '}
          <Link href="/login">Entrar</Link> · <a href="#topo">Voltar ao início ↑</a>
        </span>
      </footer>
    </>
  );
}
