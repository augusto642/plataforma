'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState, type CSSProperties } from 'react';
import styles from './diagnostico-nivel-prototype.module.css';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(useGSAP);
  gsap.ticker.lagSmoothing(0);
}

type LanguageId = 'python' | 'javascript' | 'typescript' | 'java_csharp' | 'pseudocode';
type Step = 'questions' | 'challenge' | 'result';
type AssessedLevel = 'beginner' | 'junior' | 'mid';

const LANGUAGES: Array<{
  id: LanguageId;
  label: string;
  filename: string;
  code: string;
  keyConcepts: string[];
}> = [
  {
    id: 'python',
    label: 'Python',
    filename: 'filtrar_ativos.py',
    code: `def filtrar_ativos(usuarios):
    nomes = []
    for u in usuarios:
        if u.get("ativo") and u.get("pontos", 0) >= 10:
            nomes.append(u["nome"])
    return nomes`,
    keyConcepts: ['percorre', 'lista', 'ativo', 'pontos', '10', 'retorna', 'get', 'padrão'],
  },
  {
    id: 'javascript',
    label: 'JavaScript',
    filename: 'calcularTotal.js',
    code: `function calcularTotal(itens) {
  return itens
    .filter((i) => i.disponivel)
    .reduce((s, i) => s + i.preco * i.qtd, 0);
}`,
    keyConcepts: ['filtra', 'disponivel', 'reduce', 'soma', 'preco', 'qtd', 'total', 'zero'],
  },
  {
    id: 'typescript',
    label: 'TypeScript',
    filename: 'pendentes.ts',
    code: `type Pedido = { id: string; pago: boolean; valor: number };

function pendentes(pedidos: Pedido[]): number {
  return pedidos.filter((p) => !p.pago).length;
}`,
    keyConcepts: ['tipo', 'filtra', 'não pago', 'pendentes', 'quantidade', 'length', 'numero'],
  },
  {
    id: 'java_csharp',
    label: 'Java / C#',
    filename: 'ContarAprovados.java',
    code: `int contarAprovados(int[] notas) {
  int total = 0;
  for (int nota : notas) {
    if (nota >= 7) total++;
  }
  return total;
}`,
    keyConcepts: ['array', 'percorre', 'maior', '7', 'incrementa', 'contador', 'retorna'],
  },
  {
    id: 'pseudocode',
    label: 'Outra / Lógica',
    filename: 'maior_valor.txt',
    code: `funcao maior_valor(lista):
  maior = lista[0]
  para cada n em lista:
    se n > maior entao maior = n
  retornar maior`,
    keyConcepts: ['primeiro', 'percorre', 'compara', 'atualiza', 'maior', 'retorna'],
  },
];

function evaluateExplanation(
  hasProgrammed: 'no' | 'yes',
  explanation: string,
  lang: (typeof LANGUAGES)[number],
): {
  level: AssessedLevel;
  label: string;
  accent: string;
  summary: string;
  signals: string[];
  nextHref: string;
  nextLabel: string;
} {
  if (hasProgrammed === 'no') {
    return {
      level: 'beginner',
      label: 'Estou começando',
      accent: '#04d361',
      summary:
        'Como você ainda não teve contato prévio com programação, a trilha inicial vai guiar sua lógica do zero até os primeiros exercícios práticos.',
      signals: [
        'Sem experiência prévia declarada.',
        'Recomendado começar pelos fundamentos em ritmo guiado.',
      ],
      nextHref: '/perfil-inicial',
      nextLabel: 'Voltar ao perfil inicial',
    };
  }

  const normalized = explanation.trim().toLowerCase();
  const matched = lang.keyConcepts.filter((kw) => normalized.includes(kw));
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  if (wordCount >= 18 && matched.length >= 4) {
    return {
      level: 'mid',
      label: 'Pleno',
      accent: '#f59e0b',
      summary:
        'Sua explicação identificou o fluxo completo, as condições de filtragem/acumulação e detalhes de comportamento do trecho.',
      signals: [
        `Explicação detalhada (${wordCount} palavras) cobrindo fluxo e saída.`,
        `Conceitos-chave reconhecidos em ${lang.label}.`,
      ],
      nextHref: '/trilha-indisponivel?nivel=mid&area=fullstack',
      nextLabel: 'Ver recursos disponíveis para Pleno',
    };
  }

  if (wordCount >= 8 && matched.length >= 2) {
    return {
      level: 'junior',
      label: 'Júnior',
      accent: '#22d3ee',
      summary:
        'Você entendeu o objetivo principal da função e reconheceu as estruturas básicas de repetição e condição.',
      signals: [
        `Compreensão funcional do código em ${lang.label}.`,
        'Boa base para praticar desafios diretos e casos de borda.',
      ],
      nextHref: '/trilha-indisponivel?nivel=junior&area=fullstack',
      nextLabel: 'Ver recursos disponíveis para Júnior',
    };
  }

  return {
    level: 'beginner',
    label: 'Estou começando',
    accent: '#04d361',
    summary:
      'Sua explicação ficou bem resumida ou ainda não cobriu o comportamento principal do trecho. Começar pela base vai consolidar leitura de código.',
    signals: [
      'Poucos detalhes sobre condição, laço ou retorno na explicação.',
      'Trilha inicial recomendada para ganhar segurança na leitura de código.',
    ],
    nextHref: '/perfil-inicial',
    nextLabel: 'Começar pela trilha inicial',
  };
}

export default function DiagnosticoNivelPrototypePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stepMounted = useRef(false);

  const [step, setStep] = useState<Step>('questions');
  const [hasProgrammed, setHasProgrammed] = useState<'no' | 'yes' | null>(null);
  const [language, setLanguage] = useState<LanguageId>('python');
  const [explanation, setExplanation] = useState('');

  const selectedLang = LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0];
  const assessment = evaluateExplanation(hasProgrammed ?? 'yes', explanation, selectedLang);

  const pageAccent = step === 'result' ? assessment.accent : '#04d361';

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

  const stepLabel =
    step === 'questions' ? 'Passo 1 de 3 · Experiência' : step === 'challenge' ? 'Passo 2 de 3 · Leitura de código' : 'Passo 3 de 3 · Nível definido';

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
        <div className={styles.topMeta}>
          <span className={styles.protoLabel}>Protótipo</span>
          <Link href="/perfil-inicial" className={styles.topLink}>
            ← Perfil inicial
          </Link>
        </div>
      </header>

      <main className={styles.shell}>
        <div className={styles.stepBar}>
          <span>{stepLabel}</span>
          <span>Diagnóstico rápido de nível</span>
        </div>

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
                <div className={styles.choiceGrid} role="radiogroup" aria-label="Você já programou antes?">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={hasProgrammed === 'no'}
                    className={`${styles.choiceBtn} ${hasProgrammed === 'no' ? styles.choiceBtnSelected : ''}`}
                    onClick={() => setHasProgrammed('no')}
                  >
                    <span>Não, nunca programei</span>
                    <span className={styles.choiceSub}>Quero começar pelos fundamentos do zero.</span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={hasProgrammed === 'yes'}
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
                  <div className={styles.langGrid} role="radiogroup" aria-label="Linguagem">
                    {LANGUAGES.map((lang) => {
                      const active = language === lang.id;
                      return (
                        <button
                          key={lang.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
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
                    disabled={!hasProgrammed}
                    onClick={() => {
                      if (hasProgrammed === 'no') {
                        setStep('result');
                      } else {
                        setStep('challenge');
                      }
                    }}
                  >
                    {hasProgrammed === 'no' ? 'Definir meu nível' : 'Abrir desafio'}
                  </button>
                </div>
                <Link href="/perfil-inicial" className={styles.secondaryBtn}>
                  Voltar
                </Link>
              </div>
            </div>
          )}

          {step === 'challenge' && (
            <div className={styles.cardBody} data-step-body>
              <header className={styles.headBlock}>
                <span className={styles.kicker}>Desafio em {selectedLang.label}</span>
                <h1 className={styles.title}>Explique o que este código faz</h1>
                <p className={styles.lead}>
                  Não precisa escrever código — explique com suas palavras o objetivo da função, o que ela verifica e o que retorna.
                </p>
              </header>

              <div className={styles.challengeSplit}>
                <div className={styles.codeWrap}>
                  <div className={styles.codeHead}>
                    <span>{selectedLang.filename}</span>
                    <span>{selectedLang.label}</span>
                  </div>
                  <pre className={styles.codePre}>
                    <code>{selectedLang.code}</code>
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
                    onChange={(e) => setExplanation(e.target.value)}
                    placeholder="Ex.: A função recebe uma lista, percorre cada item, verifica a condição e retorna..."
                  />
                  <p className={styles.helperHint}>
                    Em produção, a avaliação analisa sua resposta para definir entre Iniciante, Júnior ou Pleno.
                  </p>
                </div>
              </div>

              <div className={styles.actionsRow}>
                <div className={styles.actionsLeft}>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    disabled={explanation.trim().length < 10}
                    onClick={() => setStep('result')}
                  >
                    Avaliar minha explicação
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setStep('questions')}
                  >
                    Trocar linguagem
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'result' && (
            <div className={styles.cardBody} data-step-body>
              <header className={styles.headBlock}>
                <span className={styles.kicker}>Resultado do diagnóstico</span>
                <h1 className={styles.title}>Nível definido: {assessment.label}</h1>
                <p className={styles.lead}>{assessment.summary}</p>
              </header>

              <div className={styles.resultSummary}>
                <span className={styles.questionLabel}>O que identificamos na resposta</span>
                <ul className={styles.resultList}>
                  {assessment.signals.map((sig) => (
                    <li key={sig} className={styles.resultItem}>
                      {sig}
                    </li>
                  ))}
                </ul>
              </div>

              <div className={styles.actionsRow}>
                <div className={styles.actionsLeft}>
                  <Link href={assessment.nextHref} className={styles.primaryBtn}>
                    {assessment.nextLabel}
                  </Link>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => {
                      setExplanation('');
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
            Protótipo visual isolado · avaliação heurística local sem gravação em conta.
          </div>
        </section>
      </main>
    </div>
  );
}
