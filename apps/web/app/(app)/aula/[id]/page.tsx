'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { API_BASE, apiFetch } from '../../../lib/apiClient';
import { isTheory, LessonContent, type LessonActivity, type LessonNextActivity } from '../LessonContent';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; ownerId: string; activity: LessonActivity; next: LessonNextActivity | null };

export default function LessonPage() {
  const params = useParams<{ id: string }>();
  const { user, isLoading } = useAuth();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (isLoading || !user?.id) return;
    const ownerId = user.id;
    const controller = new AbortController();
    setState({ kind: 'loading' });
    async function load() {
      try {
        const response = await apiFetch(`${API_BASE}/activities/${encodeURIComponent(params.id)}`, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error(response.status === 403 ? 'Você não tem acesso a esta aula.' : 'Não foi possível carregar esta aula.');
        const activity: LessonActivity = await response.json();
        if (!isTheory(activity.lessonPayload)) throw new Error('Esta atividade não é uma aula de teoria.');
        const listResponse = await apiFetch(`${API_BASE}/activities?courseId=${encodeURIComponent(activity.course.id)}`, { signal: controller.signal, cache: 'no-store' });
        if (!listResponse.ok) throw new Error('Não foi possível carregar a sequência do curso.');
        const activities: LessonNextActivity[] = await listResponse.json();
        const index = activities.findIndex((item) => item.id === activity.id);
        if (index < 0) throw new Error('Esta aula não foi encontrada na sequência do curso.');
        if (!controller.signal.aborted) setState({ kind: 'ready', ownerId, activity, next: activities[index + 1] ?? null });
      } catch (error) {
        if (!controller.signal.aborted) setState({ kind: 'error', message: error instanceof Error ? error.message : 'Não foi possível carregar esta aula.' });
      }
    }
    void load();
    return () => controller.abort();
  }, [params.id, user?.id, isLoading]);

  if (isLoading || (user && state.kind === 'loading')) return <main className="min-h-screen bg-[#070a12] p-8 text-white">Carregando aula...</main>;
  if (!user) return <main className="min-h-screen bg-[#070a12] p-8 text-white">Entre para acessar a aula. <Link className="text-[#c4b5fd]" href="/login">Entrar</Link></main>;
  if (state.kind === 'error') return <main className="min-h-screen bg-[#070a12] p-8 text-white"><p role="alert">{state.message}</p><Link className="text-[#c4b5fd]" href="/courses">Voltar aos cursos</Link></main>;
  if (state.kind !== 'ready') return null;
  if (state.ownerId !== user.id || state.activity.id !== params.id) return <main className="min-h-screen bg-[#070a12] p-8 text-white">Carregando aula...</main>;
  return <LessonContent key={state.activity.id} activity={state.activity} next={state.next} />;
}
