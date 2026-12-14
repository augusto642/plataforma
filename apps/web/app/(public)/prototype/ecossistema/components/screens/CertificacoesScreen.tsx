'use client';
import Image from 'next/image';
import QRCode from 'qrcode';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CERTIFICATES_DATA, type CertificateItem } from '../../ecosystem-data';
import styles from '../../ecosystem.module.css';
import { CodeSnippet } from '../CodeSnippet';
import { ProtoIcon } from '../shared/ProtoIcon';
import type { ScreenComponentProps } from '../shared/ScreenProps';

function RealQrCode({ url, size = 76 }: { url: string; size?: number }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((res) => {
        if (active) setDataUrl(res);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return <span style={{ width: size, height: size, display: 'inline-block', background: '#f1f5f9' }} aria-hidden="true" />;
  }

  return <Image src={dataUrl} alt={`QR Code de verificação ${url}`} width={size} height={size} unoptimized style={{ display: 'block' }} />;
}

const TRACK_MODULES = [
  {
    name: 'Módulo 1 — Implementar algoritmos com controle de fluxo e casos de borda',
    ch: '20h',
    tests: '100% aprov.',
    score: '100',
    track: 'Sandbox Piston',
    completedAt: '28 out 2026',
  },
  {
    name: 'Módulo 2 — Estruturar coleções e complexidade linear em listas e mapas',
    ch: '24h',
    tests: '100% aprov.',
    score: '95',
    track: 'Testes Ocultos',
    completedAt: '04 nov 2026',
  },
  {
    name: 'Módulo 3 — Diagnosticar falhas de lógica e refatorar funções puras',
    ch: '20h',
    tests: '100% aprov.',
    score: '100',
    track: 'Revisão Socrática',
    completedAt: '10 nov 2026',
  },
  {
    name: 'Módulo 4 — Projetar e entregar projeto guiado com versionamento Git',
    ch: '16h',
    tests: '100% aprov.',
    score: '98',
    track: 'Repositório Gitea',
    completedAt: '14 nov 2026',
  },
];

const COURSE_META: Record<
  string,
  {
    hours: string;
    sha256: string;
    evidencePills: string[];
    outcomes: { verb: string; text: string }[];
  }
> = {
  'cert-git': {
    hours: '16h',
    sha256: '4b12e8a1...3c90',
    evidencePills: ['5/5 commits verificados', 'Testes CI verdes', 'Mensagens semânticas OK'],
    outcomes: [
      { verb: 'Aplicar', text: 'fluxo de ramificação, commits semânticos e resolução de conflitos em repositórios Git.' },
      { verb: 'Analisar', text: 'histórico de alterações e integridade de entregas validadas por testes automatizados.' },
      { verb: 'Validar', text: 'pipelines de verificação contínua com rastreabilidade de commits.' },
    ],
  },
  'cert-fn': {
    hours: '18h',
    sha256: '7d04f1c9...8a22',
    evidencePills: ['12/12 desafios em sandbox', '100% funções puras', 'Casos de borda aprovados'],
    outcomes: [
      { verb: 'Aplicar', text: 'composição de funções puras e modularização de regras de negócio.' },
      { verb: 'Diagnosticar', text: 'efeitos colaterais e casos de borda com suítes de teste isoladas.' },
    ],
  },
};

const CERT_SKILLS: Record<string, string[]> = {
  'cert-js': ['JavaScript ES2024', 'Algoritmos', 'Testes em Sandbox'],
  'cert-git': ['Git CLI', 'Commits Semânticos', 'CI / Testes Verdes'],
  'cert-fn': ['Funções Puras', 'Modularização', 'Casos de Borda'],
};

const PT_MONTHS: Record<string, string> = {
  jan: '1',
  fev: '2',
  mar: '3',
  abr: '4',
  mai: '5',
  jun: '6',
  jul: '7',
  ago: '8',
  set: '9',
  out: '10',
  nov: '11',
  dez: '12',
};

function parseIssuedYearMonth(issuedAt: string): { year: string; month: string } {
  const parts = issuedAt.trim().toLowerCase().split(/\s+/);
  if (parts.length >= 3) {
    const month = PT_MONTHS[parts[1]] ?? '11';
    const year = /^\d{4}$/.test(parts[2]) ? parts[2] : '2026';
    return { year, month };
  }
  return { year: '2026', month: '11' };
}

function getDiplomaKind(certId: string): 'track' | 'course' {
  return certId === 'cert-js' ? 'track' : 'course';
}

function getLinkedInAddUrl(cert: CertificateItem): string {
  const { year, month } = parseIssuedYearMonth(cert.issuedAt);
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: cert.title,
    organizationName: 'Nexus Code',
    issueYear: year,
    issueMonth: month,
    certId: cert.credentialId,
    certUrl: `https://nexuscode.dev.br/verify/${cert.id}`,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function CertificacoesScreen({ onAnnounce }: ScreenComponentProps) {
  const [certFilter, setCertFilter] = useState<'all' | 'issued' | 'in_progress'>('all');
  const [copiedCertId, setCopiedCertId] = useState<string | null>(null);
  const [copiedJsonLd, setCopiedJsonLd] = useState(false);
  const [selectedJsonLd, setSelectedJsonLd] = useState<CertificateItem | null>(null);
  const [expandedCert, setExpandedCert] = useState<CertificateItem | null>(null);
  const jsonLdRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!expandedCert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpandedCert(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expandedCert]);

  useEffect(() => {
    if (!copiedCertId) return;
    const timer = window.setTimeout(() => setCopiedCertId(null), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedCertId]);

  useEffect(() => {
    if (!copiedJsonLd) return;
    const timer = window.setTimeout(() => setCopiedJsonLd(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copiedJsonLd]);

  useEffect(() => {
    if (selectedJsonLd && jsonLdRef.current) {
      jsonLdRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedJsonLd]);

  const copyToClipboard = async (text: string, onDone: () => void) => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Fallback silencioso em ambientes sem permissão de clipboard
    }
    onDone();
  };

  const filtered = CERTIFICATES_DATA.filter((c) => certFilter === 'all' || c.status === certFilter);

  const openModal = (cert: CertificateItem) => {
    setExpandedCert(cert);
    onAnnounce(`Visualizando certificado ${cert.title}.`);
  };

  const expandedKind = expandedCert ? getDiplomaKind(expandedCert.id) : 'track';
  const expandedCourseMeta = expandedCert ? COURSE_META[expandedCert.id] ?? COURSE_META['cert-git'] : COURSE_META['cert-git'];

  return (
    <div className={styles.stack}>
      <div className={styles.certFilterBar}>
        <div className={styles.chipRow} role="group" aria-label="Filtrar credenciais">
          <button
            type="button"
            aria-pressed={certFilter === 'all'}
            className={`${styles.chip} ${certFilter === 'all' ? styles.chipActive : ''}`}
            onClick={() => setCertFilter('all')}
          >
            Todas (3)
          </button>
          <button
            type="button"
            aria-pressed={certFilter === 'issued'}
            className={`${styles.chip} ${certFilter === 'issued' ? styles.chipActive : ''}`}
            onClick={() => setCertFilter('issued')}
          >
            Emitidas (2)
          </button>
          <button
            type="button"
            aria-pressed={certFilter === 'in_progress'}
            className={`${styles.chip} ${certFilter === 'in_progress' ? styles.chipActive : ''}`}
            onClick={() => setCertFilter('in_progress')}
          >
            Em progresso (1)
          </button>
        </div>
        <span className={styles.badgeNeutral}>
          <ProtoIcon name="check" size={11} /> Verificação pública · Open Badges 3.0
        </span>
      </div>

      <div key={certFilter} className={styles.grid2}>
        {filtered.map((cert, idx) => {
          const isIssued = cert.status === 'issued';
          const kind = getDiplomaKind(cert.id);
          const isTrack = kind === 'track';
          const shortHash = cert.credentialId.split(':').pop()?.slice(0, 14).toUpperCase() ?? cert.id.toUpperCase();
          const skills = CERT_SKILLS[cert.id] ?? ['Engenharia de Software'];
          const courseHours = COURSE_META[cert.id]?.hours ?? '16h';
          const verifyUrl = `https://nexuscode.dev.br/verify/${cert.id}`;

          return (
            <article
              key={cert.id}
              className={`${styles.certCard} ${styles.staggerItem}`}
              style={{ '--stagger-index': idx } as CSSProperties}
            >
              <header className={styles.certHeader}>
                <div className={styles.certIssuerBrand}>
                  <Image src="/logo-icon.svg" alt="Nexus Code" width={20} height={20} unoptimized />
                  <span className={styles.mono} style={{ fontSize: 11, color: 'var(--muted)' }}>
                    {isTrack ? 'DIPLOMA DE TRILHA · 2 PARTES' : 'CERTIFICADO DE CURSO'}
                  </span>
                </div>

                <span className={isIssued ? styles.badgeSuccess : styles.badgeWarning}>
                  {isIssued ? 'Válida' : 'Em progresso'}
                </span>
              </header>

              <button
                type="button"
                disabled={!isIssued}
                aria-label={isIssued ? `Ampliar certificado ${cert.title}` : `Prévia do certificado ${cert.title}`}
                className={`${styles.certDiplomaPreview} ${
                  isTrack ? styles.certDiplomaPreviewTrack : styles.certDiplomaPreviewCourse
                } ${!isIssued ? styles.certDiplomaPreviewPending : ''}`}
                onClick={() => isIssued && openModal(cert)}
              >
                <span
                  className={`${styles.certDiplomaRibbon} ${!isTrack ? styles.certDiplomaRibbonCourse : ''}`}
                  aria-hidden="true"
                />

                <div className={styles.certDiplomaTop}>
                  <span className={styles.certDiplomaBrand}>
                    <Image src="/logo-icon.svg" alt="" width={16} height={16} unoptimized />
                    <span>NEXUS CODE</span>
                  </span>
                  <Image
                    src={isTrack ? '/badges/gold.svg' : '/badges/silver.svg'}
                    alt=""
                    width={24}
                    height={24}
                    unoptimized
                  />
                </div>

                <div>
                  <p className={styles.certDiplomaSub} style={{ color: isTrack ? '#6d28d9' : '#0284c7' }}>
                    {isTrack ? 'DIPLOMA DE TRILHA' : 'CERTIFICADO DE CURSO'}
                  </p>
                  <h2 className={styles.certDiplomaHeading}>{cert.title}</h2>
                  <p className={styles.certDiplomaRecipient}>
                    <strong>Alexandre</strong> · {isTrack ? '80h · 4 módulos' : `${courseHours} · Prática`}
                  </p>
                </div>

                <div className={styles.certDiplomaPreviewFooter}>
                  <div className={styles.rowWrap} style={{ gap: 8 }}>
                    <div className={styles.certMiniQr}>
                      <RealQrCode url={verifyUrl} size={26} />
                    </div>
                    <div className={styles.stackSm} style={{ gap: 1 }}>
                      <span className={styles.mono} style={{ fontSize: 10, color: '#0f172a' }}>
                        {shortHash}
                      </span>
                      <span style={{ fontSize: 10, color: '#475569' }}>{cert.issuedAt}</span>
                    </div>
                  </div>

                  <span className={styles.mono} style={{ fontSize: 10, fontWeight: 600, color: isTrack ? '#6d28d9' : '#0284c7' }}>
                    {isIssued ? 'Ver diploma →' : 'Bloqueado'}
                  </span>
                </div>
              </button>

              <div className={styles.certSkillChips} aria-label="Competências validadas">
                {skills.map((skill) => (
                  <span key={skill} className={styles.certSkillChip}>
                    {skill}
                  </span>
                ))}
              </div>

              {isIssued ? (
                <div className={styles.certActions}>
                  <div className={styles.rowWrap}>
                    <button
                      type="button"
                      className={copiedCertId === cert.id ? styles.btnSuccessActive : styles.btnSecondary}
                      onClick={() =>
                        copyToClipboard(verifyUrl, () => {
                          setCopiedCertId(cert.id);
                          onAnnounce(`Link ${verifyUrl} copiado.`);
                        })
                      }
                    >
                      <ProtoIcon name="check" size={13} />
                      <span>{copiedCertId === cert.id ? 'Copiado' : 'Copiar link'}</span>
                    </button>
                    <a
                      href={getLinkedInAddUrl(cert)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.btnSecondary}
                      style={{ textDecoration: 'none' }}
                    >
                      <span>LinkedIn</span>
                    </a>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => {
                        setSelectedJsonLd(cert);
                        setCopiedJsonLd(false);
                        onAnnounce(`Estrutura JSON-LD de ${cert.title} exibida abaixo.`);
                      }}
                    >
                      <ProtoIcon name="code" size={13} />
                      <span>JSON-LD</span>
                    </button>
                  </div>

                  <button type="button" className={styles.btnPrimary} onClick={() => openModal(cert)}>
                    <span>Ver Diploma</span>
                    <ProtoIcon name="arrowRight" size={13} />
                  </button>
                </div>
              ) : (
                <div className={styles.stackSm}>
                  <div className={styles.certProgressRow}>
                    <div className={styles.certProgressTrack} aria-hidden="true">
                      <div className={styles.certProgressFill} style={{ width: '68%' }} />
                    </div>
                    <span className={styles.mono} style={{ fontSize: 11, color: '#fbbf24', fontWeight: 700 }}>
                      68%
                    </span>
                  </div>
                  <span className={styles.metaText}>{cert.criteria}</span>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className={styles.certFooterNote}>
        <span className={styles.mutedText}>
          Verificação pública sem login via <strong style={{ color: 'var(--text)' }}>/verify/:id</strong> · Credenciais
          invalidadas exibem status <strong style={{ color: 'var(--danger)' }}>Revogada</strong>.
        </span>
        <span className={styles.badgeDanger}>BitstringStatusList · Revogação</span>
      </div>

      {selectedJsonLd && (
        <div
          ref={jsonLdRef}
          className={`${styles.wellBox} ${styles.fadeInPanel}`}
          role="region"
          aria-live="polite"
          aria-label={`JSON-LD de ${selectedJsonLd.title}`}
        >
          <div className={styles.rowBetween} style={{ marginBottom: 8 }}>
            <strong style={{ fontSize: 14 }}>Open Badge 3.0 · {selectedJsonLd.title}</strong>
            <div className={styles.rowWrap}>
              <button
                type="button"
                className={copiedJsonLd ? styles.btnSuccessActive : styles.btnSecondary}
                onClick={() =>
                  copyToClipboard(selectedJsonLd.jsonLdPreview, () => {
                    setCopiedJsonLd(true);
                    onAnnounce('Payload JSON-LD copiado.');
                  })
                }
              >
                {copiedJsonLd ? 'JSON-LD copiado' : 'Copiar JSON-LD'}
              </button>
              <button type="button" className={styles.btnSecondary} onClick={() => setSelectedJsonLd(null)}>
                Fechar
              </button>
            </div>
          </div>
          <CodeSnippet code={selectedJsonLd.jsonLdPreview} />
        </div>
      )}

      {expandedCert && (
        <div
          className={styles.certModalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={`Certificado ${expandedCert.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpandedCert(null);
          }}
        >
          <div className={`${styles.certModalCard} ${styles.fadeInPanel}`}>
            <div className={styles.certModalActions}>
              <div className={styles.rowWrap}>
                <span className={styles.badgeSuccess}>✓ Válido</span>
                <span className={styles.mono} style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {expandedCert.credentialId}
                </span>
              </div>

              <div className={styles.rowWrap}>
                <a
                  href={getLinkedInAddUrl(expandedCert)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnSecondary}
                  style={{ textDecoration: 'none' }}
                >
                  Adicionar ao LinkedIn
                </a>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    if (typeof window !== 'undefined') window.print();
                  }}
                >
                  Imprimir / PDF
                </button>
                <button type="button" className={styles.btnSecondary} onClick={() => setExpandedCert(null)}>
                  Fechar
                </button>
              </div>
            </div>

            {expandedKind === 'track' ? (
              <div className={styles.certScrollStack}>
                <div className={styles.certPartGroup}>
                  <span className={styles.certPartLabel}>Parte 1 · Diploma Oficial</span>

                  <section className={styles.certUnifiedSheet} aria-label="Parte 1: Diploma Oficial">
                    <span className={styles.certUnifiedRibbon} aria-hidden="true" />

                    <header className={styles.certUnifiedHeader}>
                      <div className={styles.certIssuerBrand}>
                        <Image src="/logo-icon.svg" alt="Nexus Code" width={26} height={26} unoptimized />
                        <div className={styles.stackSm} style={{ gap: 1 }}>
                          <strong style={{ fontSize: 13, color: '#0f172a', letterSpacing: '0.06em' }}>NEXUS CODE</strong>
                          <span style={{ fontSize: 10, color: '#64748b' }}>did:web:nexuscode.dev.br</span>
                        </div>
                      </div>

                      <div className={styles.certUnifiedTitleCenter}>
                        <span className={styles.mono} style={{ fontSize: 10, fontWeight: 600, color: '#6d28d9', letterSpacing: '0.1em' }}>
                          DIPLOMA DE TRILHA · OPEN BADGES 3.0
                        </span>
                        <h2>DIPLOMA DE CONCLUSÃO</h2>
                      </div>

                      <Image src="/badges/gold.svg" alt="Selo da trilha" width={40} height={40} unoptimized />
                    </header>

                    <div className={styles.certUnifiedBody}>
                      <p style={{ margin: 0 }}>A Nexus Code confere o presente diploma a</p>
                      <p className={styles.certUnifiedRecipientName}>Alexandre</p>
                      <p style={{ margin: 0 }}>
                        pela conclusão integral da trilha{' '}
                        <strong style={{ color: '#0f172a' }}>{expandedCert.title}</strong>, com aprovação prática em
                        todos os desafios automatizados, resolução de casos de borda e entrega de projeto guiado em
                        repositório Git (<strong style={{ color: '#0f172a' }}>80h estimadas</strong>).
                      </p>
                      <p style={{ margin: '10px 0 0', fontWeight: 700, color: '#0f172a' }}>
                        Emitido em {expandedCert.issuedAt} · Turma 2026
                      </p>
                    </div>

                    <div className={styles.certDetailsStrip}>
                      <div>
                        <span className={styles.certDetailsLabel}>Registro</span>
                        <strong className={styles.mono}>NX-2026-TRK-01</strong>
                      </div>
                      <div>
                        <span className={styles.certDetailsLabel}>Nível</span>
                        <strong>Iniciante → Intermediário</strong>
                      </div>
                      <div>
                        <span className={styles.certDetailsLabel}>Carga Horária</span>
                        <strong>80h · 48 desafios</strong>
                      </div>
                      <div>
                        <span className={styles.certDetailsLabel}>Validade</span>
                        <strong style={{ color: '#059669' }}>Permanente · W3C OB 3.0</strong>
                      </div>
                    </div>

                    <div className={styles.certUnifiedSignatures}>
                      <div className={styles.certSigBlock}>
                        <span className={styles.certSigRule}>Coordenação Pedagógica</span>
                        <span className={styles.certSigRole}>Diretoria de Ensino · Nexus Code</span>
                      </div>
                      <div className={styles.certSigBlock}>
                        <span className={styles.certSigRule}>Alexandre</span>
                        <span className={styles.certSigRole}>Desenvolvedor Concluinte</span>
                      </div>
                      <div className={styles.certSigBlock}>
                        <span className={styles.certSigRule}>Assinatura Ed25519</span>
                        <span className={styles.certSigRole}>did:web:nexuscode.dev.br</span>
                      </div>
                    </div>

                    <div className={styles.certProtocolFooter}>
                      <span>Verificação pública: nexuscode.dev.br/verify/{expandedCert.id}</span>
                      <span>SHA-256: 9f84c2b8...7e1a</span>
                    </div>
                  </section>
                </div>

                <div className={styles.certPartGroup}>
                  <span className={styles.certPartLabel}>Parte 2 · Histórico de Módulos e Autenticidade</span>

                  <section className={styles.certUnifiedSheet} aria-label="Parte 2: Histórico de Módulos e Autenticidade">
                    <span className={styles.certUnifiedRibbon} aria-hidden="true" />

                    <div className={styles.certUnifiedLowerGrid}>
                      <div className={styles.certUnifiedAuthPanel}>
                        <span className={styles.mono} style={{ fontSize: 10.5, fontWeight: 600, color: '#6d28d9', letterSpacing: '0.08em' }}>
                          AUTENTICIDADE &amp; QR CODE
                        </span>
                        <div className={styles.certUnifiedQrWrap} title="Escaneie para verificar credencial">
                          <RealQrCode url={`https://nexuscode.dev.br/verify/${expandedCert.id}`} size={86} />
                        </div>
                        <div className={styles.stackSm} style={{ gap: 2 }}>
                          <span className={styles.mono} style={{ fontSize: 10, color: '#0f172a', wordBreak: 'break-all' }}>
                            {expandedCert.credentialId}
                          </span>
                          <span className={styles.mono} style={{ fontSize: 10, color: '#059669', fontWeight: 600 }}>
                            /verify/{expandedCert.id}
                          </span>
                          <span className={styles.mono} style={{ fontSize: 9.5, color: '#475569' }}>
                            sha256:9f84c2b8...7e1a
                          </span>
                          <span style={{ fontSize: 10, color: '#64748b' }}>BitstringStatusList · Sem login</span>
                        </div>
                      </div>

                      <div className={styles.stackSm}>
                        <div className={styles.certUnifiedMetaGrid}>
                          <div>
                            <div style={{ color: '#64748b', fontSize: 10 }}>Trilha</div>
                            <strong>{expandedCert.title}</strong>
                          </div>
                          <div>
                            <div style={{ color: '#64748b', fontSize: 10 }}>Carga horária</div>
                            <strong>80h estimadas</strong>
                          </div>
                          <div>
                            <div style={{ color: '#64748b', fontSize: 10 }}>Aproveitamento</div>
                            <strong style={{ color: '#059669' }}>98,3% · Aprovado</strong>
                          </div>
                          <div>
                            <div style={{ color: '#64748b', fontSize: 10 }}>Status</div>
                            <strong style={{ color: '#059669' }}>Válida · Ativa</strong>
                          </div>
                        </div>

                        <div className={styles.certTableScroll}>
                          <table className={styles.certUnifiedTable}>
                            <thead>
                              <tr>
                                <th>COMPETÊNCIAS DEMONSTRADAS (MÓDULOS)</th>
                                <th>CH</th>
                                <th>TESTES</th>
                                <th>NOTA</th>
                                <th>EVIDÊNCIA</th>
                                <th>CONCLUÍDO</th>
                              </tr>
                            </thead>
                            <tbody>
                              {TRACK_MODULES.map((row) => (
                                <tr key={row.name}>
                                  <td style={{ color: '#0f172a', fontWeight: 500 }}>{row.name}</td>
                                  <td>{row.ch}</td>
                                  <td>{row.tests}</td>
                                  <td style={{ color: '#059669', fontWeight: 700 }}>{row.score}</td>
                                  <td>{row.track}</td>
                                  <td>{row.completedAt}</td>
                                </tr>
                              ))}
                              <tr style={{ background: '#f8fafc', fontWeight: 700 }}>
                                <td style={{ color: '#0f172a' }}>Total / Média Geral da Trilha</td>
                                <td>80h</td>
                                <td>48/48 aprov.</td>
                                <td style={{ color: '#059669' }}>98,3%</td>
                                <td>4/4 Módulos</td>
                                <td>{expandedCert.issuedAt}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div className={styles.certEvidencePills}>
                          <span className={styles.certEvidencePill}>48/48 desafios aprovados</span>
                          <span className={styles.certEvidencePill}>192/196 casos ocultos</span>
                          <span className={styles.certEvidencePill}>Projeto Git #412 (CI verde)</span>
                          <span className={styles.certEvidencePill}>Revisões espaçadas 100%</span>
                        </div>

                        <p style={{ margin: '2px 0 0', fontSize: 11, color: '#475569' }}>
                          Rubrica: 100% dos desafios obrigatórios aprovados em suíte automatizada + projeto guiado
                          (nota reflete cobertura em casos ocultos e revisão).
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            ) : (
              <div className={`${styles.certUnifiedSheet} ${styles.certUnifiedSheetCourse}`}>
                <span className={styles.certUnifiedTopBarCourse} aria-hidden="true" />
                <span className={`${styles.certUnifiedRibbon} ${styles.certUnifiedRibbonCourse}`} aria-hidden="true" />

                <header className={styles.certUnifiedHeader}>
                  <div className={styles.certIssuerBrand}>
                    <Image src="/logo-icon.svg" alt="Nexus Code" width={26} height={26} unoptimized />
                    <div className={styles.stackSm} style={{ gap: 1 }}>
                      <strong style={{ fontSize: 13, color: '#0f172a', letterSpacing: '0.06em' }}>NEXUS CODE</strong>
                      <span style={{ fontSize: 10, color: '#64748b' }}>did:web:nexuscode.dev.br</span>
                    </div>
                  </div>

                  <div className={styles.certUnifiedTitleCenter}>
                    <h2>CERTIFICADO DE CONCLUSÃO</h2>
                  </div>

                  <Image src="/badges/silver.svg" alt="Selo do curso" width={36} height={36} unoptimized />
                </header>

                <div className={styles.certUnifiedBody}>
                  <p style={{ margin: 0 }}>
                    Certificamos que <strong style={{ color: '#0f172a' }}>Alexandre</strong> concluiu o curso
                  </p>
                  <p className={styles.certUnifiedRecipientName}>{expandedCert.title}</p>
                  <p style={{ margin: 0 }}>
                    e aplicou os conceitos fundamentais em exercícios práticos validados por testes automatizados, com
                    carga horária estimada de <strong style={{ color: '#0f172a' }}>{expandedCourseMeta.hours}</strong>.
                  </p>
                  <p style={{ margin: '10px 0 0', fontWeight: 700, color: '#0f172a' }}>
                    Emitido em {expandedCert.issuedAt}
                  </p>
                </div>

                <div className={styles.certUnifiedSignatures}>
                  <div className={styles.certSigBlock}>
                    <span className={styles.certSigRule}>Coordenação Acadêmica</span>
                    <span className={styles.certSigRole}>Nexus Code</span>
                  </div>
                  <div className={styles.certSigBlock}>
                    <span className={styles.certSigRule}>Alexandre</span>
                    <span className={styles.certSigRole}>Concluinte</span>
                  </div>
                  <div className={styles.certSigBlock}>
                    <span className={styles.certSigRule}>Assinatura Ed25519</span>
                    <span className={styles.certSigRole}>Registro Verificável W3C</span>
                  </div>
                </div>

                <div className={styles.certUnifiedDivider} aria-hidden="true" />

                <div className={styles.certUnifiedLowerGrid}>
                  <div className={styles.certUnifiedAuthPanel}>
                    <span className={styles.mono} style={{ fontSize: 10.5, fontWeight: 600, color: '#0284c7', letterSpacing: '0.08em' }}>
                      AUTENTICIDADE &amp; QR CODE
                    </span>
                    <div className={styles.certUnifiedQrWrap} title="Escaneie para verificar credencial">
                      <RealQrCode url={`https://nexuscode.dev.br/verify/${expandedCert.id}`} size={80} />
                    </div>
                    <div className={styles.stackSm} style={{ gap: 2 }}>
                      <span className={styles.mono} style={{ fontSize: 10, color: '#0f172a', wordBreak: 'break-all' }}>
                        {expandedCert.credentialId}
                      </span>
                      <span className={styles.mono} style={{ fontSize: 10, color: '#059669', fontWeight: 600 }}>
                        /verify/{expandedCert.id}
                      </span>
                      <span className={styles.mono} style={{ fontSize: 9.5, color: '#475569' }}>
                        sha256:{expandedCourseMeta.sha256}
                      </span>
                      <span style={{ fontSize: 10, color: '#64748b' }}>BitstringStatusList · Sem login</span>
                    </div>
                  </div>

                  <div className={styles.stackSm}>
                    <div className={styles.certUnifiedMetaGrid}>
                      <div>
                        <div style={{ color: '#64748b', fontSize: 10 }}>Curso</div>
                        <strong>{expandedCert.title}</strong>
                      </div>
                      <div>
                        <div style={{ color: '#64748b', fontSize: 10 }}>Carga horária</div>
                        <strong>{expandedCourseMeta.hours} estimadas</strong>
                      </div>
                      <div>
                        <div style={{ color: '#64748b', fontSize: 10 }}>Aproveitamento</div>
                        <strong style={{ color: '#059669' }}>100% · Aprovado</strong>
                      </div>
                      <div>
                        <div style={{ color: '#64748b', fontSize: 10 }}>Status</div>
                        <strong style={{ color: '#059669' }}>Válida · Ativa</strong>
                      </div>
                    </div>

                    <strong style={{ fontSize: 12, color: '#0f172a' }}>Resultados de Aprendizagem Alcançados</strong>
                    <ul className={styles.certOutcomesList}>
                      {expandedCourseMeta.outcomes.map((item) => (
                        <li key={item.verb}>
                          <strong>{item.verb}</strong> {item.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className={styles.certProtocolFooter}>
                  <span>Verificação pública: nexuscode.dev.br/verify/{expandedCert.id}</span>
                  <span>SHA-256: {expandedCourseMeta.sha256}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
