'use client';

import React from 'react';
import Link from 'next/link';
import { MaterialIcon } from '../../../../components/MaterialIcon';

export interface SkillNode {
  id: string;
  phase: number;
  title: string;
  category: string;
  xp: number;
  status: 'completed' | 'active' | 'locked';
  slug?: string;
  duration?: string;
}

interface SkillNodeGraphProps {
  nodes?: SkillNode[];
  trackName?: string;
}

const DEFAULT_NODES: SkillNode[] = [
  {
    id: 'node-1',
    phase: 1,
    title: 'Fundamentos de Concorrência & Event Loop',
    category: 'Arquitetura',
    xp: 80,
    status: 'completed',
    duration: '25 min',
  },
  {
    id: 'node-2',
    phase: 2,
    title: 'Idempotência em Webhooks Gitea com HMAC',
    category: 'Segurança',
    xp: 120,
    status: 'completed',
    duration: '40 min',
  },
  {
    id: 'node-3',
    phase: 3,
    title: 'Filas Assíncronas com Redis & BullMQ',
    category: 'Sistemas',
    xp: 150,
    status: 'active',
    duration: '50 min',
  },
  {
    id: 'node-4',
    phase: 4,
    title: 'Isolamento de Sandboxes com Cgroups e Seccomp',
    category: 'AppSec',
    xp: 200,
    status: 'locked',
    duration: '60 min',
  },
  {
    id: 'node-5',
    phase: 5,
    title: 'Chefe Final: Microsserviço Resiliente sob Stress',
    category: 'Boss Fight',
    xp: 350,
    status: 'locked',
    duration: '90 min',
  },
];

export function SkillNodeGraph({
  nodes = DEFAULT_NODES,
  trackName = 'Trilha Backend Especialista',
}: SkillNodeGraphProps) {
  return (
    <div className="rounded-3xl border border-border-subtle bg-dark-surface-container p-6 lg:p-7 shadow-xl space-y-6">
      {/* Cabeçalho do Grafo de Competência */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-border-subtle">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-code uppercase font-bold tracking-wider text-secondary bg-secondary/10 px-2.5 py-0.5 rounded-full border border-secondary/30">
              Skill Stream
            </span>
            <span className="text-xs font-code text-dark-on-surface-variant">• 5 Fases Sequenciais</span>
          </div>
          <h2 className="font-headline font-bold text-lg text-white">
            {trackName}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-code text-dark-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            <span className="text-white">2 Dominadas</span>
            <span className="mx-1 text-border-subtle">|</span>
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-white">1 Ativa</span>
            <span className="mx-1 text-border-subtle">|</span>
            <span className="w-2 h-2 rounded-full bg-border-strong" />
            <span>2 Bloqueadas</span>
          </div>

          <Link
            href="/courses"
            className="text-xs font-code text-tertiary hover:underline flex items-center gap-1 shrink-0 font-semibold"
          >
            <span>Ver mapa completo</span>
            <MaterialIcon name="arrow_forward" className="text-xs" />
          </Link>
        </div>
      </div>

      {/* Sequência Interativa de Nós Técnicos */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
        {nodes.map((node) => {
          const isCompleted = node.status === 'completed';
          const isActive = node.status === 'active';
          const isLocked = node.status === 'locked';

          return (
            <div
              key={node.id}
              className={`group relative rounded-2xl p-4 transition-all duration-300 flex flex-col justify-between ${
                isActive
                  ? 'bg-dark-surface-container-high border-2 border-primary shadow-[0_0_20px_rgba(130,87,229,0.35)] ring-1 ring-secondary/50 scale-[1.02]'
                  : isCompleted
                  ? 'bg-dark-surface-container-low border border-border-subtle hover:border-secondary/50 hover:bg-dark-surface-container'
                  : 'bg-dark-surface border border-border-subtle/50 opacity-60 hover:opacity-85'
              }`}
            >
              {/* Topo do Nó: Fase + Status Badge */}
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-code uppercase tracking-wider text-dark-on-surface-variant font-semibold">
                  Fase 0{node.phase}
                </span>

                {isCompleted && (
                  <span className="w-6 h-6 rounded-full bg-secondary/15 text-secondary border border-secondary/40 flex items-center justify-center text-xs shadow-sm">
                    <MaterialIcon name="check" className="text-sm" />
                  </span>
                )}

                {isActive && (
                  <span className="px-2 py-0.5 rounded-full bg-primary/30 text-white border border-primary/50 text-[10px] font-code font-bold uppercase animate-pulse">
                    Em Jogo
                  </span>
                )}

                {isLocked && (
                  <span className="w-6 h-6 rounded-full bg-dark-surface border border-border-subtle text-dark-on-surface-variant flex items-center justify-center text-xs">
                    <MaterialIcon name="lock" className="text-xs" />
                  </span>
                )}
              </div>

              {/* Título e Categoria */}
              <div className="space-y-1.5 flex-1">
                <span className="text-[10px] font-code text-secondary uppercase tracking-wider block font-semibold">
                  {node.category}
                </span>
                <h3 className="font-body font-semibold text-xs leading-snug text-white line-clamp-2">
                  {node.title}
                </h3>
              </div>

              {/* Rodapé do Nó: Recompensa e Ação */}
              <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] font-code">
                <span className="text-brand-amber font-bold">+{node.xp} XP</span>

                {isActive ? (
                  <Link
                    href="/ide"
                    className="text-secondary font-bold flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <span>Abrir</span>
                    <MaterialIcon name="play_arrow" className="text-xs" />
                  </Link>
                ) : isCompleted ? (
                  <span className="text-secondary font-semibold text-[10px]">Dominado</span>
                ) : (
                  <span className="text-dark-on-surface-variant text-[10px]">{node.duration}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
