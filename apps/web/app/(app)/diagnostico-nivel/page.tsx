'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useRef, useState, type CSSProperties } from 'react';
import {
  CAREER_GOALS,
  WEEKLY_TIME_COMMITMENTS,
  type CareerGoal,
  type ExperienceLevel,
  type WeeklyTimeCommitment,
} from '@plataforma/contracts';
import { useAuth } from '../../context/AuthContext';
import { sendLearningProfile } from '../perfil-inicial/learning-profile';
import {
  PRIOR_LANGUAGES,
  type LevelEvaluationResult,
  type PriorLanguageId,
  type RegistrationChallenge,
} from '../register/data/registrationOptions';
import { loadRegistrationChallenge, submitLevelExplanation } from './diagnosticClient';
import styles from './diagnostico-nivel.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

type Step = 'questions' | 'challenge' | 'result';

const LEVEL_ACCENTS: Record<ExperienceLevel, string> = {
  beginner: '#04d361',
  junior: '#22d3ee',
  mid: '#f59e0b',
  senior: '#f59e0b',
};

function resolveCareerGoal(param: string | null): CareerGoal {
  return param && CAREER_GOALS.includes(param as CareerGoal) ? (param as CareerGoal) : 'fullstack';
}

function resolveCadence(param: string | null): WeeklyTimeCommitment {
  return param && WEEKLY_TIME_COMMITMENTS.includes(param as WeeklyTimeCommitment)
    ? (param as WeeklyTimeCommitment)
    : '10h';
}

export default function DiagnosticoNivelPage() {
  return (
    <Suspense fallback={<DiagnosticoFallback />}>
      <DiagnosticoNivelContent />
    </Suspense>
  );
}

function DiagnosticoFallback() {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
      </header>
    </div>
  );
}

function DiagnosticoNivelContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, refreshSession } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);
  const stepMounted = useRef(false);
  const tokenRef = useRef<string | null>(null);
  const inFlight = useRef(false);

  const selectedArea = resolveCareerGoal(searchParams.get('area'));
  const selectedCadence = resolveCadence(searchParams.get('ritmo'));

  const [step, setStep] = useState<Step>('questions');
  const [hasProgrammed, setHasProgrammed] = useState<'no' | 'yes' | null>(null);
  const [language, setLanguage] = useState<PriorLanguageId>('python');
  const [challenge, setChallenge] = useState<RegistrationChallenge | null>(null);
  const [explanation, setExplanation] = useState('');
  const [evaluation, setEvaluation] = useState<LevelEvaluationResult | null>(null);
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const pageAccent =
    step === 'result' && evaluation ? LEVEL_ACCENTS[evaluation.experienceLevel] : '#04d361';

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-enter="top"]', {
          y: -8,
          opacity: 0,
          duration: 0.32,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
        gsap.from('[data-enter="card"]', {
          y: 12,
          opacity: 0,
          duration: 0.4,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      if (!stepMounted.current) {
        stepMounted.current = true;
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.fromTo(
        '[data-accent-bar]',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.36, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' },
      );
      gsap.fromTo(
        '[data-step-body]',
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' },
      );
    },
    { dependencies: [step], scope: rootRef },
  );

  async function handleStartChallenge() {
    if (!hasProgrammed || loadingChallenge) return;
    setError('');
    if (hasProgrammed === 'no') {
      setEvaluation({
        level: 'Iniciante',
        experienceLevel: 'beginner',
        identifiedConcepts: [
          'Sem experiência prévia declarada.',
          'Recomendado começar pelos fundamentos em ritmo guiado.',
        ],
        feedback:
          'Como você ainda não teve contato prévio com programação, a trilha inicial vai guiar sua lógica do zero até os primeiros exercícios práticos.',
        source: 'heuristic',
      });
      setStep('result');
      return;
    }

    setLoadingChallenge(true);
    try {
      const { challenge: loaded, token } = await loadRegistrationChallenge(
        true,
        language,
        tokenRef.current,
      );
      tokenRef.current = token;
      setChallenge(loaded);
      setStep('challenge');
    } finally {
      setLoadingChallenge(false);
    }
  }

  async function handleEvaluateExplanation() {
    if (!challenge || evaluating || explanation.trim().length < 8) return;
    setError('');
    setEvaluating(true);
    try {
      const result = await submitLevelExplanation({
        hasProgrammedBefore: true,
        language,
        challengeId: challenge.id,
        explanation,
        cachedToken: tokenRef.current,
      });
      setEvaluation(result);
      setStep('result');
    } finally {
      setEvaluating(false);
    }
  }

  async function handleApplyResult() {
    if (!evaluation || inFlight.current) return;
    if (!user) {
      if (evaluation.experienceLevel === 'beginner') {
        router.push('/perfil-inicial');
      } else {
        const levelParam = evaluation.experienceLevel === 'junior' ? 'junior' : 'mid';
        router.push(`/trilha-indisponivel?nivel=${levelParam}&area=${selectedArea}`);
      }
      return;
    }

    inFlight.current = true;
    setSaving(true);
    setError('');
    try {
      await sendLearningProfile({
        careerGoal: selectedArea,
        experienceLevel: evaluation.experienceLevel,
        weeklyTimeCommitment: selectedCadence,
      });
      await refreshSession();
      if (evaluation.experienceLevel === 'beginner') {
        router.replace('/dashboard');
      } else {
        const levelParam = evaluation.experienceLevel === 'junior' ? 'junior' : 'mid';
        router.replace(`/trilha-indisponivel?nivel=${levelParam}&area=${selectedArea}`);
      }
    } catch {
      setError('Não foi possível salvar seu nível agora. Tente novamente.');
      inFlight.current = false;
      setSaving(false);
    }
  }

  const stepLabel =
    step === 'questions'
      ? 'Passo 1 de 3 · Experiência'
      : step === 'challenge'
        ? 'Passo 2 de 3 · Leitura de código'
        : 'Passo 3 de 3 · Nível definido';

  return (
    <div
      ref={rootRef}
      className={styles.page}
      style={{ '--page-accent': pageAccent } as CSSProperties}
    >
      <header className={styles.topbar} data-enter="top">
        <Link href="/" aria-label="Nexus Code — início">
          <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={142} height={34} priority />
        </Link>
        <Link href="/perfil-inicial" className={styles.topLink}>
          ← Perfil inicial
        </Link>
      </header>

      <main className={styles.shell}>
        <div className={styles.stepBar}>
          <span aria-live="polite">{stepLabel}</span>
          <span>Diagnóstico rápido de nível · Sem alterar XP</span>
        </div>
        <nav className={styles.stepper} aria-label="Etapas do diagnóstico">
          {([
            ['questions', '1. Experiência'],
            ['challenge', '2. Leitura de código'],
            ['result', '3. Resultado'],
          ] as const).map(([id, label]) => (
            <span key={id} className={`${styles.stepPill} ${step === id ? styles.stepPillActive : ''}`} aria-current={step === id ? 'step' : undefined}>
              {label}
            </span>
          ))}
        </nav>

        <section className={styles.card} data-enter="card">
          <div className={styles.accentBar} data-accent-bar aria-hidden="true" />

          {step === 'questions' && (
            <div className={styles.cardBody} data-step-body>
              <header className={styles.headBlock}>
                <span className={styles.kicker}>Não sei meu nível</span>
                <h1 className={styles.title}>Vamos descobrir seu ponto de partida</h1>
                <p className={styles.lead}>
                  Responda rápido se você já teve contato com código. Se sim, abrimos um desafio curto para avaliar sua leitura.
                </p>
              </header>

              <div className={styles.questionBlock}>
                <span className={styles.questionLabel}>1. Você já programou antes?</span>
                <div className={styles.choiceGrid} role="group" aria-label="Você já programou antes?">
                  <button
                    type="button"
                    aria-pressed={hasProgrammed === 'no'}
                    className={`${styles.choiceBtn} ${hasProgrammed === 'no' ? styles.choiceBtnSelected : ''}`}
                    onClick={() => setHasProgrammed('no')}
                  >
                    <span>Não, nunca programei</span>
                    <span className={styles.choiceSub}>Quero começar pelos fundamentos do zero.</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={hasProgrammed === 'yes'}
                    className={`${styles.choiceBtn} ${hasProgrammed === 'yes' ? styles.choiceBtnSelected : ''}`}
                    onClick={() => setHasProgrammed('yes')}
                  >
                    <span>Sim, já programei</span>
                    <span className={styles.choiceSub}>Já li ou escrevi código antes.</span>
                  </button>
                </div>
              </div>

              {hasProgrammed === 'yes' && (
                <div className={styles.questionBlock}>
                  <span className={styles.questionLabel}>2. Em qual linguagem você se sente mais confortável?</span>
                  <div className={styles.langGrid} role="group" aria-label="Linguagem">
                    {PRIOR_LANGUAGES.map((lang) => {
                      const active = language === lang.id;
                      return (
                        <button
                          key={lang.id}
                          type="button"
                          aria-pressed={active}
                          className={`${styles.langBtn} ${active ? styles.langBtnSelected : ''}`}
                          onClick={() => setLanguage(lang.id)}
                        >
                          {lang.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={styles.actionsRow}>
                <div className={styles.actionsLeft}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={!hasProgrammed || loadingChallenge}
                    onClick={() => void handleStartChallenge()}
                  >
                    {loadingChallenge
                      ? 'Carregando desafio…'
                      : hasProgrammed === 'no'
                        ? 'Definir meu nível'
                        : 'Abrir desafio'}
                  </button>
                </div>
                <Link href="/perfil-inicial" className={styles.secondaryBtn}>
                  Voltar
                </Link>
              </div>
            </div>
          )}

          {step === 'challenge' && challenge && (
            <div className={styles.cardBody} data-step-body>
              <header className={styles.headBlock}>
                <span className={styles.kicker}>Desafio em {challenge.languageLabel}</span>
                <h1 className={styles.title}>{challenge.title}</h1>
                <p className={styles.lead}>{challenge.prompt}</p>
              </header>

              <div className={styles.challengeSplit}>
                <div className={styles.codeWrap}>
                  <div className={styles.codeHead}>
                    <span>{challenge.languageLabel}</span>
                    <span>{challenge.difficultyLabel}</span>
                  </div>
                  <pre className={styles.codePre}>
                    <code>{challenge.code}</code>
                  </pre>
                </div>

                <div className={styles.answerWrap}>
                  <label htmlFor="diag-explanation" className={styles.questionLabel}>
                    Sua explicação
                  </label>
                  <textarea
                    id="diag-explanation"
                    className={styles.textarea}
                    value={explanation}
                    disabled={evaluating}
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Ex.: A função recebe uma lista, verifica cada item e retorna..."
                  />
                  <p className={styles.helperHint}>{challenge.hint}</p>
                </div>
              </div>

              <div className={styles.actionsRow}>
                <div className={styles.actionsLeft}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={evaluating || explanation.trim().length < 8}
                    onClick={() => void handleEvaluateExplanation()}
                  >
                    {evaluating ? 'Avaliando explicação…' : 'Avaliar minha explicação'}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={evaluating}
                    onClick={() => setStep('questions')}
                  >
                    Trocar linguagem
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'result' && evaluation && (
            <div className={styles.cardBody} data-step-body>
              <header className={styles.headBlock}>
                <span className={styles.kicker}>
                  Resultado do diagnóstico · {evaluation.source === 'llm' ? 'Avaliação por IA' : 'Avaliação rápida'}
                </span>
                <h1 className={styles.title}>Nível definido: {evaluation.level}</h1>
                <p className={styles.lead}>{evaluation.feedback}</p>
              </header>

              {evaluation.identifiedConcepts.length > 0 && (
                <div className={styles.resultSummary}>
                  <span className={styles.questionLabel}>O que identificamos na resposta</span>
                  <ul className={styles.resultList}>
                    {evaluation.identifiedConcepts.map((sig) => (
                      <li key={sig} className={styles.resultItem}>
                        {sig}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {error && (
                <p className={styles.helperHint} role="alert" style={{ color: '#fda4af' }}>
                  {error}
                </p>
              )}

              <div className={styles.actionsRow}>
                <div className={styles.actionsLeft}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={saving}
                    onClick={() => void handleApplyResult()}
                  >
                    {saving
                      ? 'Salvando…'
                      : evaluation.experienceLevel === 'beginner'
                        ? 'Ir para minha trilha'
                        : `Ver recursos para ${evaluation.level}`}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    disabled={saving}
                    onClick={() => {
                      setExplanation('');
                      setEvaluation(null);
                      setStep('questions');
                    }}
                  >
                    Refazer diagnóstico
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className={styles.cardFooter}>
            Você pode ajustar seu nível manualmente a qualquer momento em{' '}
            <Link href="/perfil-inicial" style={{ color: 'inherit', textDecoration: 'underline' }}>
              /perfil-inicial
            </Link>
            .
          </div>
        </section>
      </main>
    </div>
  );
}
