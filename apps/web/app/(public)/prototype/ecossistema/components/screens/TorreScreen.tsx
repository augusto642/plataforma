'use client';

import Image from 'next/image';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import styles from '../../ecosystem.module.css';
import { CodeSnippet } from '../CodeSnippet';
import { ProgressBar } from '../shared/ProgressBar';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

const TOWER_MOVES = [
  {
    id: 'guard',
    label: 'if (valor <= 0 || percentual < 0 || percentual > 100) return null;',
    correct: true,
    damage: 45,
    feedback: 'Ataque preciso! O servidor confirmou todos os casos de borda e aplicou 45 de dano ao Guardião.',
  },
  {
    id: 'wrong-or',
    label: 'if (valor < 0 && percentual > 100) return null;',
    correct: false,
    damage: 0,
    feedback: 'Falha na defesa: usar && exige que ambos sejam inválidos ao mesmo tempo e ignora valor === 0.',
  },
  {
    id: 'no-return',
    label: 'console.log("erro");',
    correct: false,
    damage: 0,
    feedback: 'Imprimir no console não interrompe a execução nem devolve null aos casos de teste.',
  },
];

export function TorreScreen({
  sharedState,
  onUpdateSharedState,
  onOpenTutor,
  onAnnounce,
}: ScreenComponentProps) {
  const [playerHp, setPlayerHp] = useState(100);
  const [guardianHp, setGuardianHp] = useState(100);
  const [selectedMoveId, setSelectedMoveId] = useState<string>(TOWER_MOVES[0].id);
  const [hitFlash, setHitFlash] = useState(false);
  const [towerActionLog, setTowerActionLog] = useState(
    'Casa 7 · Escolha a cláusula de guarda correta para validar aplicarTaxa e vencer o Guardião.'
  );
  const towerRadioRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hitTimerRef.current !== null) {
        window.clearTimeout(hitTimerRef.current);
      }
    };
  }, []);

  const handleTowerKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const forward = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const nextIdx = forward ? (idx + 1) % TOWER_MOVES.length : (idx - 1 + TOWER_MOVES.length) % TOWER_MOVES.length;
    setSelectedMoveId(TOWER_MOVES[nextIdx].id);
    towerRadioRefs.current[nextIdx]?.focus();
  };

  const executeTowerTurn = () => {
    const move = TOWER_MOVES.find((m) => m.id === selectedMoveId) ?? TOWER_MOVES[0];
    if (move.correct) {
      const nextGuardian = Math.max(0, guardianHp - move.damage);
      setGuardianHp(nextGuardian);
      setHitFlash(true);
      if (hitTimerRef.current !== null) {
        window.clearTimeout(hitTimerRef.current);
      }
      hitTimerRef.current = window.setTimeout(() => setHitFlash(false), 300);
      const isVictory = nextGuardian === 0;
      if (isVictory && !sharedState.towerCleared) {
        onUpdateSharedState({
          towerCleared: true,
          xpEarned: sharedState.xpEarned + 50,
        });
      }
      const msg = isVictory
        ? 'Vitória na Casa 7! Todas as validações passaram no servidor (+50 XP).'
        : move.feedback;
      setTowerActionLog(msg);
      onAnnounce(msg);
    } else {
      const nextPlayer = Math.max(0, playerHp - 20);
      setPlayerHp(nextPlayer);
      setTowerActionLog(`${move.feedback} (-20 HP no seu turno)`);
      onAnnounce(move.feedback);
    }
  };

  return (
    <div className={styles.grid2} style={{ alignItems: 'start' }}>
      <section className={`${styles.surfaceCard} ${styles.stack}`}>
        <div className={styles.rowBetween}>
          <span className={styles.badgeWarning}>
            <ProtoIcon name="flame" size={11} /> Batalha por turno · Casa 7
          </span>
          <span className={styles.badgeNeutral}>
            <ProtoIcon name="check" size={11} /> Validado no servidor
          </span>
        </div>

        <h2 className={styles.cardHeading}>Arena da Torre · Lógica com retorno</h2>

        <div className={styles.briefingPreviewFrame} style={{ aspectRatio: '600 / 210' }}>
          <Image
            src="/torre/torre-boss.svg"
            alt="Duelo na Casa 7 entre Alexandre e o Guardião de Borda"
            width={600}
            height={210}
            unoptimized
            priority
          />
        </div>

        <div className={styles.towerArena} aria-label="Arena tática da Torre de Desafios">
          <div className={styles.arenaEntity}>
            <span className={styles.kicker}>Você</span>
            <strong style={{ fontSize: 14 }}>Alexandre</strong>
            <span className={styles.mono} style={{ fontSize: 12, color: 'var(--green)' }}>
              {playerHp}/100 HP
            </span>
          </div>
          <span className={styles.arenaVs}>VS</span>
          <div className={`${styles.arenaEntity} ${hitFlash ? styles.arenaEntityHit : ''}`}>
            <span className={styles.kicker}>Casa 7</span>
            <strong style={{ fontSize: 14 }}>Guardião de Borda</strong>
            <span className={styles.mono} style={{ fontSize: 12, color: 'var(--amber)' }}>
              {guardianHp}/100 HP
            </span>
          </div>
        </div>

        <div className={`${styles.wellBox} ${styles.stackSm}`}>
          <ProgressBar label="HP do jogador" value={playerHp} tone="green" />
          <ProgressBar label="HP do Guardião" value={guardianHp} tone="amber" />
        </div>

        <p className={styles.bodyText} aria-live="polite">
          {towerActionLog}
        </p>
      </section>

      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <h3 style={{ margin: 0, fontSize: 16 }}>Jogada do turno: proteja aplicarTaxa(valor, percentual)</h3>
          <span className={styles.badgePurple}>+50 XP</span>
        </div>
        <p className={styles.metaText}>
          Selecione a implementação que bloqueia valores não positivos e percentuais fora da faixa 0..100.
        </p>

        <CodeSnippet
          code={`function aplicarTaxa(valor, percentual) {
  // Escolha a linha que bloqueia valor <= 0 ou taxa fora de 0..100
  return Number((valor * (1 + percentual / 100)).toFixed(2));
}`}
        />

        <div className={styles.stackSm} role="radiogroup" aria-label="Escolha o trecho de defesa">
          {TOWER_MOVES.map((move, idx) => {
            const isSelected = selectedMoveId === move.id;
            return (
              <button
                key={move.id}
                ref={(el) => {
                  towerRadioRefs.current[idx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                className={styles.navButton}
                style={{
                  background: isSelected ? 'var(--purple-soft)' : 'var(--surface-inset)',
                  borderColor: isSelected ? 'var(--purple)' : 'var(--border)',
                }}
                onClick={() => setSelectedMoveId(move.id)}
                onKeyDown={(e) => handleTowerKeyDown(e, idx)}
              >
                <ProtoIcon name={isSelected ? 'play' : 'code'} size={13} />
                <code className={styles.mono} style={{ fontSize: 12 }}>
                  {move.label}
                </code>
              </button>
            );
          })}
        </div>

        <div className={styles.rowWrap}>
          <button type="button" className={styles.btnPrimary} onClick={executeTowerTurn}>
            <ProtoIcon name="play" size={13} />
            <span>Validar jogada no turno</span>
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() =>
              onOpenTutor(
                'Torre · Casa 7',
                'Pense em quais combinações de valor e percentual tornam a operação inválida.',
                'Lembre-se da diferença entre OU lógico (||) e E lógico (&&) ao barrar entradas.',
                'Verifique também se o valor igual a zero (<= 0) está sendo interceptado com retorno explícito.'
              )
            }
          >
            <ProtoIcon name="sparkles" size={13} />
            <span>Pedir dica à Lumi</span>
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => {
              setPlayerHp(100);
              setGuardianHp(100);
              setTowerActionLog('Duelo reiniciado na Casa 7.');
            }}
          >
            Reiniciar duelo
          </button>
        </div>
      </section>
    </div>
  );
}
