'use client';

import React, { useState } from 'react';
import { MaterialIcon } from '../../../../components/MaterialIcon';

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  xp: number;
  current: number;
  target: number;
  completed: boolean;
  type: 'code' | 'review' | 'interview';
}

const DEFAULT_QUESTS: QuestItem[] = [
  {
    id: 'quest-1',
    title: 'Compilar 3 desafios com zero falhas',
    description: 'Submeta testes com 100% de asserções aprovadas no sandbox.',
    xp: 60,
    current: 3,
    target: 3,
    completed: true,
    type: 'code',
  },
  {
    id: 'quest-2',
    title: 'Consultar Lumi para análise socrática',
    description: 'Receba uma provocação didática para aprimorar seu código.',
    xp: 40,
    current: 1,
    target: 1,
    completed: true,
    type: 'review',
  },
  {
    id: 'quest-3',
    title: 'Resolver 1 rodada no Simulador de Entrevista',
    description: 'Treine live coding ou perguntas técnicas de arquitetura.',
    xp: 100,
    current: 0,
    target: 1,
    completed: false,
    type: 'interview',
  },
];

export function DailyQuestsWidget() {
  const [quests, setQuests] = useState<QuestItem[]>(DEFAULT_QUESTS);
  const [claimed, setClaimed] = useState(false);
  const [claiming, setClaiming] = useState(false);

  const completedCount = quests.filter((q) => q.completed).length;
  const allCompleted = completedCount === quests.length;

  const handleClaim = () => {
    if (claimed || claiming) return;
    setClaiming(true);
    setTimeout(() => {
      setClaimed(true);
      setClaiming(false);
    }, 600);
  };

  return (
    <div className="rounded-3xl border border-border-subtle bg-dark-surface-container p-5 lg:p-6 shadow-xl space-y-4">
      {/* Header do Widget */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <MaterialIcon name="checklist" className="text-secondary text-lg" />
          <h3 className="font-headline font-bold text-sm text-white">Missões de Hoje</h3>
        </div>
        <span className="text-[11px] font-code text-tertiary bg-tertiary/10 px-2 py-0.5 rounded border border-tertiary/30">
          Reset em 12h 45m
        </span>
      </div>

      {/* Barra de Progresso Geral das Missões */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-code">
          <span className="text-dark-on-surface-variant">Conclusão Diária</span>
          <span className="text-white font-bold">
            {completedCount} de {quests.length} cumpridas
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-dark-surface border border-border-subtle overflow-hidden p-0.5">
          <div
            className="h-full rounded-full bg-gradient-to-r from-primary via-[#A379FF] to-secondary transition-all duration-300"
            style={{ width: `${(completedCount / quests.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Lista das Missões */}
      <div className="space-y-2.5">
        {quests.map((quest) => (
          <div
            key={quest.id}
            className={`p-3 rounded-2xl border transition-all ${
              quest.completed
                ? 'bg-dark-surface-container-low border-secondary/40 text-white'
                : 'bg-dark-surface border-border-subtle text-dark-on-surface-variant'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span
                  className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs mt-0.5 shrink-0 ${
                    quest.completed
                      ? 'bg-secondary/20 text-secondary border border-secondary/50 font-bold'
                      : 'bg-dark-surface-container-low text-dark-on-surface-variant border border-border-subtle'
                  }`}
                >
                  {quest.completed ? '✓' : ''}
                </span>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {quest.title}
                  </h4>
                  <p className="text-[11px] font-body text-dark-on-surface-variant leading-tight">
                    {quest.description}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0 font-code">
                <span className="text-xs font-bold text-brand-amber">+{quest.xp} XP</span>
                <span className="block text-[10px] text-dark-on-surface-variant">
                  {quest.current}/{quest.target}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Botão de Resgate de Recompensa */}
      <div className="pt-2">
        {claimed ? (
          <div className="w-full py-2.5 rounded-xl bg-secondary/15 border border-secondary/40 text-secondary text-xs font-code font-bold flex items-center justify-center gap-2">
            <MaterialIcon name="verified" className="text-sm" />
            <span>Recompensa de +100 XP Resgatada!</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleClaim}
            disabled={!allCompleted || claiming}
            className={`w-full py-2.5 rounded-xl text-xs font-code font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              allCompleted
                ? 'bg-gradient-to-r from-primary to-secondary text-white shadow-[0_0_15px_rgba(130,87,229,0.35)] hover:brightness-110 active:scale-[0.99]'
                : 'bg-dark-surface text-dark-on-surface-variant border border-border-subtle cursor-not-allowed opacity-60'
            }`}
          >
            {claiming ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <MaterialIcon name="card_giftcard" className="text-sm" />
                <span>
                  {allCompleted ? 'Resgatar Bônus Diário (+100 XP)' : 'Complete as missões para o bônus'}
                </span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
