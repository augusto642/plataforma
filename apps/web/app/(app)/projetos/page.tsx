'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiClient } from '../../lib/apiClient';

interface Sprint {
  id: string;
  order: number;
  title: string;
  description: string;
  baseXp: number;
  tasks: string[];
}

interface GuidedProject {
  id: string;
  title: string;
  slug: string;
  description: string;
  level: string;
  prerequisites: Array<{ id: string; title: string; required?: boolean }>;
  techStack: string[];
  sprintsCount: number;
  sprints: Sprint[];
  userProgress?: {
    currentSprint: number;
    status: string;
    giteaRepoName?: string;
  } | null;
}

export default function ProjetosGuiadosPage() {
  const [projects, setProjects] = useState<GuidedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<GuidedProject | null>(null);
  const [starting, setStarting] = useState(false);
  const [startResult, setStartResult] = useState<{ repoUrl: string; repoName: string } | null>(null);

  async function loadProjects() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get('/guided-projects');
      if (!res.ok) throw new Error('Não foi possível carregar os projetos no momento.');
      const data: GuidedProject[] = await res.json();
      setProjects(data);
      setSelectedProject(data[0] ?? null);
    } catch {
      setError('Não foi possível carregar os projetos no momento.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadProjects();
  }, []);

  const handleStartProject = async (projectId: string) => {
    setStarting(true);
    setError(null);
    try {
      const res = await apiClient.post(`/guided-projects/${projectId}/start`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Falha ao provisionar projeto no Gitea');
      }
      const data = await res.json();
      setStartResult({ repoUrl: data.repoUrl, repoName: data.repoName });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070A12] text-[#F4F4F5] p-6 md:p-10 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        <nav aria-label="Modo de prática" className="flex flex-wrap gap-2 rounded-2xl border border-[#22293F] bg-[#0D111C] p-3 text-sm font-semibold">
          <Link href="/desafios" className="rounded-xl px-4 py-2 text-[#CBD5E1] hover:bg-[#161B2E]">Desafios práticos</Link>
          <Link href="/projetos" aria-current="page" className="rounded-xl bg-[#8257E5]/20 px-4 py-2 text-[#E9D5FF]">Projetos com repositório</Link>
        </nav>

        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#8257E5]/15 border border-[#8257E5]/35 text-[#C4B5FD] text-xs font-mono font-semibold mb-3">
            <span>Portfólio prático · Repositórios Gitea</span>
          </div>
          <h1 className="text-3xl font-semibold text-[#F4F4F5] tracking-tight font-brand">
            Projetos guiados por etapas
          </h1>
          <p className="text-[#94A3B8] text-sm mt-1 max-w-2xl">
            Explore os projetos disponíveis, consulte suas etapas e inicie um repositório para praticar.
          </p>
        </div>

        {loading ? (
          <div role="status" className="p-12 text-center text-[#94A3B8]">Carregando catálogo de projetos...</div>
        ) : error && !selectedProject ? (
          <div role="alert" className="p-8 rounded-2xl bg-[#0D111C] border border-[#F75A68]/30 text-[#F4F4F5]">
            <p>{error}</p>
            <button type="button" onClick={() => void loadProjects()} className="mt-4 rounded-xl bg-[#8257E5] px-4 py-2 text-sm font-semibold text-white">Tentar novamente</button>
          </div>
        ) : projects.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0D111C] border border-[#22293F] text-center text-[#94A3B8]">
            Nenhum projeto guiado disponível no momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Lista Lateral de Projetos */}
            <div className="space-y-3">
              <h2 className="text-xs font-mono font-semibold text-[#94A3B8] uppercase tracking-wider px-1">
                Catálogo Disponível
              </h2>
              {projects.map((p) => {
                const isSelected = selectedProject?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={starting}
                    onClick={() => {
                      setSelectedProject(p);
                      setStartResult(null);
                      setError(null);
                    }}
                    className={`w-full text-left p-4 rounded-xl border transition-colors disabled:opacity-50 ${
                      isSelected
                        ? 'bg-[#161B2E] border-[#8257E5]'
                        : 'bg-[#0D111C] border-[#22293F] hover:border-[#8257E5]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs uppercase font-mono font-semibold text-[#C4B5FD] tracking-wider">
                        Nível {p.level === 'mid' ? 'Pleno' : 'Júnior'}
                      </span>
                      <span className="text-[11px] text-[#94A3B8] font-mono">
                        {p.sprintsCount} sprints
                      </span>
                    </div>
                    <div className="font-semibold text-[#F4F4F5] text-sm mb-2">{p.title}</div>
                    <p className="text-xs text-[#94A3B8] mb-3">{p.description}</p>
                    <p className="text-xs text-[#C4B5FD] mb-3">
                      {p.userProgress?.status === 'in_progress'
                        ? `Sprint ${p.userProgress.currentSprint} em andamento`
                        : p.userProgress?.status === 'completed'
                          ? 'Concluído'
                          : p.userProgress ? 'Status indisponível' : 'Não iniciado'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {p.techStack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="px-2 py-0.5 rounded bg-[#090C14] border border-[#22293F] text-[10px] text-[#CBD5E1] font-mono"
                        >
                          {tech}
                        </span>
                      ))}
                      {p.techStack.length > 4 && (
                        <span className="px-1.5 py-0.5 text-[10px] text-[#94A3B8]">
                          +{p.techStack.length - 4}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Detalhes do Projeto Selecionado */}
            {selectedProject && (
              <div className="lg:col-span-2 space-y-6">
                <div className="p-6 rounded-2xl bg-[#0D111C] border border-[#22293F] space-y-6">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[#04D361]/10 text-[#04D361] border border-[#04D361]/30">
                        Nível {selectedProject.level === 'mid' ? 'Pleno' : 'Júnior'}
                      </span>
                      {selectedProject.userProgress?.status === 'in_progress' && (
                        <span className="text-xs font-semibold text-[#C4B5FD] bg-[#8257E5]/15 border border-[#8257E5]/35 px-3 py-1 rounded-full">
                          Sprint {selectedProject.userProgress.currentSprint} em andamento
                        </span>
                      )}
                    </div>
                    <h2 className="text-xl font-semibold text-[#F4F4F5] font-heading">
                      {selectedProject.title}
                    </h2>
                    <p className="text-sm text-[#CBD5E1] mt-2 leading-relaxed">
                      {selectedProject.description}
                    </p>
                  </div>

                  {/* Stack Tecnológica */}
                  <div>
                    <h3 className="text-xs font-mono font-semibold uppercase text-[#94A3B8] tracking-wider mb-2">
                      Stack Tecnológica & DevOps
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedProject.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="px-2.5 py-1 rounded-lg bg-[#161B2E] border border-[#22293F] text-xs font-medium text-[#CBD5E1] font-mono"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Checklist de Pré-requisitos Obrigatórios */}
                  <div className="p-5 rounded-xl bg-[#161B2E] border border-[#22293F] space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#F4F4F5]">
                        Checklist de Conhecimentos Básicos (Pré-requisitos)
                      </h3>
                    </div>
                    <p className="text-xs text-[#94A3B8]">
                      Para garantir uma experiência de aprendizado produtiva neste nível, os tópicos abaixo são necessários antes de codificar no repositório.
                    </p>
                    <ul className="space-y-2 mt-2">
                      {selectedProject.prerequisites.map((pr) => (
                        <li key={pr.id} className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
                          <span aria-hidden="true" className="text-[#C4B5FD]">•</span>
                          <span>{pr.title}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Sprints Conectadas ao Gitea */}
                  <div>
                    <h3 className="text-xs font-mono font-semibold uppercase text-[#94A3B8] tracking-wider mb-3">
                      Sprints e Entregas Contínuas
                    </h3>
                    <div className="space-y-3">
                      {selectedProject.sprints.map((s) => (
                        <div
                          key={s.id}
                          className="p-4 rounded-xl bg-[#090C14] border border-[#22293F] space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#F4F4F5] text-sm">
                              {s.title}
                            </span>
                            <span className="text-xs font-semibold text-[#C4B5FD] font-mono">
                              +{s.baseXp} XP Base
                            </span>
                          </div>
                          <p className="text-xs text-[#94A3B8]">{s.description}</p>
                          <div className="pt-1">
                            <ul className="list-disc list-inside space-y-1 text-[11px] text-[#94A3B8]">
                              {s.tasks.map((task, idx) => (
                                <li key={idx}>{task}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Alerta de Erro */}
                  {error && (
                    <div role="alert" className="p-3.5 rounded-xl bg-[#F75A68]/10 border border-[#F75A68]/30 text-[#F75A68] text-xs">
                      {error}
                    </div>
                  )}

                  {/* Repositório Provisionado */}
                  {startResult && (
                    <div className="p-4 rounded-xl bg-[#04D361]/10 border border-[#04D361]/30 text-[#04D361] space-y-2">
                      <div className="font-semibold text-sm">
                        Repositório no Gitea provisionado com sucesso!
                      </div>
                      <p className="text-xs text-[#CBD5E1]">
                        Clone o repositório na sua máquina para começar a desenvolver:
                      </p>
                      <div className="p-2.5 rounded-lg bg-[#090C14] font-mono text-xs text-[#F4F4F5] select-all border border-[#22293F]">
                        git clone {startResult.repoUrl}
                      </div>
                    </div>
                  )}

                  {/* Ação de Provisionamento */}
                  {!startResult && (
                    <button
                      type="button"
                      onClick={() => handleStartProject(selectedProject.id)}
                      disabled={starting}
                      className="w-full py-3.5 px-6 rounded-xl bg-[#8257E5] hover:brightness-110 text-white font-semibold text-sm transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {starting
                        ? 'Provisionando repositório e esteira CI...'
                        : 'Provisionar Repositório no Gitea & Iniciar'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
