'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface StudentHeroLaunchpadProps {
  missionTitle?: string;
  courseTitle?: string;
  trackTitle?: string;
  phaseNumber?: number;
  totalPhases?: number;
  completedLabs?: number;
  totalLabs?: number;
  progressPercent?: number;
  difficulty?: string;
  xpReward?: number;
  lastTestStatus?: 'pass' | 'fail' | 'running';
  codeSnippet?: string;
}

export function StudentHeroLaunchpad({
  missionTitle = 'Batalha 04: Concorrência com Filas BullMQ e Redis',
  courseTitle = 'Arquitetura Backend Escalável em NestJS',
  trackTitle = 'Trilha Backend Engineer',
  phaseNumber = 4,
  totalPhases = 8,
  completedLabs = 3,
  totalLabs = 5,
  progressPercent = 60,
  difficulty = 'Avançado',
  xpReward = 150,
  lastTestStatus = 'pass',
  codeSnippet = `// Desafio ativo: Processamento idempotente de submissões
@Process('code-execution')
async handleExecution(job: Job<SubmissionPayload>) {
  const isAcquired = await this.redisLock.acquire(job.data.id, 5000);
  if (!isAcquired) throw new DelayedJobException('Lock ativo');
  return this.runnerService.executeWithIsolation(job.data);
}`,
}: StudentHeroLaunchpadProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-border-subtle bg-dark-surface-container p-6 lg:p-8 shadow-2xl backdrop-blur-xl">
      {/* Ambient Glows Oficiais da Marca (Roxo Primary & Verde Secondary) */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-secondary/15 rounded-full blur-[100px] pointer-events-none" />

      {/* Grid Principal: 2 Colunas (Info da Missão + Terminal Interativo) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Lado Esquerdo: Meta & Ação Principal (7 Colunas) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Dev Status Chip Oficial da Landing Page */}
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-dark-surface-container-low border border-primary/40 shadow-[0_0_15px_rgba(130,87,229,0.2)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary" />
            </span>
            <span className="font-code text-xs text-dark-on-surface font-semibold tracking-wide">
              {trackTitle} {'//'} FASE {phaseNumber} DE {totalPhases}
            </span>
          </div>

          {/* Título da Missão com Tipografia Brand Oficial */}
          <div className="space-y-2">
            <h1 className="font-headline font-black text-2xl sm:text-3xl lg:text-4xl text-white tracking-tight leading-snug">
              {missionTitle}
            </h1>
            <p className="font-body text-sm text-dark-on-surface-variant leading-relaxed max-w-xl">
              Implemente a camada de processamento idempotente do sandbox Piston e aprove 100% dos testes
              unitários. A tutora Lumi orientará seu raciocínio com perguntas socráticas.
            </p>
          </div>

          {/* Barra de Progresso dos Testes / Labs com Gradiente Oficial da Home */}
          <div className="space-y-2 max-w-lg pt-1">
            <div className="flex items-center justify-between text-xs font-code">
              <span className="text-dark-on-surface-variant flex items-center gap-1.5">
                <MaterialIcon name="fact_check" className="text-sm text-secondary" />
                Bateria de Asserções Automatizadas
              </span>
              <span className="text-white font-bold">
                {completedLabs} de {totalLabs} aprovados ({progressPercent}%)
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-dark-surface border border-border-subtle overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary via-[#A379FF] to-secondary transition-all duration-500 shadow-[0_0_14px_rgba(4,211,97,0.5)]"
                style={{ width: `${Math.min(100, Math.max(5, progressPercent))}%` }}
              />
            </div>
          </div>

          {/* CTAs de Ação Imediata (Estilo Oficial da Landing Page) */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/ide"
              className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-gradient-to-r from-primary to-[#632cd6] hover:from-[#996DFF] hover:to-primary text-white font-label text-sm font-bold rounded-xl transition-all duration-300 shadow-xl shadow-primary/30 hover:shadow-primary/50 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <MaterialIcon name="play_arrow" className="text-xl" />
              <span>Continuar no Sandbox IDE</span>
              <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] bg-white/20 text-white font-code">
                ↵
              </span>
            </Link>

            <Link
              href="/courses"
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-dark-surface-container-low hover:bg-dark-surface border border-border-strong hover:border-secondary/60 text-dark-on-surface hover:text-white font-label text-xs font-semibold transition-all cursor-pointer"
            >
              <MaterialIcon name="menu_book" className="text-base text-tertiary" />
              <span>Ementa da Trilha</span>
            </Link>

            <div className="flex items-center gap-2 text-xs font-code text-secondary bg-secondary/10 px-3 py-2 rounded-xl border border-secondary/25 ml-auto sm:ml-0">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span>Piston Sandbox Online</span>
            </div>
          </div>
        </div>

        {/* Lado Direito: Terminal / Code Inspector Interativo (5 Colunas) */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border-subtle bg-dark-surface overflow-hidden shadow-2xl">
            {/* Header da Janela do Editor */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-subtle bg-dark-surface-container-low">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
                <span className="ml-2 text-[11px] font-code text-dark-on-surface-variant flex items-center gap-1.5">
                  <MaterialIcon name="terminal" className="text-xs text-secondary" />
                  submission-worker.ts
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="text-[11px] font-code text-dark-on-surface-variant hover:text-white flex items-center gap-1 px-2 py-0.5 rounded hover:bg-white/[0.06] transition-colors"
                title="Copiar código"
              >
                <MaterialIcon name={copied ? 'check' : 'content_copy'} className="text-xs text-secondary" />
                <span>{copied ? 'Copiado!' : 'Copiar'}</span>
              </button>
            </div>

            {/* Código com Syntax Highlighting Mínimo & Linhas Numeradas */}
            <div className="p-4 font-code text-xs overflow-x-auto text-dark-on-surface space-y-1 max-h-56 bg-dark-surface">
              <pre className="leading-relaxed whitespace-pre-wrap">
                <code>{codeSnippet}</code>
              </pre>
            </div>

            {/* Rodapé de Status do Último Teste */}
            <div className="px-4 py-2.5 border-t border-border-subtle bg-dark-surface-container-low flex items-center justify-between text-xs font-code">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span className="text-secondary font-bold">3 asserções OK</span>
              </div>
              <span className="text-dark-on-surface-variant text-[11px]">Isolate Piston • 42MB • 85ms</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}