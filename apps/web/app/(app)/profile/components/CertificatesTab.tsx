'use client';

import React from 'react';
import { DigitalCertificate } from '../types';

interface CertificatesTabProps {
  certificates: DigitalCertificate[];
  onOpenCertificate: (cert: DigitalCertificate) => void;
}

export function CertificatesTab({ certificates, onOpenCertificate }: CertificatesTabProps) {
  return (
    <div className="space-y-6">
      {/* HEADER DA ABA */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2.5">
            <span className="rounded-md border border-[#04D361]/40 bg-[#04D361]/10 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#04D361]">
              OPEN BADGES 3.0 &amp; SHA-256
            </span>
            <span className="font-mono text-xs text-[#94A3B8]">
              {certificates.length} Formações Concluídas
            </span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Certificados Digitais &amp; Diplomas Verificáveis
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Cada certificação possui hash criptográfico auditável por recrutadores e parceiros técnicos.
          </p>
        </div>
      </div>

      {/* GRID DE CERTIFICADOS */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {certificates.map((cert) => (
          <div
            key={cert.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#16203A] bg-[#0B1021] transition-all hover:-translate-y-0.5 hover:border-[#8257E5]/60 motion-reduce:hover:translate-y-0"
          >
            {/* TOPO ESTILIZADO */}
            <div className="relative flex h-32 flex-col justify-between border-b border-[#16203A] bg-gradient-to-br from-[#070A12] via-[#13102B] to-[#0B1C2C] p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#00E5FF]">
                  NEXUS ACCREDITED CREDENTIAL
                </span>
                <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#04D361]/50 bg-[#04D361]/15 text-[#04D361]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
              </div>

              <div>
                <span className="block font-mono text-[11px] font-semibold text-[#C4B5FD]">
                  {cert.issuer}
                </span>
                <h3 className="mt-0.5 truncate text-lg font-bold tracking-tight text-white">
                  {cert.title}
                </h3>
              </div>
            </div>

            {/* CORPO DO CERTIFICADO */}
            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="text-sm font-semibold text-[#F1F5F9]">{cert.trackName}</div>
                <div className="mt-1 font-mono text-xs text-[#94A3B8]">
                  Emitido em {cert.issueDate} • Carga horária:{' '}
                  <strong className="text-white">{cert.hours}</strong>
                </div>

                {/* HABILIDADES VALIDADAS */}
                <div className="mt-4">
                  <span className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Competências Validadas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {cert.skills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="rounded-md border border-[#16203A] bg-[#070A12] px-2.5 py-1 font-mono text-[11px] text-[#CBD5E1]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* HASH CRIPTOGRÁFICO */}
                <div className="my-4 rounded-xl border border-dashed border-[#16203A] bg-[#070A12] p-3 font-mono text-[11px] text-[#00E5FF] break-all">
                  <span className="mb-1 block text-[9px] uppercase tracking-wider text-[#64748B]">
                    Hash SHA-256 (Assinatura Digital)
                  </span>
                  {cert.hashSha256}
                </div>
              </div>

              {/* BOTÃO DE AÇÃO */}
              <button
                type="button"
                onClick={() => onOpenCertificate(cert)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#8257E5]/60 bg-[#8257E5]/15 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#8257E5]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8257E5] cursor-pointer"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                Visualizar Credencial &amp; Emitir PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
