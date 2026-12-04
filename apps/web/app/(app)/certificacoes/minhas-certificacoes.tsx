import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../lib/apiClient';
import { certificateVerificationUrl } from '../../lib/certificates';

export type CertificateKind = 'module' | 'track' | 'project';

export type StudentCertificate = {
  id: string;
  code: string;
  kind: CertificateKind;
  refId: string;
  title: string;
  issuedAt: string;
  revokedAt: string | null;
};

export type CertificatesState = 'loading' | 'ready' | 'error';

const panel = 'rounded-2xl border border-[#22293F] bg-[#0D111C]';
const secondary = 'rounded-xl border border-[#22293F] bg-[#070A12] px-4 py-2.5 text-sm font-semibold text-white hover:border-[#C4B5FD] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4B5FD]';

const KIND_LABELS: Record<CertificateKind, string> = {
  module: 'Módulo',
  track: 'Trilha',
  project: 'Projeto',
};

export function certificateKindLabel(kind: string): string {
  return KIND_LABELS[kind as CertificateKind] ?? 'Certificado';
}

function formatIssuedAt(issuedAt: string): string {
  return new Date(issuedAt).toLocaleDateString('pt-BR');
}

type ViewProps = {
  state: CertificatesState;
  certificates: StudentCertificate[];
  verificationBase: string;
  onRetry: () => void;
};

export function MinhasCertificacoesView({ state, certificates, verificationBase, onRetry }: ViewProps) {
  return (
    <section className={`${panel} p-5 sm:p-6`} aria-labelledby="certificates-heading">
      <span className="font-mono text-[11px] uppercase tracking-wider text-[#04D361]">Conquistas</span>
      <h2 id="certificates-heading" className="mt-2 text-lg font-semibold">Meus certificados</h2>
      <p className="mt-1 text-sm leading-6 text-[#CBD5E1]">
        Certificados emitidos pela plataforma. Cada um pode ser verificado pelo seu código.
      </p>
      {state === 'loading' && <p role="status" className="mt-4 text-sm text-[#CBD5E1]">Carregando certificados…</p>}
      {state === 'error' && (
        <div className="mt-4 space-y-3">
          <p role="alert" className="text-sm text-[#FCA5A5]">Não foi possível carregar seus certificados.</p>
          <button type="button" className={secondary} onClick={onRetry}>Tentar novamente</button>
        </div>
      )}
      {state === 'ready' && certificates.length === 0 && (
        <p className="mt-4 text-sm text-[#CBD5E1]">Você ainda não tem certificados emitidos.</p>
      )}
      {state === 'ready' && certificates.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {certificates.map((certificate) => (
            <li key={certificate.id} className="flex min-w-0 flex-col rounded-xl border border-[#22293F] bg-[#070A12] p-4">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#C4B5FD]">{certificateKindLabel(certificate.kind)}</span>
              <p className="mt-2 break-words text-sm font-semibold">{certificate.title}</p>
              <p className="mt-1 text-xs text-[#CBD5E1]">Emitido em {formatIssuedAt(certificate.issuedAt)}</p>
              <p className="mt-1 break-all font-mono text-[11px] text-[#94A3B8]">Código {certificate.code}</p>
              <a
                href={certificateVerificationUrl(verificationBase, certificate.code)}
                className="mt-3 self-start text-sm font-semibold text-[#00E5FF] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C4B5FD]"
              >
                Verificar certificado
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const VERIFICATION_BASE = process.env.NEXT_PUBLIC_WEB_URL || '';

export function MinhasCertificacoes() {
  const [state, setState] = useState<CertificatesState>('loading');
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const res = await apiFetch('/certificates/me');
      if (!res.ok) throw new Error();
      const data: unknown = await res.json();
      if (!Array.isArray(data)) throw new Error();
      setCertificates(data as StudentCertificate[]);
      setState('ready');
    } catch {
      setState('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <MinhasCertificacoesView
      state={state}
      certificates={certificates}
      verificationBase={VERIFICATION_BASE}
      onRetry={() => void load()}
    />
  );
}
