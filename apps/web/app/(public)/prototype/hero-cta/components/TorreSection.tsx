'use client';

/* eslint-disable @next/next/no-img-element */
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { TrackedLink } from '../../../../components/landing/TrackedLink';
import styles from '../hero-cta.module.css';
import {
  DIE_FACE_ANGLES,
  DIE_FACE_PIP_SLOTS,
  TOWER_SQUARES,
  TOWER_TOTAL_ARC,
  TOWER_TRACK_D,
  TOWER_TURNS,
  type TowerTileType,
} from '../prototype-data';

export interface TorreSectionProps {
  animationsEnabled: boolean;
  isPageVisible: boolean;
}

export function renderTileGlyph(square: number, type: TowerTileType) {
  if (type === 'final') {
    return (
      <g transform="scale(1.1)">
        <circle cx="0" cy="0" r="12.5" fill="rgba(4, 211, 97, 0.16)" stroke="none" />
        <path
          d="M-6.5 -9.5 L-4.5 -13.5 L-1.8 -10.5 L0 -14.8 L1.8 -10.5 L4.5 -13.5 L6.5 -9.5 Z"
          fill="url(#bossCrownGrad)"
          stroke="#a7f3d0"
          strokeWidth="1.05"
        />
        <circle cx="0" cy="-15.4" r="1.2" fill="#ecfdf5" stroke="none" />
        <path
          d="M-11 -4.5 L-7.5 -6.2 L-7.5 0.5 L-10.5 -1 Z M11 -4.5 L7.5 -6.2 L7.5 0.5 L10.5 -1 Z"
          fill="rgba(4, 211, 97, 0.3)"
          strokeWidth="1.05"
        />
        <path
          d="M0 -8.2 L8.2 -4.8 V1.8 C8.2 7.2 0 11 0 11 C0 11 -8.2 7.2 -8.2 1.8 V-4.8 Z"
          fill="url(#bossShieldGrad)"
          stroke="#4ade80"
          strokeWidth="1.35"
        />
        <polygon points="0,-4.2 3.8,0.8 0,5.8 -3.8,0.8" fill="#a7f3d0" stroke="none" />
        <polygon points="0,-2.4 1.9,0.8 0,3.8 -1.9,0.8" fill="#ffffff" stroke="none" />
      </g>
    );
  }
  if (square === 1) {
    return (
      <g transform="scale(1.1)">
        <circle cx="0" cy="0" r="11" fill="rgba(4, 211, 97, 0.15)" stroke="none" />
        <path d="M-8.5 7.5 H8.5 M-7 5.2 H7" stroke="#4ade80" strokeWidth="1.1" />
        <path
          d="M-6.5 5.2 V-4.5 A6.5 6.5 0 0 1 6.5 -4.5 V5.2 Z"
          fill="url(#startGateGrad)"
          stroke="#4ade80"
          strokeWidth="1.3"
        />
        <polygon points="0,-11.5 2,-9.5 0,-7.5 -2,-9.5" fill="#a7f3d0" stroke="none" />
        <path d="M-3 -2 L0.5 1 L-3 4 M1.2 -2 L4.7 1 L1.2 4" stroke="#ecfdf5" strokeWidth="1.45" />
      </g>
    );
  }
  if (type === 'item') {
    if (square === 10) {
      return (
        <g transform="scale(1.12)">
          <circle cx="0" cy="0" r="11" fill="rgba(153, 109, 255, 0.18)" stroke="none" />
          <path
            d="M0 -8.5 L7.5 -5.2 V1.2 C7.5 6 0 9.4 0 9.4 C0 9.4 -7.5 6 -7.5 1.2 V-5.2 Z"
            fill="url(#itemVioletGrad)"
            stroke="#c4b5fd"
            strokeWidth="1.3"
          />
          <path d="M0 -7.5 V8.2" stroke="rgba(255, 255, 255, 0.28)" strokeWidth="1" />
          <polygon points="0,-3.8 3.2,0 0,3.8 -3.2,0" fill="#f5f3ff" stroke="none" />
          <circle cx="-5.5" cy="-4.2" r="0.9" fill="#ddd6fe" stroke="none" />
          <circle cx="5.5" cy="-4.2" r="0.9" fill="#ddd6fe" stroke="none" />
        </g>
      );
    }
    if (square === 20) {
      return (
        <g transform="scale(1.12)">
          <circle cx="0" cy="0" r="11" fill="rgba(153, 109, 255, 0.18)" stroke="none" />
          <path d="M-6.2 -7.8 H6.2 M-6.2 7.8 H6.2" stroke="#ddd6fe" strokeWidth="1.5" />
          <path d="M-5.2 -7.2 V7.2 M5.2 -7.2 V7.2" stroke="rgba(196, 181, 253, 0.55)" strokeWidth="1" />
          <path
            d="M-4.2 -7.5 L4.2 7.5 H-4.2 L4.2 -7.5 Z"
            fill="url(#itemVioletGrad)"
            stroke="#c4b5fd"
            strokeWidth="1.25"
          />
          <path d="M-2.2 -5.8 H2.2 L0 -2.6 Z" fill="#ddd6fe" stroke="none" />
          <path d="M-3 7.2 L0 3.2 L3 7.2 Z" fill="#f5f3ff" stroke="none" />
          <line x1="0" y1="-1" x2="0" y2="3.2" stroke="#f5f3ff" strokeWidth="1" strokeDasharray="1.2 1.2" />
        </g>
      );
    }
    return (
      <g transform="scale(1.12)">
        <circle cx="0" cy="0" r="11" fill="rgba(153, 109, 255, 0.18)" stroke="none" />
        <path
          d="M-6.5 -6.5 H4.5 A2.2 2.2 0 0 1 6.7 -4.3 V6.5 H-4.3 A2.2 2.2 0 0 1 -6.5 4.3 Z"
          fill="url(#itemVioletGrad)"
          stroke="#c4b5fd"
          strokeWidth="1.25"
        />
        <ellipse cx="4.6" cy="-5.4" rx="2.2" ry="1.3" fill="#ddd6fe" stroke="none" />
        <ellipse cx="-4.4" cy="5.4" rx="2.2" ry="1.3" fill="#a78bfa" stroke="none" />
        <path d="M-3.5 -2.2 H2.8 M-3.5 0.6 H1.4" stroke="#f5f3ff" strokeWidth="1.2" />
        <circle cx="2.5" cy="3.2" r="2.1" fill="#8257e5" stroke="#f5f3ff" strokeWidth="1" />
        <polygon points="-7.2,-7.2 -6,-8.6 -4.8,-7.2 -6,-5.8" fill="#ddd6fe" stroke="none" />
      </g>
    );
  }
  if (type === 'quiz') {
    return (
      <g transform="scale(1.12)">
        <circle cx="0" cy="0" r="10.8" fill="rgba(0, 229, 255, 0.14)" stroke="none" />
        <circle cx="0" cy="0" r="9.6" stroke="rgba(0, 229, 255, 0.38)" strokeWidth="0.9" strokeDasharray="2.5 2.5" />
        <polygon points="0,-8.5 8.2,0 0,8.5 -8.2,0" fill="url(#quizCrystalGrad)" stroke="#67e8f9" strokeWidth="1.3" />
        <polygon points="0,-8.5 8.2,0 0,0" fill="rgba(255, 255, 255, 0.22)" stroke="none" />
        <polygon points="0,8.5 -8.2,0 0,0" fill="rgba(8, 145, 178, 0.45)" stroke="none" />
        <line x1="-8.2" y1="0" x2="8.2" y2="0" stroke="rgba(165, 243, 252, 0.55)" strokeWidth="0.8" />
        <line x1="0" y1="-8.5" x2="0" y2="8.5" stroke="rgba(165, 243, 252, 0.55)" strokeWidth="0.8" />
        <polygon points="0,-2.6 2.6,0 0,2.6 -2.6,0" fill="#ecfeff" stroke="none" />
      </g>
    );
  }
  if (type === 'minigame') {
    return (
      <g transform="scale(1.12)">
        <circle cx="0" cy="0" r="10.8" fill="rgba(251, 191, 36, 0.16)" stroke="none" />
        <path d="M-2 -9.5 H2 M0 -9.5 V-7.6 M5.5 -7.5 L7 -6" stroke="#fde68a" strokeWidth="1.35" />
        <circle cx="0" cy="0.5" r="7.8" fill="rgba(251, 191, 36, 0.14)" stroke="#fbbf24" strokeWidth="1.25" />
        <circle cx="0" cy="0.5" r="5.6" stroke="rgba(253, 230, 138, 0.38)" strokeWidth="0.8" strokeDasharray="1.6 2.2" />
        <path
          d="M1.4 -5.4 L-3.6 0.8 H0.7 L-1 6.2 L4 -0.4 H-0.2 Z"
          fill="url(#minigameBoltGrad)"
          stroke="#fef9c3"
          strokeWidth="0.9"
        />
      </g>
    );
  }
  const mod = square % 4;
  if (mod === 0) {
    return (
      <g transform="scale(1.08)">
        <rect x="-9" y="-7.2" width="18" height="14.4" rx="2.8" fill="rgba(15, 23, 42, 0.9)" strokeWidth="1.25" />
        <path d="M-9 -3.4 H9" strokeOpacity="0.6" strokeWidth="1" />
        <circle cx="-6" cy="-5.3" r="0.85" fill="#f87171" stroke="none" />
        <circle cx="-3.6" cy="-5.3" r="0.85" fill="#fbbf24" stroke="none" />
        <circle cx="-1.2" cy="-5.3" r="0.85" fill="#4ade80" stroke="none" />
        <path d="M-5 0.4 L-2 2.6 L-5 4.8" stroke="#4ade80" strokeWidth="1.45" />
        <rect x="-0.5" y="3.5" width="4.8" height="1.5" rx="0.5" fill="currentColor" stroke="none" />
      </g>
    );
  }
  if (mod === 1) {
    return (
      <g transform="scale(1.08)">
        <rect x="-9" y="-7.2" width="18" height="14.4" rx="2.8" fill="rgba(15, 23, 42, 0.9)" strokeWidth="1.25" />
        <path
          d="M-3.5 -3.6 C-5.4 -3.6 -5.4 -1 -6.5 0 C-5.4 1 -5.4 3.6 -3.5 3.6 M3.5 -3.6 C5.4 -3.6 5.4 -1 6.5 0 C5.4 1 5.4 3.6 3.5 3.6"
          stroke="#a78bfa"
          strokeWidth="1.4"
        />
        <line x1="-2.2" y1="-1.5" x2="2.2" y2="-1.5" stroke="#cbd5e1" strokeWidth="1.3" />
        <line x1="-1.6" y1="1.6" x2="2" y2="1.6" stroke="#4ade80" strokeWidth="1.3" />
      </g>
    );
  }
  if (mod === 2) {
    return (
      <g transform="scale(1.08)">
        <rect x="-9" y="-7.2" width="18" height="14.4" rx="2.8" fill="rgba(15, 23, 42, 0.85)" strokeOpacity="0.45" strokeWidth="1" />
        <path d="M-4.6 -2.5 L0 2.6 M4.6 -2.5 L0 2.6 M0 -2.5 V2.6" stroke="#94a3b8" strokeWidth="1.2" />
        <circle cx="-4.8" cy="-3.2" r="2.1" fill="#1e293b" stroke="#a78bfa" strokeWidth="1.2" />
        <circle cx="4.8" cy="-3.2" r="2.1" fill="#1e293b" stroke="#00e5ff" strokeWidth="1.2" />
        <polygon points="0,0.4 2.8,3.2 0,6 -2.8,3.2" fill="#04d361" stroke="#ecfdf5" strokeWidth="0.9" />
      </g>
    );
  }
  return (
    <g transform="scale(1.08)">
      <rect x="-9" y="-7.2" width="18" height="14.4" rx="2.8" fill="rgba(15, 23, 42, 0.9)" strokeWidth="1.25" />
      <path d="M-3.4 -3 L-6.2 0 L-3.4 3 M3.4 -3 L6.2 0 L3.4 3" stroke="#67e8f9" strokeWidth="1.4" />
      <path d="M1.2 -3.6 L-1.2 3.6" stroke="#4ade80" strokeWidth="1.4" />
    </g>
  );
}

