'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  ECOSYSTEM_SCREENS,
  INITIAL_SHARED_STATE,
  isValidScreenId,
  type EcosystemSharedState,
  type ScreenGroup,
  type ScreenId,
} from './ecosystem-data';
import styles from './ecosystem.module.css';
import { CertificacoesScreen } from './components/screens/CertificacoesScreen';
import { CoursesScreen } from './components/screens/CoursesScreen';
import { DesafiosScreen } from './components/screens/DesafiosScreen';
import { DiagnosticoScreen } from './components/screens/DiagnosticoScreen';
import { EntrevistaScreen } from './components/screens/EntrevistaScreen';
import { LeaderboardScreen } from './components/screens/LeaderboardScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { RevisaoScreen } from './components/screens/RevisaoScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { TorreScreen } from './components/screens/TorreScreen';
import { TrilhaScreen } from './components/screens/TrilhaScreen';
import { TrilhasCatalogScreen } from './components/screens/TrilhasCatalogScreen';
import type { ScreenComponentProps } from './components/shared/ScreenProps';

const SCREEN_REGISTRY = {
  trilhas: TrilhasCatalogScreen,
  courses: CoursesScreen,
  trilha: TrilhaScreen,
  desafios: DesafiosScreen,
  revisao: RevisaoScreen,
  'diagnostico-nivel': DiagnosticoScreen,
  torre: TorreScreen,
  entrevista: EntrevistaScreen,
  leaderboard: LeaderboardScreen,
  certificacoes: CertificacoesScreen,
  profile: ProfileScreen,
  settings: SettingsScreen,
} satisfies Record<ScreenId, ComponentType<ScreenComponentProps>>;

interface TutorState {
  title: string;
  hints: [string, string, string];
}

const DEFAULT_TUTOR: TutorState = {
  title: 'Tutora Lumi · Socrática',
  hints: [
    'Qual é a condição mínima para considerar uma entrada válida antes de processá-la?',
    'Observe onde a função retorna cedo e se todos os limites negativos foram cobertos.',
    'Estruture uma verificação de entrada no início da função e deixe o fluxo principal limpo abaixo.',
  ],
};

const GROUP_LABELS: { key: ScreenGroup; label: string }[] = [
  { key: 'aprender', label: 'Aprender' },
  { key: 'praticar', label: 'Praticar' },
  { key: 'carreira', label: 'Carreira & Conta' },
];

