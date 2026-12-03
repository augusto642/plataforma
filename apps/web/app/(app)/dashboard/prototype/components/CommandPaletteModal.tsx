'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MaterialIcon } from '../../../../components/MaterialIcon';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  category: string;
  icon: string;
  shortcut?: string;
  action: () => void;
}

export function CommandPaletteModal({ isOpen, onClose }: CommandPaletteModalProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const commands: CommandItem[] = [
    {
      id: 'cmd-ide',
      title: 'Abrir Sandbox IDE (Monaco)',
      category: 'Ambiente de Código',
      icon: 'terminal',
      shortcut: 'G I',
      action: () => router.push('/ide'),
    },
    {
      id: 'cmd-interview',
      title: 'Iniciar Simulador de Entrevista com IA',
      category: 'Treinamento',
      icon: 'mic',
      shortcut: 'G E',
      action: () => router.push('/entrevista'),
    },
    {
      id: 'cmd-tower',
      title: 'Explorar Torre do Conhecimento 3D',
      category: 'Gamificação',
      icon: 'domain',
      shortcut: 'G T',
      action: () => router.push('/torre'),
    },
    {
      id: 'cmd-courses',
      title: 'Ver Catálogo de Cursos & Ementas',
      category: 'Conteúdo',
      icon: 'menu_book',
      shortcut: 'G C',
      action: () => router.push('/courses'),
    },
    {
      id: 'cmd-leaderboard',
      title: 'Ranking da Liga Semanal',
      category: 'Social',
      icon: 'military_tech',
      shortcut: 'G L',
      action: () => router.push('/leaderboard'),
    },
    {
      id: 'cmd-profile',
      title: 'Meu Perfil & NexusDex TCG',
      category: 'Conta',
      icon: 'badge',
      shortcut: 'G P',
      action: () => router.push('/profile'),
    },
  ];

  const filtered = commands.filter((cmd) =>
    cmd.title.toLowerCase().includes(search.toLowerCase()) ||
    cmd.category.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-md animate-fadeIn">
      <div
        className="relative w-full max-w-xl rounded-2xl border border-border-subtle bg-dark-surface-container shadow-[0_25px_60px_rgba(0,0,0,0.8)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra de Pesquisa */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border-subtle bg-dark-surface-container-low">
          <MaterialIcon name="search" className="text-xl text-primary" />
          <input
            type="text"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Digite um comando, curso ou destino... (ex: Sandbox, Torre, Liga)"
            className="w-full bg-transparent text-sm font-code text-white placeholder-dark-on-surface-variant focus:outline-none"
          />
          <kbd className="px-2 py-0.5 rounded bg-dark-surface border border-border-subtle text-[10px] font-code text-dark-on-surface-variant">
            ESC
          </kbd>
        </div>

        {/* Lista de Comandos */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length > 0 ? (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-dark-surface-container-high text-left transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-dark-surface-container-low group-hover:bg-primary/20 text-primary flex items-center justify-center transition-colors">
                    <MaterialIcon name={cmd.icon} className="text-base" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-white group-hover:text-secondary transition-colors">
                      {cmd.title}
                    </div>
                    <div className="text-[10px] font-code text-dark-on-surface-variant">
                      {cmd.category}
                    </div>
                  </div>
                </div>

                {cmd.shortcut && (
                  <span className="text-[10px] font-code text-dark-on-surface-variant bg-dark-surface px-2 py-0.5 rounded border border-border-subtle">
                    {cmd.shortcut}
                  </span>
                )}
              </button>
            ))
          ) : (
            <div className="py-8 text-center text-xs font-code text-dark-on-surface-variant">
              Nenhum comando correspondente encontrado para &ldquo;{search}&rdquo;.
            </div>
          )}
        </div>

        {/* Rodapé de Dicas de Teclado */}
        <div className="px-4 py-2 border-t border-border-subtle bg-dark-surface-container-low flex items-center justify-between text-[11px] font-code text-dark-on-surface-variant">
          <span>Navegue com setas ou atalhos rápidos</span>
          <span>Nexus Code • Quick Launch</span>
        </div>
      </div>
    </div>
  );
}
