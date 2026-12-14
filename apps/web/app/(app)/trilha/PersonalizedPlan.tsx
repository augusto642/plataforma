'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '../../lib/apiClient';
import { CAREER_GOALS, PRIMARY_TECHNOLOGIES } from '../register/data/registrationOptions';
import { KnowledgeContext } from '../ide/components/KnowledgeContext';
import { courseLevels, courseLevelLabels, type CourseLevel } from '../../lib/catalogTracks';

type Objective = { careerGoals: string[]; primaryTechnology: string | null; experienceLevel?: 'beginner' | 'junior' | 'mid' | 'senior' | null } | null;
type Step = { id: string; title: string; kind: 'activity' | 'project'; topics: string[]; state: 'passed' | 'attempted' | 'evaluating' | 'evaluation_error' | 'not_started' };
type Course = { id: string; slug: string; title: string; level?: CourseLevel | null } & (
  | { access: 'enrollment_required' }
  | { access: 'accessible'; enrolled: boolean; steps: Step[]; truncated: boolean }
);
type Catalog = { objective: Objective; catalog: Array<{ slug: string; title: string }>; tracksTruncated: boolean };
type Plan =
  | { status: 'investigation_unavailable'; investigationStatus: string }
  | ({ status: 'course_unavailable' } & Catalog)
  | ({ status: 'track_unavailable' } & Catalog)
  | ({ status: 'ready'; selectedTrack: { slug: string; title: string } | null; courses: Course[]; coursesTruncated: boolean;
      next: { kind: 'activity'; courseId: string; activityId: string } | { kind: 'enrollment' | 'empty' | 'truncated'; courseId: string } | null;
      profilePractice?: { courseId: string; activityId: string; title: string; technology: string; level: CourseLevel | null; levelMatches: boolean } | null;
      reviews: Array<{ courseId: string; activityId: string; title: string; dueAt: string }> } & Catalog);

const stateLabels: Record<Step['state'], string> = {
  passed: 'Aprovada', attempted: 'Tentativa não aprovada', evaluating: 'Envio com avaliação pendente',
  evaluation_error: 'Falha na avaliação', not_started: 'Ainda não iniciada',
};

const levelGuidance: Record<CourseLevel, string> = {
  beginner: 'Prática de fundamentos em exercícios disponíveis.',
  junior: 'Transição para Git e Gitea quando houver atividades correspondentes.',
  mid: 'Projetos com frameworks e ferramentas quando houver atividades correspondentes.',
};

export function PersonalizedPlan() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const readSelection = () => setSelected(new URLSearchParams(window.location.search).get('plano') ?? '');
    readSelection();
    window.addEventListener('popstate', readSelection);
    return () => window.removeEventListener('popstate', readSelection);
  }, []);
  useEffect(() => {
    if (selected === null) return;
    let active = true;
    setError(false);
    setPlan(null);
    const query = selected ? `?track=${encodeURIComponent(selected)}` : '';
    void apiFetch(`/dynamic-track/me/plan${query}`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('plan unavailable');
        return response.json() as Promise<Plan>;
      })
      .then((data) => { if (active) setPlan(data); })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [retry, selected]);

  function chooseTrack(slug: string) {
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set('plano', slug);
    else url.searchParams.delete('plano');
    window.history.replaceState(window.history.state, '', url);
    setSelected(slug);
  }

  return <section aria-label="Plano personalizado" className="my-6 space-y-3 rounded-xl border border-[#303750] bg-[#0D111C] p-5 text-sm text-zinc-300">
    <h2 className="text-lg font-bold text-white">Seu plano de aprendizagem</h2>
    {!plan && !error && <p role="status">Carregando seu plano…</p>}
    {error && <div role="alert">Não foi possível carregar seu plano. <button type="button" className="text-purple-300 underline" onClick={() => setRetry((value) => value + 1)}>Tentar novamente</button>{selected && <> · <button type="button" className="text-purple-300 underline" onClick={() => chooseTrack('')}>Voltar ao curso sugerido</button></>}</div>}
    {plan && plan.status !== 'investigation_unavailable' && <label className="block">
      Acompanhar
      <select value={selected ?? ''} onChange={(event) => chooseTrack(event.target.value)} className="mt-1 block w-full rounded border border-zinc-700 bg-zinc-900 p-2 text-white">
        <option value="">Curso inicial sugerido</option>
        {selected && !plan.catalog.some((track) => track.slug === selected) && <option value={selected}>{plan.status === 'ready' ? plan.selectedTrack?.title ?? selected : selected}</option>}
        {plan.catalog.map((track) => <option key={track.slug} value={track.slug}>{track.title}</option>)}
      </select>
      {plan.tracksTruncated && <span className="block text-xs text-zinc-400">Mostrando as primeiras 100 trilhas do catálogo.</span>}
    </label>}
    {plan && <PersonalizedPlanContent plan={plan} />}
  </section>;
}

