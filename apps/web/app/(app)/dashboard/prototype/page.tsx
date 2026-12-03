'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

interface Step {
  id: number;
  title: string;
  category: string;
  status: 'completed' | 'active' | 'upcoming';
  duration: string;
  xp: number;
}

const MODULE_STEPS: Step[] = [
  {
    id: 1,
    title: 'Fundamentos de Concorrência e Event Loop',
    category: 'Arquitetura',
    status: 'completed',
    duration: '25 min',
    xp: 80,
  },
  {
    id: 2,
    title: 'Idempotência em Webhooks com HMAC',
    category: 'Segurança',
    status: 'completed',
    duration: '35 min',
    xp: 120,
  },
  {
    id: 3,
    title: 'Processamento de Filas com BullMQ e Redis',
    category: 'Sistemas',
    status: 'active',
    duration: '40 min',
    xp: 150,
  },
  {
    id: 4,
    title: 'Isolamento de Sandboxes com Cgroups e Seccomp',
    category: 'Infraestrutura',
    status: 'upcoming',
    duration: '45 min',
    xp: 180,
  },
  {
    id: 5,
    title: 'Projeto Final: Microsserviço Resiliente',
    category: 'Desafio Prático',
    status: 'upcoming',
    duration: '60 min',
    xp: 300,
  },
];

