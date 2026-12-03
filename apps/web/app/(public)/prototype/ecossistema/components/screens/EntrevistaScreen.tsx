'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import styles from '../../ecosystem.module.css';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

interface InterviewPrompt {
  id: string;
  topic: string;
  level: string;
  question: string;
  tip: string;
  sampleAnswer: string;
  placeholder: string;
}

const INTERVIEW_PROMPTS: InterviewPrompt[] = [
  {
    id: 'set-duplicados',
    topic: 'Estruturas de dados',
    level: 'Iniciante',
    question: 'Como você evitaria buscas repetidas ao verificar itens duplicados em uma lista grande de pedidos?',
    tip: 'Comece citando a estrutura de busca rápida (Set/Hash), depois compare o custo O(N) com laços aninhados O(N²).',
    sampleAnswer:
      'Eu armazenaria os IDs de pedidos já vistos em um Set para consultar duplicatas em O(1) médio, reduzindo o custo total para O(N) de tempo e O(N) de memória.',
    placeholder:
      'Ex.: Eu armazenaria os IDs já vistos em um Set para consultar em O(1) médio, assumindo custo O(N) de memória...',
  },
  {
    id: 'cursor-pagination',
    topic: 'APIs REST',
    level: 'Intermediário',
    question: 'Por que paginação por cursor é preferível ao OFFSET tradicional em feeds ou listas de pedidos em tempo real?',
    tip: 'Explique o bug de deslocamento/duplicação quando novos registros entram durante a paginação e o ganho de usar índice.',
    sampleAnswer:
      'Com OFFSET, novas inserções deslocam os índices e causam registros duplicados entre páginas. Com cursor indexado, mantemos busca O(log N) estável e sem saltos.',
    placeholder:
      'Ex.: Com cursor baseado em coluna indexada evitamos deslocamento de registros e leituras O(N) em páginas profundas...',
  },
  {
    id: 'sql-n1',
    topic: 'PostgreSQL',
    level: 'Intermediário',
    question: 'Como identificar e eliminar um problema de queries N+1 em um painel que lista clientes e assinaturas?',
    tip: 'Mencione o impacto de múltiplos round-trips no banco e como LEFT JOIN + GROUP BY/índices resolvem em uma query.',
    sampleAnswer:
      'Substituiria o loop de queries por um único LEFT JOIN com GROUP BY e índice composto, reduzindo dezenas de round-trips para uma única execução.',
    placeholder:
      'Ex.: Substituiria as consultas dentro do laço por um LEFT JOIN único com índice na chave estrangeira...',
  },
];

