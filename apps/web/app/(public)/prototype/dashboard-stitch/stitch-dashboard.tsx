'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { Icon } from './components/Icon';
import { MinimalTowerPanel } from './components/MinimalTowerPanel';
import { SkillsCard } from './components/SkillsCard';
import { TutorDrawer } from './components/TutorDrawer';
import {
  DEFAULT_TUTOR_CONTEXT,
  REVIEW_TUTOR_CONTEXT,
  formatTimer,
  type SkillFilter,
  type TutorContext,
} from './dashboard-data';
import styles from './dashboard-stitch.module.css';

export function isCorrectDashboardAnswer(answer: string) {
  return answer === '170';
}

export default function StitchDashboard() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [tutorContext, setTutorContext] = useState<TutorContext>(DEFAULT_TUTOR_CONTEXT);
  const [skillFilter, setSkillFilter] = useState<SkillFilter>('all');
  const [simulatedSubmission, setSimulatedSubmission] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');

  const menuRef = useRef<HTMLButtonElement>(null);
  const tutorButtonRef = useRef<HTMLButtonElement>(null);
  const tutorInputRef = useRef<HTMLInputElement>(null);
  const cmdButtonRef = useRef<HTMLButtonElement>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<number | null>(null);

  const xp = simulatedSubmission ? 1920 : 1840;
  const streakDays = simulatedSubmission ? 7 : 6;
  const practicedDays = simulatedSubmission ? 4 : 3;

  const rankingEntries = useMemo(() => {
    const base = [
      { name: 'Marina S.', xp: 1960, isUser: false },
      { name: 'João L.', xp: 1910, isUser: false },
      { name: 'Alexandre', xp, isUser: true },
      { name: 'Camila R.', xp: 1760, isUser: false },
      { name: 'Rafael M.', xp: 1690, isUser: false },
    ];
    return [...base].sort((a, b) => b.xp - a.xp);
  }, [xp]);

  const userRankPos = rankingEntries.findIndex((r) => r.isUser) + 1;
  const xpToNext = userRankPos > 1 ? rankingEntries[userRankPos - 2].xp - xp : 0;

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  // Para o timer fora do updater para manter Pure State em StrictMode
  useEffect(() => {
    if (focusRunning && focusSeconds === 0) {
      setFocusRunning(false);
      setLiveStatus('Sessão de foco de 25 minutos concluída.');
    }
  }, [focusRunning, focusSeconds]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  function scheduleFocus(fn: () => void) {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(fn, 50);
  }

  function closeMenu() {
    setMenuOpen(false);
    scheduleFocus(() => menuRef.current?.focus());
  }

  function openTutor(context: TutorContext = DEFAULT_TUTOR_CONTEXT) {
    setTutorContext(context);
    setTutorOpen(true);
    setMenuOpen(false);
    scheduleFocus(() => tutorInputRef.current?.focus());
  }

  function closeTutor() {
    setTutorOpen(false);
    scheduleFocus(() => tutorButtonRef.current?.focus());
  }

  function openCmd() {
    setCmdOpen(true);
    scheduleFocus(() => cmdInputRef.current?.focus());
  }

  function closeCmd() {
    setCmdOpen(false);
    scheduleFocus(() => cmdButtonRef.current?.focus());
  }

  useEffect(() => {
    function handleKeydown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (cmdOpen) {
          closeCmd();
        } else {
          openCmd();
        }
        return;
      }
      if (event.key !== 'Escape') return;
      if (cmdOpen) closeCmd();
      else if (tutorOpen) closeTutor();
      else if (menuOpen) closeMenu();
    }
    document.addEventListener('keydown', handleKeydown);
    return () => document.removeEventListener('keydown', handleKeydown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cmdOpen, menuOpen, tutorOpen]);

  function toggleFocusTimer() {
    if (focusSeconds === 0) {
      setFocusSeconds(25 * 60);
      setFocusRunning(true);
      setLiveStatus('Cronômetro reiniciado.');
      return;
    }
    setFocusRunning((r) => {
      const next = !r;
      setLiveStatus(next ? 'Cronômetro iniciado.' : 'Cronômetro pausado.');
      return next;
    });
  }

  function toggleSimulatedSubmission() {
    setSimulatedSubmission((prev) => {
      const next = !prev;
      setLiveStatus(
        next
          ? 'Envio ilustrativo no sandbox registrado: 1.920 XP na Liga Prata.'
          : 'Simulação de envio de hoje desmarcada.',
      );
      return next;
    });
  }

  function scrollToSection(id: string) {
    setMenuOpen(false);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
  }

  const commandActions = [
    { label: 'Ir para Visão geral', hint: '#visao-geral', onSelect: () => scrollToSection('visao-geral') },
    { label: 'Ir para Minha evolução', hint: '#evolucao', onSelect: () => scrollToSection('evolucao') },
    { label: 'Ir para Minha trilha', hint: '#trilha', onSelect: () => scrollToSection('trilha') },
    { label: 'Ir para Torre de Desafios', hint: '#torre', onSelect: () => scrollToSection('torre') },
    { label: 'Ir para Revisão espaçada', hint: '#revisao', onSelect: () => scrollToSection('revisao') },
    { label: 'Abrir Tutora Lumi', hint: 'Simulação heurística', onSelect: () => openTutor(DEFAULT_TUTOR_CONTEXT) },
    {
      label: 'Simular envio no sandbox (+80 XP)',
      hint: simulatedSubmission ? 'Já simulado' : 'Prévia',
      onSelect: () => toggleSimulatedSubmission(),
    },
  ];

  return (
    <div className={styles.appShell}>
      <a className={styles.skipLink} href="#main">
        Pular para o conteúdo
      </a>

      <div className="sr-only" aria-live="polite" role="status">
        {liveStatus}
      </div>

      {menuOpen && (
        <button
          type="button"
          className={styles.mobileBackdrop}
          aria-label="Fechar menu"
          onClick={closeMenu}
        />
      )}

      <aside
        id="preview-navigation"
        className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}
      >
        <div className={styles.sidebarTop}>
          <Link className={styles.brand} href="/" aria-label="Nexus Code — início">
            <Image src="/nexus-home/logo.svg" alt="Nexus Code" width={138} height={32} priority />
          </Link>

          <nav className={styles.navigation} aria-label="Navegação principal">
            <span className={styles.navLabel}>Aprender</span>
            <a
              className={styles.navActive}
              href="#visao-geral"
              aria-current="page"
              onClick={() => setMenuOpen(false)}
            >
              <Icon name="grid" />
              <span>Visão geral</span>
            </a>
            <a className={styles.navItem} href="#trilha" onClick={() => setMenuOpen(false)}>
              <Icon name="track" />
              <span>Minha trilha</span>
            </a>
            <a className={styles.navItem} href="#evolucao" onClick={() => setMenuOpen(false)}>
              <Icon name="target" />
              <span>Minha evolução</span>
            </a>
            <Link
              className={styles.navItem}
              href="/desafios"
              title="Requer login"
              aria-label="Desafios (requer login)"
            >
              <Icon name="code" />
              <span>Desafios</span>
            </Link>

            <span className={`${styles.navLabel} ${styles.navLabelSecondary}`}>Praticar</span>
            <a className={styles.navItem} href="#torre" onClick={() => setMenuOpen(false)}>
              <Icon name="tower" />
              <span>Torre de Desafios</span>
            </a>
            <button
              ref={tutorButtonRef}
              type="button"
              className={styles.navItem}
              aria-haspopup="dialog"
              aria-expanded={tutorOpen}
              onClick={() => openTutor(DEFAULT_TUTOR_CONTEXT)}
            >
              <Icon name="tutor" />
              <span>Tutora Lumi</span>
            </button>
            <Link
              className={styles.navItem}
              href="/entrevista"
              title="Requer login"
              aria-label="Entrevistas (requer login)"
            >
              <Icon name="chat" />
              <span>Entrevistas</span>
            </Link>

            <span className={`${styles.navLabel} ${styles.navLabelSecondary}`}>Conta</span>
            <Link
              className={styles.navItem}
              href="/profile"
              title="Requer login"
              aria-label="Meu perfil (requer login)"
            >
              <Icon name="shield" />
              <span>Meu perfil</span>
            </Link>
            <a className={styles.navItem} href="#revisao" onClick={() => setMenuOpen(false)}>
              <Icon name="calendar" />
              <span>Revisão e envios</span>
            </a>
            <Link className={styles.navItem} href="/prototype/ecossistema">
              <Icon name="grid" />
              <span>Ecossistema (14 telas)</span>
            </Link>
          </nav>
        </div>

        <div className={styles.profile}>
          <Image src="/images/student-avatar.jpg" alt="Foto de Alexandre" width={36} height={36} />
          <div>
            <strong>Alexandre</strong>
            <span>Iniciante Plus · Nível 8</span>
          </div>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              ref={menuRef}
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="preview-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name="menu" className={styles.menuSvg} />
              <span>Menu</span>
            </button>

            <div className={styles.contextPath}>
              <span>JavaScript</span>
              <span aria-hidden="true">/</span>
              <strong>Funções</strong>
            </div>
          </div>

          <div className={styles.topbarRight}>
            <button
              ref={cmdButtonRef}
              type="button"
              className={styles.cmdTrigger}
              aria-label="Abrir paleta de atalhos (Ctrl+K)"
              aria-haspopup="dialog"
              aria-expanded={cmdOpen}
              onClick={openCmd}
            >
              <Icon name="search" />
              <span>Atalhos</span>
              <kbd>Ctrl K</kbd>
            </button>

            <div className={styles.focusPill} role="group" aria-label="Cronômetro de foco">
              <Icon name="clock" />
              <span>{formatTimer(focusSeconds)}</span>
              <button type="button" onClick={toggleFocusTimer}>
                {focusRunning ? 'Pausar' : focusSeconds === 0 ? 'Reiniciar' : 'Focar'}
              </button>
            </div>

            <span className={styles.previewBadge}>Prévia · dados fictícios</span>
          </div>
        </header>

        <main id="main" className={styles.main}>
          <section id="visao-geral" className={styles.pageIntro} tabIndex={-1}>
            <div>
              <span className={styles.kicker}>Módulo 2 · Atividade 8</span>
              <h1>Continue de onde parou</h1>
            </div>
            <span className={styles.lastSession}>Última sessão: hoje, 19:42</span>
          </section>

          <section className={styles.focusGrid} aria-label="Próxima atividade">
            <article className={styles.practiceCard}>
              <div className={styles.practiceHeader}>
                <div>
                  <span className={styles.statusLabel}>
                    <i aria-hidden="true" />
                    Em andamento
                  </span>
                  <h2>Funções com retorno</h2>
                </div>
                <span className={styles.difficulty}>JavaScript</span>
              </div>

              <p className={styles.practiceDescription}>
                Complete a função de desconto em <code>desconto.js</code> e retome no editor.
              </p>

              <div className={styles.exercisePreview}>
                <div className={styles.editorHeader}>
                  <span>desconto.js</span>
                  <span>Sandbox isolado</span>
                </div>
                <pre aria-label="Código inicial da atividade">
                  <code>
                    <span className={styles.codeLine}>
                      <em className={styles.lineNum}>1</em>
                      <span>function</span> calcularDesconto(valor, percentual) {'{'}
                    </span>
                    <span className={styles.codeLine}>
                      <em className={styles.lineNum}>2</em>
                      {'  '}
                      <em className={styles.codeComment}>{'// complete a função'}</em>
                    </span>
                    <span className={styles.codeLine}>
                      <em className={styles.lineNum}>3</em>
                      {'}'}
                    </span>
                  </code>
                </pre>
              </div>

              <div className={styles.practiceFooter}>
                <div>
                  <span>Próximo passo · desconto.js</span>
                  <strong>Retorne o valor com desconto</strong>
                </div>
                <Link
                  className={styles.primaryAction}
                  href="/ide"
                  aria-label="Continuar atividade desconto.js no editor (requer login)"
                >
                  Continuar
                  <Icon name="arrow" className={styles.arrowShift} />
                </Link>
              </div>
            </article>

            <aside className={styles.progressRail} aria-label="Progresso da trilha">
              <div className={styles.railHeader}>
                <span>Sua trilha</span>
                <strong>8/12</strong>
              </div>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="Progresso da trilha de JavaScript"
                aria-valuemin={0}
                aria-valuemax={12}
                aria-valuenow={8}
                aria-valuetext="8 de 12 atividades concluídas"
              >
                <span style={{ '--bar-scale': '0.6667' } as CSSProperties} />
              </div>
              <ol className={styles.trackSteps}>
                <li className={styles.trackDone}>
                  <span className={styles.trackMark}><Icon name="check" /></span>
                  <div><strong>Variáveis e operadores</strong><span>Concluído</span></div>
                </li>
                <li className={styles.trackDone}>
                  <span className={styles.trackMark}><Icon name="check" /></span>
                  <div><strong>Condições</strong><span>Concluído</span></div>
                </li>
                <li className={styles.trackCurrent}>
                  <span className={styles.trackMark}>8</span>
                  <div><strong>Funções</strong><span>Em andamento</span></div>
                </li>
                <li>
                  <span className={styles.trackMark}>9</span>
                  <div><strong>Escopo e reutilização</strong><span>Próximo módulo</span></div>
                </li>
              </ol>
            </aside>
          </section>

          <section id="evolucao" className={styles.evolutionSection} tabIndex={-1}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.kicker}>Sua evolução</span>
                <h2>Progresso da semana</h2>
              </div>
              <span className={styles.sectionMeta}>Dados fictícios desta prévia</span>
            </div>

            <div className={styles.evolutionGrid}>
              <SkillsCard filter={skillFilter} onFilterChange={setSkillFilter} />

              <div className={styles.evolutionRight}>
                <article className={styles.rankingCard}>
                  <div className={styles.rankingHeader}>
                    <div>
                      <span>Ranking de XP</span>
                      <strong>Liga Prata · #{userRankPos}</strong>
                    </div>
                    <div className={styles.rankingBadge}>
                      <Image src="/badges/silver.svg" alt="Insígnia Liga Prata" width={40} height={40} />
                    </div>
                  </div>
                  <ol className={styles.rankingList}>
                    {rankingEntries.map((entry, idx) => {
                      const pos = idx + 1;
                      const medalClass =
                        pos === 1 ? styles.rankGold : pos === 2 ? styles.rankSilver : '';
                      return (
                        <li
                          key={entry.name}
                          className={`${entry.isUser ? styles.rankingUser : ''} ${medalClass}`}
                        >
                          {entry.isUser ? (
                            <span className={styles.rankingAvatar}>
                              <Image src="/images/student-avatar.jpg" alt="" width={24} height={24} />
                            </span>
                          ) : pos <= 2 ? (
                            <span className={styles.medal}><Icon name="medal" /></span>
                          ) : (
                            <span className={styles.rankNumber}>{pos}</span>
                          )}
                          <strong>{entry.name}</strong>
                          <b>{entry.xp.toLocaleString('pt-BR')} XP</b>
                        </li>
                      );
                    })}
                  </ol>
                  <span className={styles.rankingNote}>
                    {xpToNext > 0
                      ? `Faltam ${xpToNext} XP para alcançar o ${userRankPos - 1}º lugar`
                      : 'Você assumiu a liderança da Liga Prata nesta prévia!'}
                  </span>
                </article>

                <article className={styles.weekCard}>
                  <div className={styles.weekHeader}>
                    <div>
                      <span>Esta semana</span>
                      <strong>{practicedDays} dias praticados</strong>
                    </div>
                    <div className={styles.weekStreak}>
                      <Icon name="flame" />
                      <span>{streakDays} dias</span>
                    </div>
                  </div>
                  <div className={styles.weekGoal}>
                    <span>Meta semanal</span>
                    <strong>{practicedDays} de 5 dias</strong>
                  </div>
                  <div
                    className={styles.weekProgress}
                    role="progressbar"
                    aria-label="Meta semanal"
                    aria-valuemin={0}
                    aria-valuemax={5}
                    aria-valuenow={practicedDays}
                    aria-valuetext={`${practicedDays} de 5 dias praticados`}
                  >
                    <span style={{ '--bar-scale': practicedDays / 5 } as CSSProperties} />
                  </div>
                  <div className={styles.weekDays} aria-label="Atividade dos dias da semana">
                    {[
                      ['Seg', true],
                      ['Ter', true],
                      ['Qua', true],
                      ['Qui', simulatedSubmission],
                      ['Sex', false],
                      ['Sáb', false],
                      ['Dom', false],
                    ].map(([day, active]) => (
                      <div key={String(day)} className={active ? styles.weekDayDone : styles.weekDay}>
                        <span>{day}</span>
                        <i>{active ? <Icon name="check" /> : ''}</i>
                      </div>
                    ))}
                  </div>
                  <div className={styles.weekCheckinRow}>
                    <button
                      type="button"
                      className={`${styles.checkinBtn} ${simulatedSubmission ? styles.checkinBtnDone : ''}`}
                      onClick={toggleSimulatedSubmission}
                    >
                      {simulatedSubmission
                        ? 'Envio no sandbox simulado (+80 XP)'
                        : 'Simular envio no sandbox (+80 XP)'}
                    </button>
                  </div>
                  <div className={styles.weekTotals}>
                    <div><span>Envios concluídos</span><strong>{simulatedSubmission ? 5 : 4}</strong></div>
                    <div><span>XP ilustrativo</span><strong>{xp.toLocaleString('pt-BR')}</strong></div>
                  </div>
                </article>
              </div>
            </div>
          </section>

          <section id="trilha" className={styles.blockSection} tabIndex={-1}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.kicker}>Minha trilha</span>
                <h2>Fundamentos de JavaScript</h2>
              </div>
              <span className={styles.sectionMeta}>Módulo 2 de 4</span>
            </div>

            <div className={styles.trackSurface}>
              <aside className={styles.trackSummary}>
                <span>Progresso da trilha</span>
                <strong>8 / 12</strong>
                <div
                  className={styles.trackSummaryProgress}
                  role="progressbar"
                  aria-label="Progresso da trilha"
                  aria-valuemin={0}
                  aria-valuemax={12}
                  aria-valuenow={8}
                  aria-valuetext="8 de 12 atividades concluídas"
                >
                  <span style={{ '--bar-scale': '0.6667' } as CSSProperties} />
                </div>
                <small>4 atividades até concluir o módulo</small>
              </aside>

              <div className={styles.trackModules}>
                <article className={styles.moduleDone}>
                  <span className={styles.moduleStateDone}><Icon name="check" /></span>
                  <div><strong>Módulo 1</strong><span>Fundamentos e sintaxe</span></div>
                  <small>Concluído</small>
                </article>
                <article className={styles.moduleCurrent}>
                  <span className={styles.moduleStateCurrent}>02</span>
                  <div><strong>Módulo 2</strong><span>Funções e escopo</span></div>
                  <small>Em andamento</small>
                </article>
                <article className={styles.moduleNext}>
                  <span className={styles.moduleStateNext}>03</span>
                  <div><strong>Módulo 3</strong><span>DOM e interatividade</span></div>
                  <small>Próximo</small>
                </article>
                <article className={styles.moduleLocked}>
                  <span className={styles.moduleStateLocked}>04</span>
                  <div><strong>Módulo 4</strong><span>Projetos guiados</span></div>
                  <small>Bloqueado</small>
                </article>
              </div>
            </div>
          </section>

          <section id="torre" className={styles.blockSection} tabIndex={-1}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.kicker}>Modo desafio</span>
                <h2>Torre de Desafios</h2>
              </div>
              <span className={styles.sectionMeta}>Andar 01 · Divisão Iniciante</span>
            </div>
            <MinimalTowerPanel />
          </section>

          <section id="revisao" className={styles.blockSection} tabIndex={-1}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.kicker}>Memória e prática</span>
                <h2>Revisão espaçada e envios</h2>
              </div>
              <span className={styles.sectionMeta}>Prévia local · registros ilustrativos</span>
            </div>

            <div className={styles.reviewGrid}>
              <button
                type="button"
                className={styles.reviewCard}
                onClick={() => openTutor(REVIEW_TUTOR_CONTEXT)}
              >
                <div className={styles.reviewCardTop}>
                  <span className={styles.reviewIconBox}>
                    <Icon name="sparkles" />
                  </span>
                  <span className={styles.reviewTag}>Pendente há 3 dias</span>
                </div>
                <div className={styles.reviewCardBody}>
                  <strong>Desconto progressivo</strong>
                  <p>Reforço após 3 dias para consolidar condições encadeadas com else if.</p>
                </div>
                <span className={styles.reviewCardFoot}>
                  Revisar com a Lumi
                  <Icon name="arrow" className={styles.arrowShift} />
                </span>
              </button>

              <Link
                href="/ide"
                className={styles.reviewCard}
                aria-label="Abrir mediaNotas.js no editor (requer login)"
              >
                <div className={styles.reviewCardTop}>
                  <span className={styles.reviewIconBox}>
                    <Icon name="code" />
                  </span>
                  <span className={`${styles.reviewTag} ${styles.reviewTagSuccess}`}>
                    Último envio · 3/3 testes
                  </span>
                </div>
                <div className={styles.reviewCardBody}>
                  <strong>mediaNotas.js · Envio salvo</strong>
                  <p>Commit no Gitea + execução aprovada no sandbox isolado (+40 XP ilustrativos).</p>
                </div>
                <span className={styles.reviewCardFoot}>
                  Abrir no editor
                  <Icon name="arrow" className={styles.arrowShift} />
                </span>
              </Link>

              <div className={`${styles.reviewCard} ${styles.reviewCardStatic}`}>
                <div className={styles.reviewCardTop}>
                  <span className={styles.reviewIconBox}>
                    <Icon name="calendar" />
                  </span>
                  <span className={styles.reviewTag}>Próxima revisão · em 2 dias</span>
                </div>
                <div className={styles.reviewCardBody}>
                  <strong>Variáveis e operadores</strong>
                  <p>Agendada após 2 acertos seguidos para fixar retenção (86%).</p>
                </div>
                <span className={styles.reviewCardFootMuted}>Ciclo espaçado ativo</span>
              </div>
            </div>
          </section>

          <footer className={styles.footer}>
            <span>Nexus Code</span>
            <span>Prévia local · nenhuma alteração é salva</span>
          </footer>
        </main>
      </div>

      <TutorDrawer
        open={tutorOpen}
        context={tutorContext}
        onClose={closeTutor}
        inputRef={tutorInputRef}
      />

      <CommandPalette
        open={cmdOpen}
        actions={commandActions}
        onClose={closeCmd}
        inputRef={cmdInputRef}
      />
    </div>
  );
}