export function PersonalizedPlanContent({ plan }: { plan: Plan }) {
  if (plan.status === 'investigation_unavailable') return <p>Sua investigação ainda não está pronta. <Link className="text-purple-300 underline" href="/trilha/sugerida">Ver sugestão de trilha</Link></p>;
  const objectiveText = plan.objective?.careerGoals.map((goal) => CAREER_GOALS.find((item) => item.id === goal)?.title ?? goal).join(', ') || 'não informado';
  const technology = PRIMARY_TECHNOLOGIES.find((item) => item.id === plan.objective?.primaryTechnology)?.title ?? 'não informada';
  if (plan.status === 'course_unavailable') return <p>Objetivo: {objectiveText}. O curso inicial sugerido ainda não está disponível; você pode escolher uma trilha publicada acima.</p>;
  if (plan.status === 'track_unavailable') return <p>A trilha escolhida não está disponível. Selecione outra opção.</p>;
  const course = plan.next ? plan.courses.find((item) => item.id === plan.next?.courseId) : undefined;
  const next = plan.next?.kind === 'activity' && course?.access === 'accessible'
    ? course.steps.find((step) => step.id === (plan.next?.kind === 'activity' ? plan.next.activityId : '')) : undefined;
  return <div className="space-y-3">
    <p>Objetivo: {objectiveText} · Tecnologia: {technology}.</p>
    <p>{plan.selectedTrack ? `Trilha escolhida: ${plan.selectedTrack.title}.` : 'Plano do curso inicial sugerido.'}</p>
    <p>A ordem vem do catálogo e as sugestões mudam conforme seus envios; aprovação não comprova domínio. Escolher uma trilha não cria matrículas.</p>
    {plan.selectedTrack && <div>
      <p className="font-bold text-white">Níveis da jornada</p>
      <p>A sequência é orientativa e não bloqueia o acesso. A curadoria define o nível de cada curso; os projetos finais pertencem ao curso correspondente.</p>
      <ol className="mt-2 space-y-1">
        {courseLevels.map((level) => {
          const count = plan.courses.filter((item) => item.level === level).length;
          return <li key={level}>{courseLevelLabels[level]}: {count ? `${count} ${count === 1 ? 'curso' : 'cursos'} na seleção exibida` : 'nenhum curso classificado na seleção exibida'}. {levelGuidance[level]}</li>;
        })}
      </ol>
    </div>}
    {plan.next?.kind === 'activity' && next && course && <div className="rounded border border-purple-800 p-3">
      <p className="font-bold text-white">Próxima sugestão: {next.title} · {course.title}</p>
      <p>{stateLabels[next.state]}{next.kind === 'project' ? ' · projeto final' : ''}.</p>
      <Link className="text-purple-300 underline" href={`/ide?course=${encodeURIComponent(course.id)}&activity=${encodeURIComponent(next.id)}`}>Abrir atividade</Link>
      {next.topics.length ? <KnowledgeContext topics={next.topics} title="Conteúdos relacionados à próxima atividade" /> : <p>Esta atividade não possui temas de conhecimento cadastrados.</p>}
    </div>}
    {plan.profilePractice && <div className="rounded border border-zinc-700 p-3">
      <p className="font-bold text-white">Prática adicional para sua tecnologia: {plan.profilePractice.title}</p>
      <p>Corresponde à tecnologia informada no perfil{plan.profilePractice.levelMatches ? ' e ao nível declarado' : '; nível não informado ou não classificado'}. Esta sugestão não substitui a ordem do curso.</p>
      <Link className="text-purple-300 underline" href={`/ide?course=${encodeURIComponent(plan.profilePractice.courseId)}&activity=${encodeURIComponent(plan.profilePractice.activityId)}`}>Abrir prática</Link>
    </div>}
    {plan.next?.kind === 'enrollment' && course && <p>Para avançar na sequência, é necessária matrícula em <Link className="text-purple-300 underline" href={`/courses/${encodeURIComponent(course.slug)}`}>{course.title}</Link>.</p>}
    {plan.next?.kind === 'empty' && course && <p>O curso {course.title} não possui atividades disponíveis. Não é possível determinar a próxima etapa.</p>}
    {plan.next?.kind === 'truncated' && course && <p>As atividades exibidas em {course.title} foram aprovadas; <Link className="text-purple-300 underline" href={`/ide?course=${encodeURIComponent(course.id)}`}>consulte o curso</Link> para ver as demais.</p>}
    {!plan.next && <p>{!plan.courses.length ? 'Não há cursos disponíveis nesta seleção.' : plan.coursesTruncated ? 'Os cursos exibidos foram aprovados; há outros cursos nesta trilha.' : 'As atividades exibidas dos cursos disponíveis têm aprovação registrada.'}</p>}
    {plan.reviews.length > 0 && <div><p className="font-bold">Revisões vencidas nesta seleção</p><ul>{plan.reviews.map((review) => <li key={review.activityId}>
      <Link className="text-purple-300 underline" href={`/ide?course=${encodeURIComponent(review.courseId)}&activity=${encodeURIComponent(review.activityId)}`}>{review.title}</Link>
      {' '}· desde {new Date(review.dueAt).toLocaleDateString('pt-BR')}
    </li>)}</ul></div>}
    {plan.coursesTruncated && <p>Mostrando os primeiros 50 cursos da trilha.</p>}
    <ol className="space-y-2">{plan.courses.map((item) => <li key={item.id} className="rounded border border-zinc-800 p-3">
      <Link className="font-bold text-purple-300 underline" href={item.access === 'accessible' ? `/ide?course=${encodeURIComponent(item.id)}` : `/courses/${encodeURIComponent(item.slug)}`}>{item.title}</Link>
      {plan.selectedTrack && <p>Nível: {item.level ? courseLevelLabels[item.level] : 'não classificado'}.</p>}
      {item.access === 'enrollment_required' ? <p>Matrícula necessária para ver atividades.</p> : <>
        <p>{item.steps.filter((step) => step.state === 'passed').length} de {item.steps.length} atividades exibidas aprovadas{item.truncated ? ' · primeiras 200' : ''}{!item.enrolled ? ' · biblioteca pública' : ''}.</p>
        {!!item.steps.length && <details><summary className="cursor-pointer text-purple-300">Ver atividades e projetos</summary><ol className="mt-2 space-y-1">
          {item.steps.map((step) => <li key={step.id}><Link className="text-purple-300 underline" href={`/ide?course=${encodeURIComponent(item.id)}&activity=${encodeURIComponent(step.id)}`}>{step.title}</Link>
            {' '}· {step.kind === 'project' ? 'Projeto final · ' : ''}{stateLabels[step.state]}</li>)}
        </ol></details>}
      </>}
    </li>)}</ol>
  </div>;
}
