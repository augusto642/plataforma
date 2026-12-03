'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface LumiCompanionWidgetProps {
  initialPromptQuota?: number;
  maxPromptQuota?: number;
  currentTip?: string;
  isPro?: boolean;
}

export function LumiCompanionWidget({
  initialPromptQuota = 4,
  maxPromptQuota = 5,
  currentTip = 'Ao implementar o mutex com Redis, você considerou o que acontece se o processo cair antes de liberar o TTL?',
  isPro = false,
}: LumiCompanionWidgetProps) {
  const [question, setQuestion] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [response, setResponse] = useState<string | null>(null);

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setIsSubmitting(true);
    // Simulação socrática instantânea de alta fidelidade
    setTimeout(() => {
      setResponse(
        `Ótima reflexão! Considere: se o TTL expirar antes do processamento terminar, uma segunda execução concorrente poderá adquirir a chave. Como você pode estender o lease de forma segura?`,
      );
      setIsSubmitting(false);
      setQuestion('');
    }, 700);
  };

  return (
    <div className="rounded-3xl border border-border-subtle bg-dark-surface-container p-5 lg:p-6 shadow-xl relative overflow-hidden space-y-4">
      {/* Glow de inteligência artificial da marca */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-primary/15 rounded-full blur-3xl pointer-events-none" />

      {/* Topo: Identidade do Mascote Lumi */}
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <Image
              src="/images/stitch/tutor-cat.png"
              alt="Mascote Lumi - Tutora de IA"
              width={46}
              height={46}
              className="w-11 h-11 rounded-2xl object-cover border-2 border-primary shadow-[0_0_15px_rgba(130,87,229,0.4)]"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-secondary border-2 border-dark-surface-container animate-pulse" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-headline font-bold text-white text-sm">Lumi</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-primary/20 text-secondary font-code font-bold border border-primary/40">
                Guia Socrático
              </span>
            </div>
            <p className="text-[11px] font-code text-dark-on-surface-variant">Analisando seus testes no sandbox</p>
          </div>
        </div>

        {/* Quota de prompts diários */}
        <div className="text-right">
          <span className="text-[10px] font-code uppercase text-dark-on-surface-variant block">Quotas Diárias</span>
          <span className="text-xs font-code font-bold text-secondary">
            {isPro ? '∞ Ilimitado Pro' : `${initialPromptQuota}/${maxPromptQuota} restantes`}
          </span>
        </div>
      </div>

      {/* Insight Socrático Dinâmico (Balão de Fala Minimalista) */}
      <div className="rounded-2xl border border-border-subtle bg-dark-surface-container-low p-4 space-y-2 relative">
        <div className="flex items-center gap-2 text-[10px] font-code uppercase tracking-wider text-primary font-semibold">
          <MaterialIcon name="psychology" className="text-sm text-secondary" />
          <span>Provocação Didática de Hoje</span>
        </div>
        <p className="text-xs font-code text-dark-on-surface leading-relaxed italic">
          &ldquo;{response || currentTip}&rdquo;
        </p>
      </div>

      {/* Mini formulário para perguntar a Lumi */}
      <form onSubmit={handleAsk} className="space-y-2">
        <div className="relative">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Dúvida sobre o código ou lógica? Pergunte a Lumi..."
            className="w-full pl-3.5 pr-20 py-2.5 rounded-xl bg-dark-surface-container-low border border-border-subtle focus:border-primary focus:outline-none text-xs font-code text-white placeholder-dark-on-surface-variant transition-all"
          />
          <button
            type="submit"
            disabled={isSubmitting || !question.trim()}
            className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg bg-gradient-to-r from-primary to-[#632cd6] hover:from-[#996DFF] hover:to-primary disabled:opacity-40 text-white text-[11px] font-code font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
          >
            {isSubmitting ? (
              <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Enviar</span>
                <MaterialIcon name="arrow_upward" className="text-xs text-secondary" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Link para o Sandbox completo */}
      <div className="flex items-center justify-between pt-1 text-[11px] font-code">
        <span className="text-dark-on-surface-variant">Método Socrático com IA</span>
        <Link href="/ide" className="text-secondary hover:underline flex items-center gap-1 font-semibold">
          <span>Abrir chat no editor</span>
          <MaterialIcon name="open_in_new" className="text-xs" />
        </Link>
      </div>
    </div>
  );
}
