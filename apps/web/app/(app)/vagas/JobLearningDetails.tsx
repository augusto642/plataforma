'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getJobLearning, safeJobSourceUrl, type JobLearning, type JobLearningActivity } from '../../lib/talent';
import { KnowledgeFeedback } from '../conhecimento/KnowledgeFeedback';
import { JobPracticeFeedback } from './JobPracticeFeedback';

const stateLabel: Record<JobLearningActivity['state'], string> = {
  passed: 'aprovada', evaluating: 'em avaliação', attempted: 'tentativa anterior',
  evaluation_error: 'erro na avaliação', not_started: 'não iniciada',
};
const levelLabel: Record<JobLearningActivity['courseLevel'], string> = {
  beginner: 'iniciante', junior: 'júnior', mid: 'pleno',
  unclassified: 'não classificado', conflicting: 'classificações divergentes',
};
const fitLabel: Record<JobLearningActivity['levelFit'], string> = {
  same: 'mesmo nível da vaga', below: 'nível anterior ao da vaga',
  above: 'nível posterior ao da vaga', unknown: 'comparação indisponível',
};

export function JobLearningDetails({ jobId }: { jobId: string }) {
  const [result, setResult] = useState<JobLearning | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setResult(await getJobLearning(jobId));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Não foi possível carregar as práticas.');
    } finally {
      setLoading(false);
    }
  }

  return <div className="mt-3">
    <button type="button" onClick={load} disabled={loading} className="text-sm text-[#b89bff] underline">
      {loading ? 'Carregando práticas…' : result ? 'Atualizar práticas' : 'Ver habilidades e práticas'}
    </button>
    {error && <p role="alert" className="mt-2 text-sm text-red-400">{error}</p>}
    {result && <JobLearningContent result={result} />}
  </div>;
}

export function JobLearningContent({ result }: { result: JobLearning }) {
  const sourceUrl = safeJobSourceUrl(result.job.externalUrl);
  return <div className="mt-3 space-y-3 text-sm">
      <p className="text-zinc-400">
        Fonte: {result.job.company?.name ?? (result.job.source === 'aggregated' ? 'vaga agregada' : 'empresa parceira')} ·
        data registrada: {new Date(result.job.postedAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })} ·
        válida até: {new Date(result.job.expiresAt).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}.
        {sourceUrl ? <> <a href={sourceUrl} target="_blank" rel="noreferrer" className="underline">Ver fonte</a></> : ' Link da fonte não disponível.'}
      </p>
      <p className="text-zinc-400">O feedback de cada prática é opcional e registra vaga, requisito, prática, resposta e data, sem ID de usuário ou código.</p>
      <p className="text-zinc-400">
        Comparamos as habilidades cadastradas para esta vaga com as tags das suas submissões normais aprovadas.
        Usamos tags iguais e equivalências explícitas de nomes; isso não comprova domínio nem garante contratação.
        A comparação de nível usa a classificação do curso em trilhas publicadas, não mede a profundidade da habilidade.
      </p>
      {(result.activitiesTruncated || result.evidenceTruncated || result.requirementsTruncated) && <p>A busca foi limitada; outras habilidades, práticas ou evidências podem não aparecer.</p>}
      {!result.requirements.length && <p>Esta vaga não tem habilidades cadastradas.</p>}
      {result.requirements.map((requirement) => {
        const items = [...requirement.activities, ...requirement.projects];
        const nextId = items.find((item) => item.state !== 'passed' && item.state !== 'evaluating')?.id;
        return <section key={requirement.skill} className="rounded border border-zinc-800 p-3">
        <strong>{requirement.skill}</strong>
        <p>{requirement.evidence === 'passed' ? 'Há atividade aprovada com uma tag correspondente.'
          : requirement.evidence === 'unknown' ? 'Não foi possível verificar todo o histórico.'
            : 'Nenhuma aprovação com tag correspondente foi encontrada.'}</p>
        {requirement.evidenceLevels.length > 0 && <p>Níveis dos cursos com aprovação: {requirement.evidenceLevels.map((level) => levelLabel[level]).join(', ')}.</p>}
        {items.map((item) =>
          <div key={item.id}>
          <p>
            {item.id === nextId && 'Próximo passo · '}
            <Link href={`/ide?course=${encodeURIComponent(item.courseId)}&activity=${encodeURIComponent(item.id)}`} className="text-[#b89bff] underline">
              {item.kind === 'project' ? 'Projeto' : 'Atividade'}: {item.title}
            </Link> · {stateLabel[item.state]} · curso: {levelLabel[item.courseLevel]} ({fitLabel[item.levelFit]})
          </p>
          <JobPracticeFeedback jobId={result.job.id} activityId={item.id} skill={requirement.skill} />
          </div>)}
        {!requirement.activities.length && !requirement.projects.length && <p>Nenhuma prática relacionada disponível nos seus cursos ou na biblioteca pública.</p>}
      </section>;
      })}
      <KnowledgeFeedback kind="job_recommendation" />
  </div>;
}