export function EntrevistaScreen({ onAnnounce }: ScreenComponentProps) {
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [aiTranscriptVisible, setAiTranscriptVisible] = useState(false);
  const [revealedWordCount, setRevealedWordCount] = useState(0);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [interviewFeedback, setInterviewFeedback] = useState<{
    message: string;
    clarity: number;
    complexity: number;
    tradeoff: number;
  } | null>(null);

  const activePrompt = INTERVIEW_PROMPTS[0];
  const questionWords = activePrompt.question.split(' ');

  useEffect(() => {
    if (!recordingVoice) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => {
      setRecordingSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [recordingVoice]);

  useEffect(() => {
    if (!aiSpeaking) {
      if (aiTranscriptVisible) {
        setRevealedWordCount(questionWords.length);
      }
      return;
    }
    setRevealedWordCount(1);
    const id = window.setInterval(() => {
      setRevealedWordCount((count) => {
        if (count >= questionWords.length) {
          window.clearInterval(id);
          return count;
        }
        return count + 1;
      });
    }, 150);
    return () => window.clearInterval(id);
  }, [aiSpeaking, aiTranscriptVisible, questionWords.length]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAiSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAiSpeaking(false);
  };

  const toggleAiQuestionSpeech = () => {
    if (aiSpeaking) {
      stopAiSpeech();
      onAnnounce('Leitura da pergunta interrompida.');
      return;
    }

    setRecordingVoice(false);
    setAiSpeaking(true);
    setAiTranscriptVisible(true);
    onAnnounce('Entrevistador falando a pergunta.');

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(activePrompt.question);
      utterance.lang = 'pt-BR';
      utterance.onend = () => setAiSpeaking(false);
      utterance.onerror = () => setAiSpeaking(false);
      window.speechSynthesis.speak(utterance);

      // Fallback caso o ambiente não dispare eventos de síntese (ex.: headless/mudo)
      globalThis.setTimeout(() => {
        if (!window.speechSynthesis.speaking) {
          setAiSpeaking(false);
        }
      }, 3600);
      return;
    }

    globalThis.setTimeout(() => {
      setAiSpeaking(false);
    }, 3600);
  };

  const toggleVoiceCapture = () => {
    if (!recordingVoice) {
      stopAiSpeech();
      setRecordingVoice(true);
      onAnnounce('Captura de voz simulada iniciada.');
      return;
    }
    setRecordingVoice(false);
    setAnswerText(activePrompt.sampleAnswer);
    setShowTextEditor(true);
    onAnnounce('Transcrição de voz preenchida para revisão.');
  };

  const evaluateInterview = () => {
    const text = answerText.trim().toLowerCase();
    if (text.length < 15) {
      setInterviewFeedback({
        message:
          'Escreva ou fale uma explicação mais completa citando a estrutura de dados ou estratégia escolhida e seu custo.',
        clarity: 35,
        complexity: 20,
        tradeoff: 20,
      });
      onAnnounce('Resposta muito curta para avaliar na rubrica.');
      return;
    }
    const usesCoreConcept =
      text.includes('set') ||
      text.includes('hash') ||
      text.includes('map') ||
      text.includes('cursor') ||
      text.includes('join') ||
      text.includes('índice') ||
      text.includes('indice');
    const mentionsComplexity =
      text.includes('o(1)') ||
      text.includes('o(n)') ||
      text.includes('o(log') ||
      text.includes('memória') ||
      text.includes('memoria') ||
      text.includes('round-trip') ||
      text.includes('custo');

    if (usesCoreConcept && mentionsComplexity) {
      setInterviewFeedback({
        message:
          'Excelente resposta: você justificou a escolha técnica com clareza e explicitou o impacto em complexidade e trade-offs.',
        clarity: 95,
        complexity: 92,
        tradeoff: 88,
      });
    } else if (usesCoreConcept) {
      setInterviewFeedback({
        message:
          'Boa escolha técnica. Para fechar com nota máxima na entrevista, explicite o custo de tempo/memória (Big-O ou I/O) e os trade-offs.',
        clarity: 82,
        complexity: 60,
        tradeoff: 55,
      });
    } else {
      setInterviewFeedback({
        message:
          'Você apresentou sua linha de raciocínio. Experimente comparar a abordagem simples com uma estrutura indexada ou de acesso direto.',
        clarity: 68,
        complexity: 42,
        tradeoff: 45,
      });
    }
    onAnnounce('Resposta avaliada pela rubrica técnica.');
  };

  const formattedTime = `00:${String(recordingSeconds).padStart(2, '0')}`;

  const hasAnswer = answerText.trim().length > 0;
  const liveTranscriptText = questionWords.slice(0, revealedWordCount).join(' ');

  const recruiterStatusLabel = recordingVoice
    ? `Ouvindo você · ${formattedTime}`
    : aiSpeaking
      ? 'Falando pergunta...'
      : 'Rafael · Tech Lead';

  return (
    <div className={styles.interviewMinimalStage}>
      <section
        key={activePrompt.id}
        className={`${styles.interviewStageCard} ${
          aiSpeaking
            ? styles.interviewStageCardSpeaking
            : recordingVoice
              ? styles.interviewStageCardRecording
              : ''
        } ${styles.fadeInPanel}`}
      >
        <div
          className={`${styles.interviewPortraitFrame} ${
            aiSpeaking
              ? styles.interviewPortraitFrameSpeaking
              : recordingVoice
                ? styles.interviewPortraitFrameRecording
                : ''
          }`}
        >
          <Image
            src="/entrevista/recrutador.jpg"
            alt="Recrutador técnico conduzindo a entrevista simulada"
            width={800}
            height={600}
            unoptimized
            priority
          />
          <div className={styles.interviewPortraitOverlay}>
            <span className={styles.interviewLiveBadge}>
              <span className={styles.recruiterLiveDot} aria-hidden="true" />
              <span>{recruiterStatusLabel}</span>
            </span>

            <span
              className={`${styles.voiceWave} ${
                aiSpeaking
                  ? styles.interviewWavePurple
                  : recordingVoice
                    ? ''
                    : styles.interviewWaveIdle
              }`}
              aria-hidden="true"
            >
              <span className={styles.voiceWaveBar} />
              <span className={styles.voiceWaveBar} />
              <span className={styles.voiceWaveBar} />
              <span className={styles.voiceWaveBar} />
              <span className={styles.voiceWaveBar} />
            </span>
          </div>
        </div>

        <div className={styles.interviewCaptionsArea} role="status" aria-live="polite">
          {aiTranscriptVisible ? (
            <>
              <span className={styles.kicker}>Transcrição ao vivo</span>
              <p className={styles.interviewCaptionsText}>“{liveTranscriptText}”</p>
            </>
          ) : (
            <p className={styles.interviewCaptionsIdle}>
              Toque em <strong>Ouvir pergunta</strong> para iniciar a fala do entrevistador.
            </p>
          )}
        </div>

        <div className={styles.interviewCommandDock}>
          <button
            type="button"
            aria-pressed={aiSpeaking}
            className={`${styles.interviewListenBtn} ${aiSpeaking ? styles.interviewListenBtnActive : ''}`}
            onClick={toggleAiQuestionSpeech}
          >
            <ProtoIcon name="volume" size={16} />
            <span>{aiSpeaking ? 'Parar áudio' : 'Ouvir pergunta'}</span>
          </button>

          <button
            type="button"
            aria-pressed={recordingVoice}
            className={`${styles.speakBtnHero} ${recordingVoice ? styles.speakBtnRecording : ''}`}
            onClick={toggleVoiceCapture}
          >
            <ProtoIcon name="mic" size={18} />
            <span>{recordingVoice ? `Parar (${formattedTime})` : 'Falar resposta'}</span>
          </button>
        </div>

        <div className={styles.interviewSecondaryRow}>
          <button
            type="button"
            className={styles.interviewSubtleLink}
            onClick={() => setShowTextEditor((v) => !v)}
          >
            {showTextEditor ? 'Ocultar campo de texto' : 'Ou digitar resposta'}
          </button>
        </div>

        {(showTextEditor || hasAnswer) && (
          <div className={`${styles.interviewAnswerPanel} ${styles.stackSm} ${styles.fadeInPanel}`}>
            <label htmlFor="interview-answer" className="sr-only">
              Sua resposta técnica
            </label>
            <textarea
              id="interview-answer"
              rows={3}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder={activePrompt.placeholder}
              className={styles.textArea}
            />
            <div className={styles.rowBetween}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => {
                  setAnswerText('');
                  setInterviewFeedback(null);
                }}
              >
                Limpar
              </button>
              <button type="button" className={styles.btnPrimary} onClick={evaluateInterview}>
                <ProtoIcon name="play" size={13} />
                <span>Enviar resposta</span>
              </button>
            </div>
          </div>
        )}

        {interviewFeedback && (
          <div className={`${styles.interviewAnswerPanel} ${styles.wellBox} ${styles.stackSm} ${styles.fadeInPanel}`} role="status">
            <span className={styles.badgeSuccess}>
              <ProtoIcon name="check" size={11} /> Avaliação · Proveniência: Heurística
            </span>
            <p className={styles.bodyText}>{interviewFeedback.message}</p>
            <div className={styles.grid3}>
              <div className={styles.stackSm} style={{ gap: 6 }}>
                <div className={styles.rowBetween}>
                  <span className={styles.metaText}>Clareza</span>
                  <strong style={{ fontSize: 12, color: 'var(--green)' }}>{interviewFeedback.clarity}%</strong>
                </div>
                <ProgressBar label="Clareza técnica" value={interviewFeedback.clarity} tone="green" />
              </div>
              <div className={styles.stackSm} style={{ gap: 6 }}>
                <div className={styles.rowBetween}>
                  <span className={styles.metaText}>Big-O</span>
                  <strong style={{ fontSize: 12, color: 'var(--purple-light)' }}>{interviewFeedback.complexity}%</strong>
                </div>
                <ProgressBar label="Complexidade Big-O" value={interviewFeedback.complexity} />
              </div>
              <div className={styles.stackSm} style={{ gap: 6 }}>
                <div className={styles.rowBetween}>
                  <span className={styles.metaText}>Trade-offs</span>
                  <strong style={{ fontSize: 12, color: 'var(--amber)' }}>{interviewFeedback.tradeoff}%</strong>
                </div>
                <ProgressBar label="Trade-offs" value={interviewFeedback.tradeoff} tone="amber" />
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