export default function StudentDashboardPrototypePage() {
  const [activeTab, setActiveTab] = useState<'trilha' | 'anotacoes'>('trilha');
  const [dailyGoalCompleted, setDailyGoalCompleted] = useState(false);

  return (
    <div className="min-h-screen bg-[#0D0E12] text-[#F4F4F5] antialiased selection:bg-[#04D361] selection:text-[#071B0E] font-sans">
      {/* ======================================================== */}
      {/* 1. HEADER GLOBAL DISCRETO (h-16)                         */}
      {/* ======================================================== */}
      <header className="h-16 border-b border-white/[0.08] bg-[#0D0E12] px-6 lg:px-12 flex items-center justify-between sticky top-0 z-30">
        {/* Marca Oficial Nexus Code */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/nexus-home/logo.svg"
              alt="Nexus Code"
              width={140}
              height={32}
              priority
              className="h-7 w-auto object-contain"
            />
          </Link>

          <span className="h-4 w-px bg-white/[0.1] hidden sm:block" />

          {/* Navegação Principal Discreta */}
          <nav className="hidden sm:flex items-center gap-5 text-xs text-[#8A8A99]">
            <button
              type="button"
              onClick={() => setActiveTab('trilha')}
              className={`transition-colors cursor-pointer ${
                activeTab === 'trilha' ? 'text-white font-medium' : 'hover:text-white'
              }`}
            >
              Meu Aprendizado
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('anotacoes')}
              className={`transition-colors cursor-pointer ${
                activeTab === 'anotacoes' ? 'text-white font-medium' : 'hover:text-white'
              }`}
            >
              Anotações da Tutora
            </button>
            <Link href="/" className="hover:text-white transition-colors">
              Página Inicial
            </Link>
          </nav>
        </div>

        {/* Indicadores de Estudo Sobrios (Sem arco-íris) */}
        <div className="flex items-center gap-5 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-slate-300" title="14 dias consecutivos de estudo">
            <span className="text-[#04D361]">●</span>
            <span className="text-white font-semibold">14</span>
            <span className="text-[#8A8A99]">dias</span>
          </div>

          <div className="flex items-center gap-1.5 text-slate-300" title="Pontos de experiência acumulados">
            <span className="text-white font-semibold">3.450</span>
            <span className="text-[#8A8A99]">XP</span>
          </div>

          <span className="h-4 w-px bg-white/[0.1]" />

          {/* Perfil */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#181920] border border-white/20 flex items-center justify-center font-mono text-[11px] font-bold text-white">
              AS
            </div>
            <span className="text-xs text-white hidden md:inline">Augusto Silva</span>
          </div>
        </div>
      </header>

      {/* ======================================================== */}
      {/* 2. ÁREA DE ESTUDO (CONTAINER CENTRALIZADO E CALMO)       */}
      {/* ======================================================== */}
      <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
        {activeTab === 'trilha' ? (
          <>
            {/* Bloco de Abertura: Objetivo Claro */}
            <div className="space-y-1.5">
              <span className="text-xs font-mono uppercase tracking-wider text-[#04D361] font-semibold">
                Trilha Backend Escalável • Módulo 03
              </span>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                Continue de onde parou
              </h1>
              <p className="text-sm text-[#8A8A99]">
                Você concluiu 2 de 5 etapas deste módulo. Mantenha o ritmo para avançar para o projeto final.
              </p>
            </div>

            {/* ======================================================== */}
            {/* CARD PRINCIPAL: ATIVIDADE ATIVA (Foco e Clareza)         */}
            {/* ======================================================== */}
            <section className="rounded-2xl bg-[#16171D] border border-white/[0.1] p-6 md:p-8 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#04D361]" />
                  <span className="text-xs font-mono text-[#04D361] font-bold uppercase tracking-wider">
                    Desafio em Andamento
                  </span>
                </div>
                <span className="text-xs font-mono text-[#8A8A99]">
                  Duração estimada: ~40 minutos • +150 XP
                </span>
              </div>

              {/* Título & Enunciado */}
              <div className="space-y-2">
                <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
                  Processamento de Filas Assíncronas com BullMQ e Redis
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Implemente um processador de jobs idempotente para a fila de execução de código. Use o lock distribuído no Redis para garantir que o mesmo desafio não seja executado concorrentemente em nós duplicados.
                </p>
              </div>

              {/* Progresso do Desafio */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs font-mono text-[#8A8A99]">
                  <span>Progresso do módulo</span>
                  <span className="text-white font-medium">3 de 5 testes aprovados (60%)</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#0D0E12] border border-white/[0.08] overflow-hidden">
                  <div className="h-full rounded-full bg-[#04D361]" style={{ width: '60%' }} />
                </div>
              </div>

              {/* Ações Primárias Claras (Sem excesso de botões coloridos) */}
              <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                <Link
                  href="/dashboard/prototype"
                  className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#04D361] hover:bg-[#35E584] text-[#071B0E] font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Continuar Desafio no Sandbox</span>
                  <span>→</span>
                </Link>

                <Link
                  href="/dashboard/prototype"
                  className="w-full sm:w-auto px-4 py-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.1] text-white text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <span>Ver Especificação da API</span>
                </Link>
              </div>
            </section>

            {/* ======================================================== */}
            {/* ORIENTAÇÃO DA TUTORA LUMI (Sóbria e Útil)                */}
            {/* ======================================================== */}
            <section className="rounded-xl bg-[#16171D] border border-white/[0.08] p-5 flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg bg-[#0D0E12] border border-white/[0.1] flex items-center justify-center text-base shrink-0">
                💡
              </div>
              <div className="space-y-1 text-xs leading-relaxed">
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-white font-bold">Dica socrática da Lumi</span>
                  <span className="text-[#8A8A99]">• Para o lab atual</span>
                </div>
                <p className="text-slate-300">
                  Ao configurar a chave de lock no Redis com <code className="text-[#04D361] font-mono">acquire(key, ttl)</code>, certifique-se de definir um TTL seguro. Se o processo do worker falhar antes do <code className="text-[#04D361] font-mono">release()</code>, a chave expira sozinha e evita travamentos permanentes.
                </p>
              </div>
            </section>

            {/* ======================================================== */}
            {/* ROTEIRO DA TRILHA: SEQUÊNCIA LINEAR DE ETAPAS            */}
            {/* ======================================================== */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Etapas do Módulo Atual
                </h3>
                <span className="text-xs font-mono text-[#8A8A99]">5 etapas no total</span>
              </div>

              <div className="space-y-2">
                {MODULE_STEPS.map((step) => {
                  const isDone = step.status === 'completed';
                  const isActive = step.status === 'active';

                  return (
                    <div
                      key={step.id}
                      className={`p-4 rounded-xl border transition-colors flex items-center justify-between text-xs font-mono ${
                        isActive
                          ? 'bg-[#16171D] border-[#04D361]/60 text-white shadow-sm'
                          : isDone
                          ? 'bg-[#16171D] border-white/[0.06] text-slate-300'
                          : 'bg-[#16171D]/40 border-white/[0.04] text-[#8A8A99]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                            isDone
                              ? 'bg-[#04D361]/15 text-[#04D361]'
                              : isActive
                              ? 'bg-[#04D361] text-[#071B0E]'
                              : 'bg-white/[0.05] text-[#8A8A99]'
                          }`}
                        >
                          {isDone ? '✓' : step.id}
                        </span>

                        <div className="truncate">
                          <div className={`truncate ${isActive ? 'font-bold text-white' : ''}`}>
                            {step.title}
                          </div>
                          <div className="text-[11px] text-[#8A8A99] flex items-center gap-2 mt-0.5">
                            <span>{step.category}</span>
                            <span>•</span>
                            <span>{step.duration}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-4">
                        <span className={`font-semibold ${isDone || isActive ? 'text-[#04D361]' : 'text-[#8A8A99]'}`}>
                          +{step.xp} XP
                        </span>
                        {isActive && (
                          <span className="text-[10px] uppercase font-bold text-[#04D361] bg-[#04D361]/10 px-2 py-0.5 rounded">
                            Ativo
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ======================================================== */}
            {/* META DIÁRIA DISCRETA (Checklist Simples)                 */}
            {/* ======================================================== */}
            <section className="p-4 rounded-xl bg-[#16171D] border border-white/[0.08] flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="daily-target"
                  checked={dailyGoalCompleted}
                  onChange={(e) => setDailyGoalCompleted(e.target.checked)}
                  className="w-4 h-4 rounded border-white/20 bg-[#0D0E12] text-[#04D361] focus:ring-0 cursor-pointer"
                />
                <label
                  htmlFor="daily-target"
                  className={`cursor-pointer ${
                    dailyGoalCompleted ? 'line-through text-[#8A8A99]' : 'text-slate-200'
                  }`}
                >
                  Meta de hoje: Submeter a solução do Lab 03 e verificar os testes no runner Piston
                </label>
              </div>
              <span className="text-[#04D361] font-semibold">+60 XP</span>
            </section>
          </>
        ) : (
          /* Aba de Anotações Socráticas da Tutora */
          <div className="space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-bold text-white tracking-tight">
                Anotações e Feedbacks de Código
              </h2>
              <p className="text-sm text-[#8A8A99]">
                Orientações didáticas registradas durante as análises de complexidade das suas submissões.
              </p>
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-5 rounded-xl bg-[#16171D] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-white font-bold">
                  <span>submission-worker.ts</span>
                  <span className="text-[#04D361]">Complexidade O(1)</span>
                </div>
                <p className="text-slate-300 leading-relaxed font-sans text-sm">
                  O lock com chave única no Redis e liberação por token UUID garante tempo constante de resolução de concorrência, sem varredura em tabela e sem risco de contenção em alta carga.
                </p>
                <div className="text-[11px] text-[#8A8A99] pt-1">
                  Registrado no Módulo 03 • Lab 02
                </div>
              </div>

              <div className="p-5 rounded-xl bg-[#16171D] border border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-white font-bold">
                  <span>webhook-hmac-verifier.ts</span>
                  <span className="text-[#04D361]">Tempo Constante</span>
                </div>
                <p className="text-slate-300 leading-relaxed font-sans text-sm">
                  Uso de <code className="text-[#04D361]">crypto.timingSafeEqual</code> protege a aplicação contra ataques de análise de tempo (timing attacks) ao validar assinaturas de webhooks.
                </p>
                <div className="text-[11px] text-[#8A8A99] pt-1">
                  Registrado no Módulo 03 • Lab 01
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 3. RODAPÉ INSTITUCIONAL DISCRETO                         */}
      {/* ======================================================== */}
      <footer className="border-t border-white/[0.08] py-6 text-center text-xs font-mono text-[#8A8A99]">
        Nexus Code © 2026 • Plataforma de Ensino com Código Real, Sandboxes e Tutoria por IA
      </footer>
    </div>
  );
}
