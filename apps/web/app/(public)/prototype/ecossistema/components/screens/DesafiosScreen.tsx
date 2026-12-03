'use client';

import Image from 'next/image';
import { useState, type CSSProperties } from 'react';
import { CHALLENGES_DATA, PROJECTS_DATA, type ChallengeItem, type GuidedProjectItem } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { ProtoIcon, type ProtoIconName } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';
import { IdeScreen } from './IdeScreen';
import { ProjetosScreen } from './ProjetosScreen';

function langIcon(language: ChallengeItem['language']): ProtoIconName {
  if (language === 'HTML/CSS') return 'layers';
  if (language === 'TypeScript') return 'terminal';
  if (language === 'Python') return 'sparkles';
  if (language === 'SQL') return 'database';
  return 'code';
}

function difficultyBadgeClass(difficulty: ChallengeItem['difficulty']): string {
  if (difficulty === 'Inicial') return styles.badgeSuccess;
  if (difficulty === 'Iniciante') return styles.badgeInfo;
  if (difficulty === 'Intermediário') return styles.badgeWarning;
  return styles.badgePurple;
}

export function DesafiosScreen(props: ScreenComponentProps) {
  const { sharedState, onUpdateSharedState } = props;
  const [practiceTab, setPracticeTab] = useState<'desafios' | 'projetos'>('desafios');
  const [searchQuery, setSearchQuery] = useState('');
  const [challengeLang, setChallengeLang] = useState('Todas');
  const [challengeDiff, setChallengeDiff] = useState('Todas');
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeItem | null>(null);
  const [stage, setStage] = useState<'catalog' | 'brief' | 'sandbox'>('catalog');

  const openBriefing = (ch: ChallengeItem) => {
    setSelectedChallenge(ch);
    onUpdateSharedState({
      activeExerciseId: ch.id === 'c2' ? 'duplicados' : 'aplicar-taxa',
      activeIdeTitle: ch.title,
    });
    setStage('brief');
  };

  const openProjectInSandbox = (proj: GuidedProjectItem) => {
    setSelectedChallenge(null);
    onUpdateSharedState({
      activeExerciseId: proj.id === 'cli-financeiro' ? 'cli-financeiro' : 'aplicar-taxa',
      activeIdeTitle: `Projeto · ${proj.title}`,
    });
    setStage('sandbox');
  };

  if (stage === 'sandbox') {
    return (
      <div className={styles.stack}>
        <div className={`${styles.surfaceCard} ${styles.rowBetween}`}>
          <div className={styles.rowWrap}>
            {selectedChallenge && (
              <button type="button" className={styles.btnSecondary} onClick={() => setStage('brief')}>
                ← Voltar aos detalhes
              </button>
            )}
            <button type="button" className={styles.btnSecondary} onClick={() => setStage('catalog')}>
              {practiceTab === 'projetos' ? '← Voltar aos projetos' : 'Catálogo'}
            </button>
          </div>
          <span className={styles.metaText}>{sharedState.activeIdeTitle}</span>
        </div>
        <IdeScreen {...props} />
      </div>
    );
  }

  if (stage === 'brief' && selectedChallenge) {
    const isSolved = selectedChallenge.status === 'solved' || (sharedState.ideSolved && selectedChallenge.id === 'c1');

    return (
      <div className={styles.stack}>
        <div className={`${styles.surfaceCard} ${styles.rowBetween}`}>
          <button type="button" className={styles.btnSecondary} onClick={() => setStage('catalog')}>
            ← Voltar para Desafios Práticos
          </button>
          <div className={styles.rowWrap}>
            <span className={styles.badgeNeutral}>
              <ProtoIcon name={langIcon(selectedChallenge.language)} size={11} />
              {selectedChallenge.language} · {selectedChallenge.topic}
            </span>
            <span className={difficultyBadgeClass(selectedChallenge.difficulty)}>{selectedChallenge.difficulty}</span>
            <span className={styles.badgePurple}>
              <ProtoIcon name="sparkles" size={11} />+{selectedChallenge.xp} XP
            </span>
          </div>
        </div>

        <section className={`${styles.surfaceCard} ${styles.briefingGrid}`}>
          <div className={styles.stack}>
            <div className={styles.stackSm}>
              <span className={styles.kicker}>Briefing do desafio · Pré-execução</span>
              <h2 className={styles.pageTitle}>{selectedChallenge.title}</h2>
              <p className={styles.bodyText}>{selectedChallenge.scenario}</p>
            </div>

            <div className={styles.wellBox}>
              <div className={styles.rowWrap} style={{ marginBottom: 10 }}>
                <span className={styles.metricIconBox} style={{ width: 24, height: 24 }}>
                  <ProtoIcon name="book" size={12} />
                </span>
                <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>Resumo completo do projeto</strong>
              </div>
              <div className={styles.stackSm}>
                {selectedChallenge.fullBriefing.split('\n\n').map((paragraph) => (
                  <p key={paragraph} className={styles.bodyText}>
                    {paragraph}
                  </p>
                ))}
              </div>
              <div className={styles.chipRow} style={{ marginTop: 12 }}>
                {selectedChallenge.stackTags.map((tag) => (
                  <span key={tag} className={styles.badgeNeutral}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className={styles.wellBox}>
              <div className={styles.rowWrap} style={{ marginBottom: 10 }}>
                <span className={styles.metricIconBox} style={{ width: 24, height: 24 }}>
                  <ProtoIcon name="terminal" size={12} />
                </span>
                <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>Entregáveis esperados</strong>
              </div>
              <ul className={styles.briefingChecklist}>
                {selectedChallenge.deliverables.map((item) => (
                  <li key={item} className={styles.briefingCheckItem}>
                    <span className={styles.briefingCheckIcon} aria-hidden="true">
                      <ProtoIcon name="code" size={13} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.wellBox}>
              <div className={styles.rowWrap} style={{ marginBottom: 10 }}>
                <span className={`${styles.metricIconBox} ${styles.metricIconAmber}`} style={{ width: 24, height: 24 }}>
                  <ProtoIcon name="flame" size={12} />
                </span>
                <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>Cuidados e boas práticas</strong>
              </div>
              <ul className={styles.briefingChecklist}>
                {selectedChallenge.pitfalls.map((item) => (
                  <li key={item} className={styles.briefingCheckItem}>
                    <span className={styles.briefingCheckIcon} aria-hidden="true">
                      <ProtoIcon name="compass" size={13} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.stack}>
            <div className={styles.stackSm}>
              <strong style={{ fontSize: 13, color: 'var(--text)' }}>Prévia real do projeto em produção</strong>
              <div className={styles.briefingPreviewFrame}>
                <Image
                  src={selectedChallenge.previewImageSrc}
                  alt={`Prévia visual do projeto ${selectedChallenge.title}`}
                  width={960}
                  height={540}
                  unoptimized
                  priority
                />
              </div>
              <p className={styles.metaText}>{selectedChallenge.previewCaption}</p>
            </div>

            <div className={styles.metricStrip} style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', paddingTop: 0, borderTop: 'none' }}>
              <div className={styles.metricItem}>
                <span className={styles.metricIconBox}>
                  <ProtoIcon name="terminal" size={14} />
                </span>
                <div>
                  <div className={styles.metricValue}>
                    {selectedChallenge.visibleTests}+{selectedChallenge.hiddenTests}
                  </div>
                  <div className={styles.metaText}>Casos de teste</div>
                </div>
              </div>

              <div className={styles.metricItem}>
                <span className={`${styles.metricIconBox} ${styles.metricIconAmber}`}>
                  <ProtoIcon name="clock" size={14} />
                </span>
                <div>
                  <div className={styles.metricValue}>{selectedChallenge.estimatedMinutes} min</div>
                  <div className={styles.metaText}>Tempo estimado</div>
                </div>
              </div>

              <div className={styles.metricItem}>
                <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
                  <ProtoIcon name="check" size={14} />
                </span>
                <div>
                  <div className={styles.metricValue}>{selectedChallenge.acceptancePct}%</div>
                  <div className={styles.metaText}>Taxa de aprovação</div>
                </div>
              </div>
            </div>

            <div className={styles.wellBox}>
              <div className={styles.rowBetween}>
                <strong style={{ fontSize: 13, color: 'var(--text)' }}>Ambiente isolado Piston</strong>
                <span className={styles.badgeNeutral}>Sem acesso à rede</span>
              </div>
              <p className={styles.metaText} style={{ marginTop: 6 }}>
                Ao iniciar, você terá acesso à aba Conceito, casos de teste visíveis e dicas socráticas da Tutora Lumi.
              </p>
            </div>

            <button type="button" className={styles.btnPrimary} onClick={() => setStage('sandbox')}>
              <ProtoIcon name="play" size={14} />
              <span>{isSolved ? 'Revisar código no Sandbox' : 'Iniciar desafio agora'}</span>
            </button>

            <div className={styles.wellBox}>
              <div className={styles.rowBetween} style={{ marginBottom: 10 }}>
                <div className={styles.rowWrap}>
                  <span className={styles.metricIconBox} style={{ width: 24, height: 24 }}>
                    <ProtoIcon name="layers" size={12} />
                  </span>
                  <strong style={{ fontSize: 13, color: 'var(--text)' }}>Requisitos para desenvolver</strong>
                </div>
                <span className={styles.metaText}>Conhecimentos necessários</span>
              </div>
              <ul className={styles.briefingChecklist}>
                {selectedChallenge.requirements.map((req) => (
                  <li key={req.title} className={styles.briefingCheckItem}>
                    <span className={styles.briefingCheckIcon} aria-hidden="true">
                      <ProtoIcon name={req.icon} size={13} />
                    </span>
                    <div>
                      <strong style={{ fontSize: 13, color: 'var(--text)' }}>{req.title}:</strong>{' '}
                      <span className={styles.metaText} style={{ fontSize: 12.5 }}>{req.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.wellBox}>
              <div className={styles.rowBetween} style={{ marginBottom: 10 }}>
                <div className={styles.rowWrap}>
                  <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`} style={{ width: 24, height: 24 }}>
                    <ProtoIcon name="check" size={12} />
                  </span>
                  <strong style={{ fontSize: 13, color: 'var(--text)' }}>Critérios de aceitação no Sandbox</strong>
                </div>
                <span className={styles.metaText}>Validados automaticamente</span>
              </div>
              <ul className={styles.briefingChecklist}>
                {selectedChallenge.acceptanceCriteria.map((item) => (
                  <li key={item} className={styles.briefingCheckItem}>
                    <span className={`${styles.briefingCheckIcon} ${styles.briefingCheckIconGreen}`} aria-hidden="true">
                      <ProtoIcon name="check" size={13} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>
    );
  }

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = CHALLENGES_DATA.filter((item) => {
    const langOk = challengeLang === 'Todas' || item.language === challengeLang;
    const diffOk = challengeDiff === 'Todas' || item.difficulty === challengeDiff;
    const queryOk =
      !normalizedQuery ||
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.topic.toLowerCase().includes(normalizedQuery) ||
      item.language.toLowerCase().includes(normalizedQuery);
    return langOk && diffOk && queryOk;
  });

  const solvedCount = CHALLENGES_DATA.filter(
    (c) => c.status === 'solved' || (sharedState.ideSolved && c.id === 'c1'),
  ).length;
  const earnedXp = CHALLENGES_DATA.reduce(
    (acc, c) => acc + (c.status === 'solved' || (sharedState.ideSolved && c.id === 'c1') ? c.xp : 0),
    0,
  );
  const totalXp = CHALLENGES_DATA.reduce((acc, c) => acc + c.xp, 0);

  return (
    <div className={styles.stack}>
      <div className={`${styles.surfaceCard} ${styles.rowBetween}`}>
        <div className={styles.chipRow} role="tablist" aria-label="Modo de prática">
          <button
            type="button"
            role="tab"
            aria-selected={practiceTab === 'desafios'}
            className={`${styles.chip} ${practiceTab === 'desafios' ? styles.chipActive : ''}`}
            onClick={() => setPracticeTab('desafios')}
          >
            <ProtoIcon name="terminal" size={13} />
            <span>Desafios Práticos ({CHALLENGES_DATA.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={practiceTab === 'projetos'}
            className={`${styles.chip} ${practiceTab === 'projetos' ? styles.chipActive : ''}`}
            onClick={() => setPracticeTab('projetos')}
          >
            <ProtoIcon name="layers" size={13} />
            <span>Projetos com Repositório · Gitea ({PROJECTS_DATA.length})</span>
          </button>
        </div>
        <span className={styles.metaText}>
          {practiceTab === 'desafios'
            ? 'Projetos completos em sessão única no Sandbox'
            : 'Entregas em múltiplas etapas no Gitea'}
        </span>
      </div>

      {practiceTab === 'projetos' ? (
        <ProjetosScreen {...props} onStartProject={openProjectInSandbox} />
      ) : (
        <>
          <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.stackSm} style={{ gap: 2 }}>
            <span className={styles.kicker}>Prática isolada · Casos visíveis e ocultos</span>
            <h2 className={styles.cardHeading}>Banco de desafios práticos</h2>
          </div>
          <button
            type="button"
            className={styles.btnPrimary}
            onClick={() => openBriefing(CHALLENGES_DATA[0])}
          >
            <ProtoIcon name="play" size={13} />
            <span>Continuar: {CHALLENGES_DATA[0].title}</span>
          </button>
        </div>

        <div className={styles.metricStrip} aria-label="Resumo dos desafios">
          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
              <ProtoIcon name="check" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>
                {solvedCount}/{CHALLENGES_DATA.length}
              </div>
              <div className={styles.metaText}>Desafios resolvidos</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={styles.metricIconBox}>
              <ProtoIcon name="trophy" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>{earnedXp} XP</div>
              <div className={styles.metaText}>de {totalXp} XP disponíveis</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconGreen}`}>
              <ProtoIcon name="terminal" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>92%</div>
              <div className={styles.metaText}>Aprovação em testes</div>
            </div>
          </div>

          <div className={styles.metricItem}>
            <span className={`${styles.metricIconBox} ${styles.metricIconAmber}`}>
              <ProtoIcon name="flame" size={14} />
            </span>
            <div>
              <div className={styles.metricValue}>Piston</div>
              <div className={styles.metaText}>Sandbox sem rede</div>
            </div>
          </div>
        </div>
      </section>

      <section className={`${styles.surfaceCard} ${styles.stackSm}`}>
        <div className={styles.rowBetween}>
          <div className={styles.searchField}>
            <span className={styles.searchIcon} aria-hidden="true">
              <ProtoIcon name="search" size={14} />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por título, linguagem ou tópico..."
              aria-label="Buscar desafio"
              className={styles.searchInput}
            />
          </div>

          <div className={styles.viewToggle} role="group" aria-label="Modo de visualização">
            <button
              type="button"
              aria-pressed={viewMode === 'cards'}
              className={`${styles.viewToggleBtn} ${viewMode === 'cards' ? styles.viewToggleBtnActive : ''}`}
              onClick={() => setViewMode('cards')}
            >
              <ProtoIcon name="layers" size={13} />
              <span>Cards</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              className={`${styles.viewToggleBtn} ${viewMode === 'list' ? styles.viewToggleBtnActive : ''}`}
              onClick={() => setViewMode('list')}
            >
              <ProtoIcon name="terminal" size={13} />
              <span>Lista</span>
            </button>
          </div>
        </div>

        <div className={styles.rowBetween}>
          <div className={styles.chipRow} role="group" aria-label="Linguagem do desafio">
            {['Todas', 'HTML/CSS', 'JavaScript', 'TypeScript', 'Python', 'SQL'].map((lang) => (
              <button
                key={lang}
                type="button"
                aria-pressed={challengeLang === lang}
                className={`${styles.chip} ${challengeLang === lang ? styles.chipActive : ''}`}
                onClick={() => setChallengeLang(lang)}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className={styles.chipRow} role="group" aria-label="Dificuldade do desafio">
            {['Todas', 'Inicial', 'Iniciante', 'Intermediário', 'Avançado'].map((diff) => (
              <button
                key={diff}
                type="button"
                aria-pressed={challengeDiff === diff}
                className={`${styles.chip} ${challengeDiff === diff ? styles.chipActive : ''}`}
                onClick={() => setChallengeDiff(diff)}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <span className={styles.metaText}>
          {filtered.length} de {CHALLENGES_DATA.length} desafios · cada envio valida casos visíveis e ocultos
        </span>
      </section>

      {filtered.length === 0 ? (
        <div className={`${styles.surfaceCard} ${styles.rowBetween}`}>
          <p className={styles.mutedText}>Nenhum desafio encontrado para os filtros aplicados.</p>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => {
              setSearchQuery('');
              setChallengeLang('Todas');
              setChallengeDiff('Todas');
            }}
          >
            Limpar filtros
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        <div key={`cards-${challengeLang}-${challengeDiff}-${normalizedQuery}`} className={styles.courseGrid}>
          {filtered.map((ch, idx) => {
            const effectiveStatus = sharedState.ideSolved && ch.id === 'c1' ? 'solved' : ch.status;

            return (
              <article
                key={ch.id}
                className={`${styles.courseCard} ${styles.staggerItem}`}
                style={{ '--stagger-index': idx } as CSSProperties}
              >
                <div className={styles.courseCover}>
                  <Image
                    src={ch.coverSrc}
                    alt={`Prévia visual do desafio ${ch.title}`}
                    width={600}
                    height={210}
                    unoptimized
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div className={styles.courseCoverFade} />
                  {(effectiveStatus === 'solved' || effectiveStatus === 'draft') && (
                    <span className={styles.challengeCoverBadgeLeft}>
                      {effectiveStatus === 'solved' ? (
                        <span className={styles.badgeSuccess}>
                          <ProtoIcon name="check" size={11} /> Resolvido
                        </span>
                      ) : (
                        <span className={styles.badgeWarning}>Rascunho</span>
                      )}
                    </span>
                  )}
                  <span className={styles.courseCoverBadge}>
                    <ProtoIcon name={langIcon(ch.language)} size={11} />
                    <span>{ch.language}</span>
                  </span>
                </div>

                <div className={styles.courseBody}>
                  <div className={styles.rowBetween}>
                    <span className={styles.metaText}>{ch.topic}</span>
                    <span className={difficultyBadgeClass(ch.difficulty)}>{ch.difficulty}</span>
                  </div>

                  <h3 className={styles.courseTitle}>{ch.title}</h3>
                  <p className={styles.courseSummary}>{ch.summary}</p>

                  <div className={styles.chipRow}>
                    {ch.stackTags.map((tag) => (
                      <span key={tag} className={styles.badgeNeutral}>
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className={styles.courseMetaRow}>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="terminal" size={11} />
                      {ch.visibleTests}+{ch.hiddenTests} testes
                    </span>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="clock" size={11} />
                      {ch.estimatedMinutes} min
                    </span>
                    <span className={styles.courseMetaItem}>
                      <ProtoIcon name="check" size={11} />
                      {ch.acceptancePct}%
                    </span>
                  </div>
                </div>

                <div className={styles.courseFooter}>
                  <span className={styles.badgePurple}>
                    <ProtoIcon name="sparkles" size={11} />+{ch.xp} XP
                  </span>
                  <button
                    type="button"
                    className={effectiveStatus === 'solved' ? styles.btnSecondary : styles.btnPrimary}
                    onClick={() => openBriefing(ch)}
                  >
                    <span>{effectiveStatus === 'solved' ? 'Revisar' : 'Resolver'}</span>
                    <ProtoIcon name="arrowRight" size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div key={`list-${challengeLang}-${challengeDiff}-${normalizedQuery}`} className={`${styles.surfaceCard} ${styles.stackSm}`}>
          {filtered.map((ch, idx) => {
            const effectiveStatus = sharedState.ideSolved && ch.id === 'c1' ? 'solved' : ch.status;
            const iconClass =
              effectiveStatus === 'solved'
                ? `${styles.activityIconBox} ${styles.activityIconDone}`
                : effectiveStatus === 'draft'
                  ? `${styles.activityIconBox} ${styles.activityIconCurrent}`
                  : styles.activityIconBox;

            return (
              <div
                key={ch.id}
                className={`${styles.challengeListRow} ${styles.staggerItem}`}
                style={{ '--stagger-index': idx } as CSSProperties}
              >
                <span className={iconClass} aria-hidden="true">
                  <ProtoIcon name={effectiveStatus === 'solved' ? 'check' : langIcon(ch.language)} size={13} />
                </span>

                <div className={styles.stackSm} style={{ gap: 2, minWidth: 0 }}>
                  <strong style={{ fontSize: 13.5, color: 'var(--text)' }}>{ch.title}</strong>
                  <span className={styles.metaText}>
                    {ch.topic} · {ch.visibleTests}+{ch.hiddenTests} testes · {ch.acceptancePct}% aprovação
                  </span>
                </div>

                <span className={`${styles.badgeNeutral} ${styles.challengeListMetaHide}`}>{ch.language}</span>
                <span className={`${difficultyBadgeClass(ch.difficulty)} ${styles.challengeListMetaHide}`}>{ch.difficulty}</span>
                <span className={`${styles.courseMetaItem} ${styles.challengeListMetaHide}`}>
                  <ProtoIcon name="sparkles" size={11} />+{ch.xp} XP
                </span>

                <button
                  type="button"
                  className={effectiveStatus === 'solved' ? styles.btnSecondary : styles.btnPrimary}
                  onClick={() => openBriefing(ch)}
                >
                  {effectiveStatus === 'solved' ? 'Revisar' : 'Resolver'}
                </button>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
