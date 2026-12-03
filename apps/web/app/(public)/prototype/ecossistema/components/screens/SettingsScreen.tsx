'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import styles from '../../ecosystem.module.css';
import type { ScreenComponentProps } from '../shared/ScreenProps';

type SettingsTabId = 'conta' | 'lumi' | 'editor' | 'git' | 'a11y' | 'lgpd';

const SETTINGS_TABS: { id: SettingsTabId; label: string }[] = [
  { id: 'conta', label: 'Conta e perfil' },
  { id: 'lumi', label: 'Preferências da Lumi' },
  { id: 'editor', label: 'Editor e Sandbox' },
  { id: 'git', label: 'Repositórios Git' },
  { id: 'a11y', label: 'Acessibilidade' },
  { id: 'lgpd', label: 'Privacidade e LGPD' },
];

export function SettingsScreen({
  sharedState,
  onUpdateSharedState,
  reducedMotion,
  onToggleReducedMotion,
  onAnnounce,
}: ScreenComponentProps) {
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>('conta');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lgpdExportMessage, setLgpdExportMessage] = useState('');

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % SETTINGS_TABS.length
        : (idx - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length;
    setSettingsTab(SETTINGS_TABS[nextIdx].id);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <div className={styles.stack}>
      <div className={styles.surfaceCard}>
        <div className={styles.chipRow} role="tablist" aria-label="Seções de configuração">
          {SETTINGS_TABS.map((tab, idx) => {
            const isSelected = settingsTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                className={`${styles.chip} ${isSelected ? styles.chipActive : ''}`}
                onClick={() => setSettingsTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <section
        key={settingsTab}
        id={`panel-${settingsTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${settingsTab}`}
        className={`${styles.surfaceCard} ${styles.stackSm} ${styles.fadeInPanel}`}
      >
        {settingsTab === 'conta' && (
          <>
            <h2 className={styles.cardHeading}>Conta e perfil</h2>
            <p className={styles.bodyText}>
              Sua sessão é mantida em cookies protegidos do navegador e você controla se seu portfólio fica privado ou compartilhável.
            </p>
            <div className={`${styles.wellBox} ${styles.rowBetween}`}>
              <span style={{ fontSize: 13 }}>Conta conectada: <strong className={styles.mono}>alexandre@exemplo.dev</strong></span>
              <span className={styles.badgeSuccess}>Sessão protegida</span>
            </div>
          </>
        )}
        {settingsTab === 'lumi' && (
          <>
            <h2 className={styles.cardHeading}>Preferências da Tutora Lumi</h2>
            <p className={styles.bodyText}>
              Escolha o nível inicial das dicas socráticas e sua meta diária de revisão espaçada. A Lumi sempre informa quando a resposta veio do modelo ou do guia local.
            </p>
            <div className={styles.stackSm}>
              <span className={styles.mutedText}>Nível inicial de pista (aplicado na IDE e no drawer):</span>
              <div className={styles.chipRow}>
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={sharedState.defaultHintLevel === lvl}
                    className={`${styles.chip} ${sharedState.defaultHintLevel === lvl ? styles.chipActive : ''}`}
                    onClick={() => onUpdateSharedState({ defaultHintLevel: lvl })}
                  >
                    Nível {lvl}
                  </button>
                ))}
              </div>
              <span className={styles.mutedText}>Meta diária de revisão:</span>
              <div className={styles.chipRow}>
                {[3, 5, 10].map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={sharedState.dailyReviewGoal === goal}
                    className={`${styles.chip} ${sharedState.dailyReviewGoal === goal ? styles.chipActive : ''}`}
                    onClick={() => onUpdateSharedState({ dailyReviewGoal: goal })}
                  >
                    {goal} cartões/dia
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {settingsTab === 'editor' && (
          <>
            <h2 className={styles.cardHeading}>Editor e Sandbox</h2>
            <p className={styles.bodyText}>
              Seu código roda em ambiente isolado sem acesso à rede externa. Ajuste o tamanho da fonte aplicado diretamente na IDE:
            </p>
            <div className={styles.chipRow}>
              {[13, 14, 16].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={sharedState.editorFontSize === sz}
                  className={`${styles.chip} ${sharedState.editorFontSize === sz ? styles.chipActive : ''}`}
                  onClick={() => onUpdateSharedState({ editorFontSize: sz })}
                >
                  Fonte {sz}px
                </button>
              ))}
            </div>
          </>
        )}
        {settingsTab === 'git' && (
          <>
            <h2 className={styles.cardHeading}>Repositórios Git</h2>
            <p className={styles.bodyText}>
              Seus projetos guiados são sincronizados automaticamente a cada push validado por assinatura no servidor.
            </p>
            <div className={styles.wellBox}>
              <span className={styles.mono} style={{ fontSize: 13 }}>Repositório ativo: alexandre/cli-financeiro</span>
            </div>
          </>
        )}
        {settingsTab === 'a11y' && (
          <>
            <h2 className={styles.cardHeading}>Acessibilidade</h2>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => {
                  const next = e.target.checked;
                  onToggleReducedMotion(next);
                  onAnnounce(next ? 'Movimento reduzido preferido ativado.' : 'Movimento padrão restaurado.');
                }}
              />
              <span>Reduzir animações 3D/2D na Torre de Desafios e transições</span>
            </label>
          </>
        )}
        {settingsTab === 'lgpd' && (
          <>
            <h2 className={styles.cardHeading}>Privacidade e LGPD</h2>
            <p className={styles.bodyText}>
              Exporte seus dados cadastrais, progresso e códigos submetidos em JSON (sem tokens de sessão) ou solicite a exclusão completa da sua conta e repositórios vinculados.
            </p>
            <div className={styles.rowWrap}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => setLgpdExportMessage('Pacote JSON LGPD preparado (prévia sem tokens de sessão ou segredos).')}
              >
                Exportar meus dados (JSON)
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  className={styles.btnDanger}
                  onClick={() => setConfirmDelete(true)}
                >
                  Solicitar exclusão de conta
                </button>
              ) : (
                <div className={styles.rowWrap}>
                  <button
                    type="button"
                    className={styles.btnDanger}
                    onClick={() => {
                      setConfirmDelete(false);
                      setLgpdExportMessage('Exclusão agendada: sua conta e seus repositórios seriam removidos após confirmação autenticada.');
                    }}
                  >
                    Confirmar exclusão (prévia)
                  </button>
                  <button type="button" className={styles.btnSecondary} onClick={() => setConfirmDelete(false)}>
                    Cancelar
                  </button>
                </div>
              )}
            </div>
            {lgpdExportMessage && (
              <div className={`${styles.wellBox} ${styles.bodyText}`} role="status">
                {lgpdExportMessage}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
