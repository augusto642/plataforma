'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../../lib/apiClient';
import { CAREER_GOALS, PRIMARY_TECHNOLOGIES } from '../../register/data/registrationOptions';
import { KnowledgeFeedback } from '../../conhecimento/KnowledgeFeedback';

type Recommendation = {
  signal: { skill: string; mentions: number; sampleSize: number; sources: string[]; sourceUrls: string[]; collectedAt: string };
  topics: string[];
  progress: Array<{ topic: string; title: string; attempts: number; lastSeen: string | null; weakSpot: boolean }>;
  practice: { id: string; courseId: string; title: string } | null;
  practiceUnavailableReason: string | null;
  lessons: Array<{ id: string; title: string; courseName: string; summary: string }>;
  entries: Array<{ slug: string; title: string; version: number; summary: string; courseName: string; lessonTitle: string }>;
  projects: Array<{ id: string; courseId: string; title: string }>;
  repositories: Array<{ id: string; title: string; url: string; author: string | null; license: string | null; topics: string[] }>;
};

type Result = {
  status: 'ready' | 'no_market_evidence' | 'investigation_unavailable';
  objective?: { careerGoals: string[]; primaryTechnology: string | null } | null;
  recommendations?: Recommendation[];
  omittedSignals?: number;
};

export function PersonalizedRecommendations() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch('/dynamic-track/me/recommendations', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('unavailable');
        return response.json() as Promise<Result>;
      })
      .then((data) => { if (active) setResult(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);

  return <section className="mb-8 space-y-4 text-sm text-zinc-300" aria-label="Recomendações baseadas em evidências">
    <h3 className="font-bold uppercase">Recomendações baseadas em evidências</h3>
    {error && <p role="alert">Não foi possível carregar as recomendações agora.</p>}
    {!error && !result && <p role="status">Carregando recomendações…</p>}
    {result && <RecommendationResults result={result} />}
  </section>;
}

export function RecommendationResults({ result }: { result: Result }) {
  return <>
    {result.status === 'investigation_unavailable' && <p>A investigação da sua trilha ainda não está pronta.</p>}
    {result?.objective && <p>
      Objetivos informados: {result.objective.careerGoals.map((goal) => CAREER_GOALS.find((item) => item.id === goal)?.title ?? goal).join(', ') || 'não informados'}.
      {' '}Tecnologia escolhida: {PRIMARY_TECHNOLOGIES.find((item) => item.id === result.objective?.primaryTechnology)?.title ?? 'não informada'}.
    </p>}
    {result?.status === 'no_market_evidence' && <p>Não há sinais de vagas disponíveis nesta investigação. Nenhuma recomendação de mercado foi gerada.</p>}
    {result?.status === 'ready' && <>
      <p>Os vínculos usam temas em comum. Primeiro aparecem pontos de atenção no histórico, depois temas sem histórico e, por fim, temas com tentativas sem alerta. Ausência de histórico não indica dificuldade. A pesquisa pode incluir páginas de busca, não apenas vagas. Esses sinais não comprovam domínio, adequação a uma vaga ou qualidade de um repositório.</p>
      {result.recommendations?.map((item, index) => <article key={`${item.signal.skill}-${index}`} className="space-y-2 rounded-xl border border-zinc-800 p-4">
        <h4 className="font-bold text-white">{item.signal.skill}</h4>
        <p>Pesquisa sobre vagas: {item.signal.mentions} de {item.signal.sampleSize} documentos mencionam esta habilidade · {item.signal.sources.join(', ')} · coleta em {new Date(item.signal.collectedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}.</p>
        {item.signal.sourceUrls.length > 0 && <p>Fontes: {item.signal.sourceUrls.map((url, i) => <span key={url}>
          {i > 0 && ' · '}<a className="text-[#b89bff] underline" href={url} target="_blank" rel="noopener noreferrer">Fonte {i + 1}</a>
        </span>)}</p>}
        {!item.signal.sourceUrls.length && <p>Links individuais das fontes não disponíveis.</p>}
        <p>Temas relacionados: {item.topics.join(', ') || 'nenhum vínculo disponível'}.</p>
        {item.progress.length > 0 ? item.progress.map((progress) => <p key={progress.topic}>
          {progress.title}: {progress.attempts === 0 ? 'sem submissões avaliadas' : `${progress.attempts} submissão(ões) avaliada(s)${progress.weakSpot ? '; ponto de atenção no histórico' : ''}`}.
        </p>) : <p>Sem histórico mapeado para estes temas.</p>}
        {item.practice ? <Link className="block text-[#b89bff] underline" href={`/ide?course=${encodeURIComponent(item.practice.courseId)}&activity=${encodeURIComponent(item.practice.id)}`}>
          Prática relacionada: {item.practice.title}
        </Link> : <p>{item.practiceUnavailableReason ?? 'Nenhuma prática relacionada disponível.'}</p>}
        <div>
          <strong>Conhecimento revisado</strong>
          {!item.lessons.length && !item.entries.length && <p>Nenhum conteúdo relacionado disponível.</p>}
          {item.lessons.map((lesson) => <p key={lesson.id}><Link className="underline" href={`/conhecimento?tipo=lesson&id=${encodeURIComponent(lesson.id)}`}>{lesson.title}</Link> · {lesson.courseName} · {lesson.id}: {lesson.summary}</p>)}
          {item.entries.map((entry) => <p key={entry.slug}><Link className="underline" href={`/conhecimento?tipo=entry&id=${encodeURIComponent(entry.slug)}`}>{entry.title}</Link> · {entry.slug} · v{entry.version}{entry.courseName ? ` · ${entry.courseName}` : ''}{entry.lessonTitle ? ` · ${entry.lessonTitle}` : ''}: {entry.summary}</p>)}
        </div>
        <div>
          <strong>Projetos finais nos seus cursos</strong>
          {!item.projects.length && <p>Nenhum projeto final relacionado encontrado na amostra dos seus cursos.</p>}
          {item.projects.map((project) => <p key={project.id}><Link className="text-[#b89bff] underline" href={`/ide?course=${encodeURIComponent(project.courseId)}&activity=${encodeURIComponent(project.id)}`}>{project.title}</Link></p>)}
        </div>
        <div>
          <strong>Repositórios revisados para consulta</strong>
          {!item.repositories.length && <p>Nenhum repositório publicado com estes temas.</p>}
          {item.repositories.map((repo) => <p key={repo.id}>
            <a className="text-[#b89bff] underline" href={repo.url} target="_blank" rel="noopener noreferrer">{repo.title}</a>
            {' '}· {repo.author || 'autor não informado'} · licença: {repo.license || 'não informada'} · temas: {repo.topics.join(', ')}.
          </p>)}
        </div>
      </article>)}
      {!!result.omittedSignals && <p>São exibidos os primeiros 12 sinais registrados; outros {result.omittedSignals} não aparecem neste painel.</p>}
      <KnowledgeFeedback kind="recommendation" />
    </>}
  </>;
}
