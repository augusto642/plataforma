'use client';

import React, { useState, useMemo } from 'react';
import { GitRepository } from '../types';

interface RepositoriesTabProps {
  repos: GitRepository[];
}

export function RepositoriesTab({ repos }: RepositoriesTabProps) {
  const [query, setQuery] = useState('');
  const [selectedLang, setSelectedLang] = useState<string>('all');

  const filteredRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos.filter((repo) => {
      const matchesQuery =
        !q ||
        repo.name.toLowerCase().includes(q) ||
        repo.description.toLowerCase().includes(q) ||
        repo.language.toLowerCase().includes(q);

      const matchesLang =
        selectedLang === 'all' || repo.language.toLowerCase() === selectedLang.toLowerCase();

      return matchesQuery && matchesLang;
    });
  }, [repos, query, selectedLang]);

  const languages = ['all', 'Rust', 'TypeScript', 'Go', 'Wasm'];

  return (
    <div className="space-y-5">
      {/* FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B]"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar repositórios por nome ou stack..."
            aria-label="Buscar repositórios"
            className="w-full rounded-xl border border-[#16203A] bg-[#0B1021] py-2.5 pl-10 pr-4 text-xs text-white placeholder-[#64748B] outline-none transition-colors focus:border-[#8257E5]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {languages.map((lang) => {
            const isActive = selectedLang.toLowerCase() === lang.toLowerCase();
            return (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLang(lang)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#8257E5] bg-[#8257E5]/20 text-white'
                    : 'border-[#16203A] bg-[#0B1021] text-[#94A3B8] hover:border-[#334155] hover:text-white'
                }`}
              >
                {lang === 'all' ? 'Todos' : lang === 'Wasm' ? 'WebAssembly' : lang}
              </button>
            );
          })}
        </div>
      </div>

      {/* REPOS GRID */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredRepos.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-dashed border-[#16203A] bg-[#0B1021] p-12 text-center text-sm text-[#94A3B8]">
            Nenhum repositório encontrado com os filtros atuais.
          </div>
        ) : (
          filteredRepos.map((repo) => (
            <div
              key={repo.id}
              className="group flex flex-col justify-between rounded-2xl border border-[#16203A] bg-[#0B1021] p-5 transition-all hover:-translate-y-0.5 hover:border-[#8257E5]/60 motion-reduce:hover:translate-y-0"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <a
                    href={repo.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-w-0 items-center gap-2 font-mono text-sm font-bold text-[#00E5FF] transition-colors hover:text-white"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="shrink-0"
                    >
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                    <span className="truncate">{repo.name}</span>
                  </a>

                  {repo.isPinned && (
                    <span className="shrink-0 rounded-md border border-[#FFA116]/30 bg-[#FFA116]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FFA116]">
                      PINNED
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[#94A3B8]">{repo.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#16203A] pt-3.5 font-mono text-xs text-[#94A3B8]">
                <div className="flex items-center gap-2 font-medium text-[#E2E8F0]">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: repo.langColor }}
                  />
                  <span>{repo.language === 'Wasm' ? 'WebAssembly' : repo.language}</span>
                </div>

                <div className="flex items-center gap-3.5">
                  <span className="inline-flex items-center gap-1">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="#FFA116">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    {repo.stars}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="18" cy="18" r="3" />
                      <circle cx="6" cy="6" r="3" />
                      <path d="M13 6h3a2 2 0 0 1 2 2v7" />
                      <line x1="6" y1="9" x2="6" y2="21" />
                    </svg>
                    {repo.forks}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
