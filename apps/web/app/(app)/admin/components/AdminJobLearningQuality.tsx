'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';

export type Coverage = {
  jobsTruncated: boolean; activitiesTruncated: boolean;
  jobs: Array<{ id: string; title: string; level: string; requirementsTruncated: boolean;
    requirements: Array<{ skill: string; activities: number; projects: number;
      samples: Array<{ id: string; title: string; courseTitle: string; kind: 'activity' | 'project' }> }> }>;
};
export type Feedback = {
  windowDays: number; minimumResponses: number; truncated: boolean;
  recommendations: Array<{ jobId: string; jobTitle: string | null; activityId: string; activityTitle: string | null;
    skill: string; helpful: number; notHelpful: number }>;
};

export function AdminJobLearningQuality() {
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [coverageError, setCoverageError] = useState(false);
  const [feedbackError, setFeedbackError] = useState(false);
  useEffect(() => {
    let active = true;
    void apiFetch('/talent/job-learning/coverage', { cache: 'no-store' }).then(async (res) => {
      if (!res.ok) throw new Error('coverage unavailable');
      return res.json() as Promise<Coverage>;
    }).then((data) => { if (active) setCoverage(data); }).catch(() => { if (active) setCoverageError(true); });
    void apiFetch('/talent/job-learning/feedback/summary', { cache: 'no-store' }).then(async (res) => {
      if (!res.ok) throw new Error('feedback unavailable');
      return res.json() as Promise<Feedback>;
    }).then((data) => { if (active) setFeedback(data); }).catch(() => { if (active) setFeedbackError(true); });
    return () => { active = false; };
  }, []);
  return <section className="space-y-3 rounded-2xl border border-[#27272A] bg-[#121217] p-6 text-sm text-zinc-300">
    <h3 className="font-bold text-white">Cobertura e feedback de vagas</h3>
    <p>Contagem de tags em todo o catálogo, não garantia de relevância, profundidade ou acesso por aluno. A curadoria deve revisar cada associação.</p>
    {coverageError && <p role="alert">Não foi possível consultar a cobertura.</p>}
    {!coverage && !coverageError && <p role="status">Carregando cobertura…</p>}
    {coverage && <CoverageResults coverage={coverage} />}
    <h4 className="font-semibold text-white">Feedback por recomendação</h4>
    {feedbackError && <p role="alert">Feedback detalhado indisponível. Verifique a migration de feedback de vagas.</p>}
    {!feedback && !feedbackError && <p role="status">Carregando feedback…</p>}
    {feedback && <FeedbackResults feedback={feedback} />}
  </section>;
}

export function CoverageResults({ coverage }: { coverage: Coverage }) {
  return <>
      {(coverage.jobsTruncated || coverage.activitiesTruncated) && <p>A consulta foi limitada; as contagens podem estar incompletas.</p>}
      {!coverage.jobs.length && <p>Não há vagas abertas no catálogo consultado.</p>}
      {coverage.jobs.map((job) => <details key={job.id}>
        <summary>{job.title} · {job.level}</summary>
        {job.requirementsTruncated && <p>Lista de requisitos limitada.</p>}
        {!job.requirements.length && <p>Sem habilidades cadastradas.</p>}
        {job.requirements.map((item) => <div key={item.skill}>
          <p>{item.skill}: {item.activities} atividades · {item.projects} projetos{coverage.activitiesTruncated ? ' (amostra)' : ''}</p>
          {item.samples.map((sample) => <p key={sample.id} className="pl-4 text-zinc-400">
            {sample.kind === 'project' ? 'Projeto' : 'Atividade'}: {sample.title} · curso: {sample.courseTitle}
          </p>)}
          {item.activities + item.projects > item.samples.length && <p className="pl-4 text-zinc-400">Mostrando até duas atividades e dois projetos.</p>}
        </div>)}
      </details>)}
    </>;
}

export function FeedbackResults({ feedback }: { feedback: Feedback }) {
  return <>
      <p>Últimos {feedback.windowDays} dias; somente grupos com pelo menos {feedback.minimumResponses} respostas. Votos podem repetir e não substituem validação com alunos reais.</p>
      {feedback.truncated && <p>Resultados limitados aos 100 grupos com mais respostas.</p>}
      {!feedback.recommendations.length && <p>Nenhuma recomendação atingiu o mínimo de respostas.</p>}
      {feedback.recommendations.map((item) => <p key={`${item.jobId}:${item.activityId}:${item.skill}`}>
        {item.jobTitle ?? 'Vaga indisponível'} · {item.skill} · {item.activityTitle ?? 'Prática indisponível'}: {item.helpful} úteis · {item.notHelpful} não úteis.
      </p>)}
    </>;
}