function trapFocus(e: KeyboardEvent, container: HTMLElement | null) {
  if (e.key !== 'Tab' || !container) return;
  const focusables = container.querySelectorAll<HTMLElement>(
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  if (focusables.length === 0) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export function EcosystemShell({ initialScreen }: { initialScreen: ScreenId }) {
  const [activeScreen, setActiveScreen] = useState<ScreenId>(initialScreen);
  const [sharedState, setSharedState] = useState<EcosystemSharedState>(INITIAL_SHARED_STATE);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorLevel, setTutorLevel] = useState<1 | 2 | 3>(1);
  const [tutorState, setTutorState] = useState<TutorState>(DEFAULT_TUTOR);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const sidebarRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const cmdBtnRef = useRef<HTMLButtonElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const cmdDialogRef = useRef<HTMLDivElement>(null);
  const tutorBtnRef = useRef<HTMLButtonElement>(null);
  const tutorCloseRef = useRef<HTMLButtonElement>(null);
  const tutorDialogRef = useRef<HTMLDivElement>(null);
  const focusTimerRef = useRef<number | null>(null);

  const updateSharedState = useCallback((patch: Partial<EcosystemSharedState>) => {
    setSharedState((prev) => ({ ...prev, ...patch }));
  }, []);

  const scheduleFocus = useCallback((fn: () => void) => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(fn, 40);
  }, []);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const tela = new URLSearchParams(window.location.search).get('tela');
      if (isValidScreenId(tela)) {
        setActiveScreen(tela);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const currentMeta = useMemo(
    () => ECOSYSTEM_SCREENS.find((s) => s.id === activeScreen) ?? ECOSYSTEM_SCREENS[0],
    [activeScreen]
  );

  const openCmd = useCallback(() => {
    setCmdOpen(true);
    scheduleFocus(() => cmdInputRef.current?.focus());
  }, [scheduleFocus]);

  const closeCmd = useCallback(() => {
    setCmdOpen(false);
    scheduleFocus(() => cmdBtnRef.current?.focus());
  }, [scheduleFocus]);

  const closeTutor = useCallback(() => {
    setTutorOpen(false);
    scheduleFocus(() => tutorBtnRef.current?.focus());
  }, [scheduleFocus]);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    scheduleFocus(() => menuBtnRef.current?.focus());
  }, [scheduleFocus]);

  const navigate = useCallback((next: ScreenId) => {
    setActiveScreen(next);
    setMenuOpen(false);
    setCmdOpen(false);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tela', next);
      window.history.pushState({}, '', url.toString());
    }
    const target = ECOSYSTEM_SCREENS.find((s) => s.id === next);
    if (target) {
      setLiveStatus(`Tela alterada para ${target.label}.`);
    }
  }, []);

  const openTutor = useCallback(
    (title: string, hint1: string, hint2: string, hint3: string) => {
      setTutorState({ title, hints: [hint1, hint2, hint3] });
      setTutorLevel(sharedState.defaultHintLevel);
      setTutorOpen(true);
      scheduleFocus(() => tutorCloseRef.current?.focus());
    },
    [scheduleFocus, sharedState.defaultHintLevel]
  );

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdOpen) {
          closeCmd();
        } else {
          openCmd();
        }
        return;
      }
      if (e.key === 'Escape') {
        if (cmdOpen) closeCmd();
        else if (tutorOpen) closeTutor();
        else if (menuOpen) closeMenu();
        return;
      }
      if (cmdOpen) {
        trapFocus(e, cmdDialogRef.current);
      } else if (tutorOpen) {
        trapFocus(e, tutorDialogRef.current);
      } else if (menuOpen) {
        trapFocus(e, sidebarRef.current);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [closeCmd, closeMenu, closeTutor, cmdOpen, menuOpen, openCmd, tutorOpen]);

  const filteredCommands = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return ECOSYSTEM_SCREENS;
    return ECOSYSTEM_SCREENS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.productionRoute.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  const ActiveScreenComponent = SCREEN_REGISTRY[activeScreen];

  return (
    <div className={`${styles.appShell} ${reducedMotion ? styles.reducedMotion : ''}`}>
      <a className={styles.skipLink} href="#eco-main">
        Pular para o conteúdo
      </a>

      <div className="sr-only" aria-live="polite" role="status">
        {liveStatus}
      </div>

      {menuOpen && (
        <button
          type="button"
          className={styles.mobileBackdrop}
          aria-label="Fechar navegação"
          onClick={closeMenu}
        />
      )}

      <aside
        ref={sidebarRef}
        id="eco-sidebar"
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}
        aria-label="Menu do ecossistema"
      >
        <div>
          <div className={styles.brandRow}>
            <Link className={styles.brandLink} href="/prototype/dashboard-stitch" aria-label="Nexus Code">
              <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={128} height={28} priority />
            </Link>
            <span className={styles.protoTag}>Prévia</span>
          </div>

          <nav aria-label="Telas do protótipo">
            {GROUP_LABELS.map((group) => (
              <div key={group.key}>
                <span className={styles.navGroupLabel}>{group.label}</span>
                {ECOSYSTEM_SCREENS.filter((s) => s.group === group.key && s.showInSidebar !== false).map((item) => {
                  const isActive = item.id === activeScreen;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`${styles.navButton} ${isActive ? styles.navButtonActive : ''}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => navigate(item.id)}
                    >
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className={styles.sidebarFooter}>
          <Link className={styles.backLink} href="/prototype/dashboard-stitch">
            <span>← Dashboard Stitch</span>
          </Link>
          <Link className={styles.backLink} href="/prototype">
            <span>Índice de protótipos</span>
          </Link>
        </div>
      </aside>

      <div
        className={`${styles.workspace} ${
          activeScreen === 'entrevista'
            ? styles.workspaceInterview
            : activeScreen === 'leaderboard'
              ? styles.workspaceLeaderboard
              : activeScreen === 'certificacoes'
                ? styles.workspaceCertificates
                : ''
        }`}
      >
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              ref={menuBtnRef}
              type="button"
              className={styles.mobileMenuBtn}
              aria-label="Abrir navegação"
              aria-expanded={menuOpen}
              aria-controls="eco-sidebar"
              onClick={() => {
                setMenuOpen(true);
                scheduleFocus(() => sidebarRef.current?.querySelector<HTMLElement>('button, a')?.focus());
              }}
            >
              ☰
            </button>
            <span className={styles.routeBadge}>{currentMeta.productionRoute}</span>
          </div>

          <div className={styles.topbarActions}>
            <button
              ref={cmdBtnRef}
              type="button"
              className={styles.btnSecondary}
              aria-haspopup="dialog"
              aria-expanded={cmdOpen}
              onClick={openCmd}
            >
              Atalhos <span className={styles.mono}>Ctrl+K</span>
            </button>
            <button
              ref={tutorBtnRef}
              type="button"
              className={styles.btnSecondary}
              aria-haspopup="dialog"
              aria-expanded={tutorOpen}
              onClick={() =>
                openTutor(
                  DEFAULT_TUTOR.title,
                  DEFAULT_TUTOR.hints[0],
                  DEFAULT_TUTOR.hints[1],
                  DEFAULT_TUTOR.hints[2]
                )
              }
            >
              Tutora Lumi
            </button>
          </div>
        </header>

        <main id="eco-main" className={styles.main}>
          <div className={styles.protoNotice}>
            <span>
              <strong>Prévia interativa do ecossistema do aluno</strong> · Dados ilustrativos sem gravação em conta real.
            </span>
            <span className={styles.mono}>{sharedState.xpEarned} XP · {currentMeta.label}</span>
          </div>

          <div key={activeScreen} className={`${styles.stack} ${styles.fadeInPanel}`}>
            <div className={styles.pageHeader}>
              <div>
                <span className={styles.kicker}>{currentMeta.kicker}</span>
                <h1 className={styles.pageTitle}>{currentMeta.title}</h1>
              </div>
            </div>

            <ActiveScreenComponent
              sharedState={sharedState}
              onUpdateSharedState={updateSharedState}
              reducedMotion={reducedMotion}
              onToggleReducedMotion={setReducedMotion}
              onNavigate={navigate}
              onOpenTutor={openTutor}
              onAnnounce={setLiveStatus}
            />
          </div>
        </main>
      </div>

      {tutorOpen && (
        <div
          className={styles.drawerBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Tutora Lumi Socrática"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeTutor();
          }}
        >
          <div ref={tutorDialogRef} className={`${styles.drawerPanel} ${styles.drawerSlideIn}`}>
            <div className={styles.rowBetween}>
              <strong style={{ fontSize: 16 }}>{tutorState.title}</strong>
              <button ref={tutorCloseRef} type="button" className={styles.btnSecondary} onClick={closeTutor}>
                Fechar
              </button>
            </div>
            <span className={styles.badgeNeutral}>Proveniência: Heurística Socrática (prévia local)</span>
            <p className={styles.mutedText}>
              A Lumi guia seu raciocínio sem entregar a resposta pronta nem expor testes ocultos. Escolha o nível da pista:
            </p>
            <div className={styles.chipRow}>
              {([1, 2, 3] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={tutorLevel === lvl}
                  className={`${styles.chip} ${tutorLevel === lvl ? styles.chipActive : ''}`}
                  onClick={() => setTutorLevel(lvl)}
                >
                  Nível {lvl}
                </button>
              ))}
            </div>
            <div className={styles.wellBox} style={{ fontSize: 14, color: 'var(--text)', lineHeight: 1.55 }}>
              {tutorState.hints[tutorLevel - 1]}
            </div>
          </div>
        </div>
      )}

      {cmdOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Paleta de comandos"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCmd();
          }}
        >
          <div ref={cmdDialogRef} className={`${styles.modalCard} ${styles.modalPopIn}`}>
            <div className={styles.rowBetween}>
              <strong style={{ fontSize: 14 }}>Ir para qualquer tela do ecossistema</strong>
              <button type="button" className={styles.btnSecondary} onClick={closeCmd}>
                Esc
              </button>
            </div>
            <input
              ref={cmdInputRef}
              type="search"
              aria-label="Buscar tela ou rota"
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder="Buscar tela ou rota (ex.: ide, torre, settings, courses)..."
              className={styles.wellBox}
              style={{ width: '100%', color: 'var(--text)', fontSize: 14 }}
            />
            <div className={styles.stackSm} style={{ maxHeight: 320, overflowY: 'auto' }}>
              {filteredCommands.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.navButton}
                  style={{ justifyContent: 'space-between', background: 'var(--surface-inset)' }}
                  onClick={() => navigate(item.id)}
                >
                  <span>{item.label}</span>
                  <span className={styles.mono} style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {item.productionRoute}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