export function TorreSection({ animationsEnabled, isPageVisible }: TorreSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const towerTrackRef = useRef<SVGPathElement>(null);
  const towerTrackGlowRef = useRef<SVGPathElement>(null);
  const towerTokenRef = useRef<SVGGElement>(null);
  const towerTokenCoreRef = useRef<SVGGElement>(null);
  const towerTokenHaloRef = useRef<SVGCircleElement>(null);
  const diceCubeRef = useRef<HTMLDivElement>(null);
  const diceShadowRef = useRef<HTMLSpanElement>(null);
  const diceShockRef = useRef<HTMLSpanElement>(null);
  const diceResultRef = useRef<HTMLSpanElement>(null);
  const towerTimerBarRef = useRef<HTMLDivElement>(null);
  const towerInfoRef = useRef<HTMLDivElement>(null);
  const diceSpinCountRef = useRef(0);

  const [sectionVisible, setSectionVisible] = useState(false);
  const [towerTurnIdx, setTowerTurnIdx] = useState(0);
  const [boardSquare, setBoardSquare] = useState(TOWER_TURNS[0].toSquare);
  const [activeRoll, setActiveRoll] = useState<number>(TOWER_TURNS[0].roll);
  const [towerIsStepping, setTowerIsStepping] = useState(false);

  const activeTowerTurn = TOWER_TURNS[towerTurnIdx];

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

  useGSAP(
    () => {
      if (!animationsEnabled || !sectionVisible || !isPageVisible || !towerTokenHaloRef.current) return;
      const haloTween = gsap.fromTo(
        towerTokenHaloRef.current,
        { scale: 0.92, opacity: 0.65, transformOrigin: 'center center' },
        { scale: 1.24, opacity: 0.2, duration: 2.1, repeat: -1, yoyo: true, ease: 'sine.inOut' },
      );
      return () => {
        haloTween.kill();
      };
    },
    { dependencies: [animationsEnabled, sectionVisible, isPageVisible], scope: sectionRef },
  );

  useGSAP(
    () => {
      const turn = TOWER_TURNS[towerTurnIdx];
      const pathEl = towerTrackRef.current;
      const glowEl = towerTrackGlowRef.current;
      const tokenEl = towerTokenRef.current;
      const cubeEl = diceCubeRef.current;
      const targetAngle = DIE_FACE_ANGLES[turn.roll] ?? DIE_FACE_ANGLES[1];

      const setSvgTokenAtSquare = (sq: number) => {
        const node = TOWER_SQUARES[sq - 1] ?? TOWER_SQUARES[0];
        if (tokenEl) {
          tokenEl.setAttribute('transform', `translate(${node.x}, ${node.y})`);
        }
        if (glowEl) {
          const total = glowEl.getTotalLength() || TOWER_TOTAL_ARC;
          const ratio = node.arc / TOWER_TOTAL_ARC;
          glowEl.style.strokeDasharray = String(total);
          glowEl.style.strokeDashoffset = String(Math.max(0, total * (1 - ratio)));
        }
      };

      if (!animationsEnabled || !sectionVisible || !isPageVisible || !pathEl || !tokenEl) {
        setBoardSquare(turn.toSquare);
        setActiveRoll(turn.roll);
        setTowerIsStepping(false);
        setSvgTokenAtSquare(turn.toSquare);
        if (cubeEl) {
          gsap.set(cubeEl, { rotationX: targetAngle.rx, rotationY: targetAngle.ry, y: 0, scale: 1 });
        }
        if (towerTimerBarRef.current) gsap.set(towerTimerBarRef.current, { scaleX: 1 });
        return;
      }

      const startNode = TOWER_SQUARES[turn.fromSquare - 1] ?? TOWER_SQUARES[0];
      const destNode = TOWER_SQUARES[turn.toSquare - 1] ?? TOWER_SQUARES[0];
      const totalSvgLen = glowEl?.getTotalLength() || pathEl.getTotalLength() || TOWER_TOTAL_ARC;
      const isWrapping = turn.toSquare < turn.fromSquare;
      const startDist = isWrapping ? 0 : (startNode.arc / TOWER_TOTAL_ARC) * totalSvgLen;
      const endDist = (destNode.arc / TOWER_TOTAL_ARC) * totalSvgLen;
      const hopCount = Math.max(1, turn.toSquare - (isWrapping ? 1 : turn.fromSquare));
      const glideDuration = Math.min(1.65, Math.max(1.0, hopCount * 0.24));

      diceSpinCountRef.current += 1;
      const spinDeg = diceSpinCountRef.current * 360;
      const tl = gsap.timeline();

      setTowerIsStepping(true);
      setBoardSquare(isWrapping ? 1 : turn.fromSquare);
      setSvgTokenAtSquare(isWrapping ? 1 : turn.fromSquare);
      if (towerTimerBarRef.current) gsap.set(towerTimerBarRef.current, { scaleX: 1 });

      if (cubeEl) {
        tl.to(cubeEl, {
          rotationX: spinDeg + targetAngle.rx,
          rotationY: spinDeg + targetAngle.ry,
          duration: 0.9,
          ease: 'power2.out',
        })
          .to(cubeEl, { y: -11, scale: 1.08, duration: 0.42, ease: 'sine.out' }, '<')
          .to(cubeEl, { y: 0, scale: 1, duration: 0.48, ease: 'sine.inOut' }, '<0.42')
          .call(() => setActiveRoll(turn.roll), undefined, '<0.2');
      } else {
        tl.call(() => setActiveRoll(turn.roll));
      }

      if (diceShadowRef.current) {
        tl.to(diceShadowRef.current, { scale: 0.72, opacity: 0.25, duration: 0.42, ease: 'sine.out' }, 0)
          .to(diceShadowRef.current, { scale: 1, opacity: 0.6, duration: 0.48, ease: 'sine.inOut' }, 0.42);
      }

      if (diceShockRef.current) {
        tl.fromTo(
          diceShockRef.current,
          { scale: 0.75, opacity: 0.55 },
          { scale: 1.65, opacity: 0, duration: 0.65, ease: 'power2.out' },
          0.62,
        );
      }

      if (diceResultRef.current) {
        tl.fromTo(
          diceResultRef.current,
          { y: 5, opacity: 0.4 },
          { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out', clearProps: 'transform,opacity' },
          0.35,
        );
      }

      const arcProxy = { dist: startDist };
      let lastCrossedSquare = isWrapping ? 1 : turn.fromSquare;

      tl.to(
        arcProxy,
        {
          dist: endDist,
          duration: glideDuration,
          ease: 'power2.inOut',
          onUpdate: () => {
            const dist = Math.min(totalSvgLen, Math.max(0, arcProxy.dist));
            const pt = pathEl.getPointAtLength(dist);
            tokenEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);

            if (glowEl) {
              glowEl.style.strokeDasharray = String(totalSvgLen);
              glowEl.style.strokeDashoffset = String(Math.max(0, totalSvgLen - dist));
            }

            if (towerTokenCoreRef.current && endDist > startDist) {
              const p = (dist - startDist) / (endDist - startDist);
              const floatY = -Math.sin(p * Math.PI) * 5;
              const floatS = 1 + Math.sin(p * Math.PI) * 0.14;
              towerTokenCoreRef.current.setAttribute(
                'transform',
                `translate(0, ${floatY.toFixed(2)}) scale(${floatS.toFixed(3)})`,
              );
            }

            const ratio = dist / totalSvgLen;
            let crossed = lastCrossedSquare;
            for (const sqNode of TOWER_SQUARES) {
              if (sqNode.square >= crossed && ratio >= sqNode.arc / TOWER_TOTAL_ARC - 0.005) {
                crossed = sqNode.square;
              }
            }
            if (crossed !== lastCrossedSquare && crossed <= turn.toSquare) {
              lastCrossedSquare = crossed;
              setBoardSquare(crossed);
            }
          },
          onComplete: () => {
            setBoardSquare(turn.toSquare);
            if (towerTokenCoreRef.current) towerTokenCoreRef.current.setAttribute('transform', 'translate(0, 0) scale(1)');
          },
        },
        0.58,
      );

      tl.call(() => setTowerIsStepping(false));

      if (towerInfoRef.current) {
        tl.fromTo(
          towerInfoRef.current.querySelectorAll('[data-tower-anim]'),
          { y: 8, opacity: 0.35 },
          { y: 0, opacity: 1, duration: 0.48, stagger: 0.06, ease: 'power2.out', clearProps: 'transform,opacity' },
          '<0.08',
        );
      }

      if (towerTimerBarRef.current) {
        tl.fromTo(
          towerTimerBarRef.current,
          { scaleX: 1 },
          { scaleX: 0.22, duration: 4.2, ease: 'none' },
          '<0.15',
        );
      } else {
        tl.to({}, { duration: 4.2 });
      }

      tl.call(() => {
        setTowerTurnIdx((prev) => (prev + 1) % TOWER_TURNS.length);
      });

      return () => {
        tl.kill();
      };
    },
    { dependencies: [towerTurnIdx, sectionVisible, animationsEnabled, isPageVisible], scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className={styles.section} id="torre-guia" aria-labelledby="torre-title">
      <div className={styles.sectionHead} data-reveal="head">
        <span className={styles.sectionLabel}>Torre de Desafios (grátis na conta)</span>
        <h2 id="torre-title">Pratique lógica e código em formato de tabuleiro</h2>
        <p>
          Avance pelas 30 casas do andar em turnos cronometrados, desbloqueie itens de apoio e enfrente o Guardião no topo.
        </p>
      </div>

      <div className={styles.towerGrid} data-reveal="item">
        <div className={styles.towerBoardPanel}>
          <div className={styles.towerBoardTop}>
            <div className={styles.towerFloorMeta}>
              <strong>Andar 01 · Lógica e variáveis</strong>
              <span>30 casas (18 código · 5 quiz · 3 minijogos · 3 itens · guardião)</span>
            </div>
            <span className={styles.towerProgressStat} aria-live="polite">
              Casa {String(boardSquare).padStart(2, '0')} / 30
            </span>
          </div>

          <div className={styles.towerMapWrap} aria-label="Tabuleiro ilustrado e animado de 30 casas da Torre">
            <img className={styles.towerBackdropImg} src="/nexus-home/torre-bg.jpg?v=2" alt="" aria-hidden="true" />
            <div className={styles.towerBackdropVeil} aria-hidden="true" />
            <svg
              className={styles.towerSvgCanvas}
              viewBox="0 0 640 536"
              role="img"
              aria-label="A Trilha da Torre — 30 casas em caminho serpenteante até o Guardião 30"
            >
              <defs>
                <linearGradient id="towerTrackGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#996dff" />
                  <stop offset="50%" stopColor="#04d361" />
                  <stop offset="100%" stopColor="#00e5ff" />
                </linearGradient>
                <linearGradient id="startGateGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="rgba(74, 222, 128, 0.42)" />
                  <stop offset="100%" stopColor="rgba(4, 211, 97, 0.14)" />
                </linearGradient>
                <linearGradient id="itemVioletGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(196, 181, 253, 0.46)" />
                  <stop offset="100%" stopColor="rgba(130, 87, 229, 0.24)" />
                </linearGradient>
                <linearGradient id="quizCrystalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(103, 232, 249, 0.48)" />
                  <stop offset="100%" stopColor="rgba(6, 182, 212, 0.22)" />
                </linearGradient>
                <linearGradient id="minigameBoltGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
                <linearGradient id="bossShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="rgba(74, 222, 128, 0.5)" />
                  <stop offset="100%" stopColor="rgba(5, 150, 105, 0.28)" />
                </linearGradient>
                <linearGradient id="bossCrownGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="100%" stopColor="#10b981" />
                </linearGradient>
              </defs>

              <rect x="10" y="10" width="620" height="516" rx="14" fill="none" stroke="rgba(148, 163, 184, 0.42)" strokeWidth="1.2" />
              <rect x="16" y="16" width="608" height="504" rx="10" fill="none" stroke="rgba(167, 139, 250, 0.34)" strokeWidth="0.9" />
              <path d="M16 42 V16 H42 M598 16 H624 V42 M16 494 V520 H42 M598 520 H624 V494" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
              <circle cx="24" cy="24" r="2.2" fill="#8257e5" />
              <circle cx="616" cy="24" r="2.2" fill="#8257e5" />
              <circle cx="24" cy="512" r="2.2" fill="#04d361" />
              <circle cx="616" cy="512" r="2.2" fill="#04d361" />

              <g>
                <rect x="170" y="23" width="300" height="49" rx="10" fill="rgba(5, 8, 17, 0.72)" stroke="rgba(148, 163, 184, 0.22)" strokeWidth="0.9" />
                <path d="M114 42 H170 M470 42 H526" stroke="rgba(226, 232, 240, 0.42)" strokeWidth="1" />
                <polygon points="106,42 111,38 116,42 111,46" fill="#8257e5" />
                <polygon points="524,42 529,38 534,42 529,46" fill="#04d361" />
                <text x="320" y="46" textAnchor="middle" fill="#f8fafc" fontSize="18.5" fontWeight="700" letterSpacing="2.3">
                  A TRILHA DA TORRE
                </text>
                <text x="320" y="62" textAnchor="middle" fill="#cbd5e1" fontSize="9.2" fontWeight="600" letterSpacing="1.5">
                  INÍCIO AO GUARDIÃO · 30 CASAS EM TURNOS
                </text>
              </g>

              <path d={TOWER_TRACK_D} fill="none" stroke="#020308" strokeWidth="18" strokeLinecap="round" />
              <path d={TOWER_TRACK_D} fill="none" stroke="#334155" strokeWidth="11" strokeLinecap="round" />
              <path ref={towerTrackRef} d={TOWER_TRACK_D} fill="none" stroke="#080d18" strokeWidth="7" strokeLinecap="round" />
              <path ref={towerTrackGlowRef} d={TOWER_TRACK_D} fill="none" stroke="url(#towerTrackGrad)" strokeWidth="3.2" strokeLinecap="round" />

              <polygon points="579,151 584,155 579,159 574,155" fill="#94a3b8" />
              <polygon points="57,233 62,237 57,241 52,237" fill="#94a3b8" />
              <polygon points="579,315 584,319 579,323 574,319" fill="#94a3b8" />
              <polygon points="57,397 62,401 57,405 52,401" fill="#94a3b8" />

              {TOWER_SQUARES.map((node) => {
                const isFinal = node.type === 'final';
                const isStart = node.square === 1;
                const isCurrent = node.square === boardSquare;
                const isVisited = node.square < boardSquare;
                const w = isFinal ? 72 : isStart ? 64 : 58;
                const h = isFinal ? 52 : 46;
                const strokeOuter = isCurrent
                  ? '#04d361'
                  : isFinal
                    ? '#04d361'
                    : node.type === 'item'
                      ? '#996dff'
                      : node.type === 'quiz'
                        ? '#00e5ff'
                        : node.type === 'minigame'
                          ? '#fbbf24'
                          : isVisited
                            ? 'rgba(4, 211, 97, 0.55)'
                            : '#475569';
                const fillBg = isCurrent
                  ? 'rgba(12, 36, 25, 0.92)'
                  : isFinal
                    ? 'rgba(9, 27, 20, 0.90)'
                    : isVisited
                      ? 'rgba(9, 21, 18, 0.86)'
                      : 'rgba(10, 15, 28, 0.84)';
                const iconColor = isCurrent || isFinal ? '#4ade80' : strokeOuter === '#475569' ? '#cbd5e1' : strokeOuter;

                return (
                  <g
                    key={node.square}
                    data-square={node.square}
                    data-type={node.type}
                    data-visited={isVisited ? 'true' : undefined}
                    data-active={isCurrent ? 'true' : undefined}
                    className={styles.towerTileGroup}
                    transform={`translate(${node.x}, ${node.y})`}
                  >
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      rx={7}
                      fill={fillBg}
                      stroke={strokeOuter}
                      strokeWidth={isCurrent || isFinal ? 1.8 : 1.1}
                      className={styles.towerTileOuter}
                    />
                    <rect
                      x={-w / 2 + 3}
                      y={-h / 2 + 3}
                      width={w - 6}
                      height={h - 6}
                      rx={4.5}
                      fill="none"
                      stroke="rgba(255, 255, 255, 0.08)"
                      strokeWidth="0.7"
                    />
                    <text x={-w / 2 + 7} y={-h / 2 + 13} fill={isCurrent ? '#ffffff' : '#94a3b8'} fontSize="8.5" fontWeight="700">
                      {String(node.square).padStart(2, '0')}
                    </text>
                    {isStart && (
                      <text x={w / 2 - 7} y={-h / 2 + 13} textAnchor="end" fill="#04d361" fontSize="6.8" fontWeight="700">
                        INÍCIO
                      </text>
                    )}
                    {isFinal && (
                      <text x={w / 2 - 7} y={-h / 2 + 13} textAnchor="end" fill="#04d361" fontSize="6.8" fontWeight="700">
                        CHEFÃO
                      </text>
                    )}
                    <g transform="translate(0, 6)" stroke={iconColor} strokeWidth="1.45" fill="none" strokeLinecap="round" strokeLinejoin="round">
                      {renderTileGlyph(node.square, node.type)}
                    </g>
                  </g>
                );
              })}

              <g>
                <rect x="42" y="482" width="556" height="28" rx="6" fill="#080d17" stroke="rgba(148, 163, 184, 0.28)" strokeWidth="1" />
                <text x="320" y="500" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" letterSpacing="0.5">
                  1. Role o dado  ·  2. Resolva no cronômetro  ·  3. Equipe itens (10, 20, 27)  ·  4. Vença o Guardião 30
                </text>
              </g>

              <g
                ref={towerTokenRef}
                className={styles.towerTokenSvg}
                transform={`translate(${TOWER_SQUARES[boardSquare - 1]?.x ?? 98}, ${TOWER_SQUARES[boardSquare - 1]?.y ?? 114})`}
                aria-hidden="true"
              >
                <circle ref={towerTokenHaloRef} r="17" fill="rgba(4, 211, 97, 0.14)" stroke="rgba(4, 211, 97, 0.55)" strokeWidth="1.2" />
                <g ref={towerTokenCoreRef}>
                  <polygon points="0,-10 9,0 0,10 -9,0" fill="#04d361" stroke="#041b0d" strokeWidth="1.5" />
                  <circle r="2.8" fill="#ffffff" />
                </g>
              </g>
            </svg>
          </div>

          <div className={styles.towerLegend} aria-hidden="true">
            <span>
              <i className={styles.legendDotCode} /> Código
            </span>
            <span>
              <i className={styles.legendDotQuiz} /> Quiz
            </span>
            <span>
              <i className={styles.legendDotMinigame} /> Minijogo
            </span>
            <span>
              <i className={styles.legendDotItem} /> Item
            </span>
            <span>
              <i className={styles.legendDotFinal} /> Guardião 30
            </span>
          </div>

          <div className={styles.diceControlBar}>
            <div className={styles.diceActionGroup}>
              <div className={styles.diceScene} aria-hidden="true">
                <span ref={diceShadowRef} className={styles.diceFloorShadow} />
                <span ref={diceShockRef} className={styles.diceShockRing} />
                <div className={styles.diceCubeTilt}>
                  <div ref={diceCubeRef} className={styles.diceCube}>
                    {([1, 2, 3, 4, 5, 6] as const).map((faceNum) => {
                      const faceClasses = {
                        1: styles.diceFace1,
                        2: styles.diceFace2,
                        3: styles.diceFace3,
                        4: styles.diceFace4,
                        5: styles.diceFace5,
                        6: styles.diceFace6,
                      };
                      const activeSlots = DIE_FACE_PIP_SLOTS[faceNum];
                      return (
                        <div key={faceNum} className={`${styles.diceFace} ${faceClasses[faceNum]}`}>
                          {Array.from({ length: 9 }, (_, slotIdx) => (
                            <span key={slotIdx} className={styles.dicePipSlot}>
                              {activeSlots.includes(slotIdx) && (
                                <span className={`${styles.dicePip} ${faceNum === 1 ? styles.dicePipHero : ''}`} />
                              )}
                            </span>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className={styles.toggleAction}
                onClick={() => setTowerTurnIdx((prev) => (prev + 1) % TOWER_TURNS.length)}
              >
                Rolar dado agora
              </button>

              <span ref={diceResultRef} className={styles.diceResult} aria-live="polite" aria-atomic="true">
                Dado {activeRoll} · {towerIsStepping ? `Avançando... (${boardSquare}/30)` : activeTowerTurn.title}
              </span>
            </div>
          </div>

          <span className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
            {`Dado ${activeRoll}. ${activeTowerTurn.title}. ${activeTowerTurn.text}`}
          </span>
        </div>

        <div ref={towerInfoRef} className={styles.towerInfo}>
          <div className={styles.towerInfoHeader} data-tower-anim>
            <span className={styles.sectionLabel}>Turno da Torre</span>
            <span className={styles.towerTierTag}>
              Nível {activeTowerTurn.tierLabel} · {activeTowerTurn.timeLimitLabel}
            </span>
          </div>

          <h3 data-tower-anim>{activeTowerTurn.title}</h3>
          <p className={styles.mutedNote15} data-tower-anim>
            {activeTowerTurn.text}
          </p>

          <div className={styles.towerTimerWrap} aria-hidden="true">
            <div className={styles.towerTimerTrack}>
              <div ref={towerTimerBarRef} className={styles.towerTimerFill} />
            </div>
          </div>

          <div className={styles.towerPreviewCard} data-tower-anim>
            <span className={styles.towerPreviewLabel}>{activeTowerTurn.previewLabel}</span>
            <code className={styles.towerPreviewCode}>{activeTowerTurn.previewCodeOrDetail}</code>
            <span className={styles.towerPreviewOutcome}>{activeTowerTurn.previewOutcome}</span>
          </div>

          <div className={`${styles.heroCtaGroup} ${styles.compactCtaGroup}`}>
            <TrackedLink className={styles.primaryBtn} href="/register" ctaId="proto_tower_signup" event="sandbox_cta">
              Jogar na Torre grátis <span className={styles.ctaArrow} aria-hidden="true">↗</span>
            </TrackedLink>
            <Link className={styles.quietLink} href="/conheca-a-torre">
              Ler regras da Torre <span className={styles.ctaArrow} aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
