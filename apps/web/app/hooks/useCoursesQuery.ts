import { useQuery } from '@tanstack/react-query';
import { apiFetch, API_BASE } from '../lib/apiClient';
import { queryKeys } from '../lib/queryKeys';
import {
  clearGuestAgeEligibility,
  getGuestAgeEligibilityToken,
} from '../lib/ageEligibility';

export function useCoursesQuery() {
  return useQuery({
    queryKey: queryKeys.courses.all,
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE}/courses`);
      if (!res.ok) throw new Error('Falha ao carregar cursos da plataforma.');
      return res.json();
    },
  });
}

// Central 216 (F2/A5) — o catálogo de "cursos avulsos" consome o
// catálogo PÚBLICO da API (GET /courses/public-catalog): a vitrine da
// landing já o usava; a página /courses passa a usá-lo também —
// visitante vê o catálogo sem login, e a busca/chips filtram o dado
// real da API. O detalhe continua por /courses/[slug] (que resolve
// slug → id em GET /courses, com sessão).
export function usePublicCatalogQuery() {
  return useQuery({
    queryKey: [...queryKeys.courses.all, 'public-catalog'],
    queryFn: async () => {
      const token = getGuestAgeEligibilityToken();
      if (!token) {
        throw new Error('AGE_ELIGIBILITY_REQUIRED');
      }
      const res = await fetch(`${API_BASE}/courses/public-catalog`, {
        headers: { 'x-age-eligibility-token': token },
      });
      if (res.status === 401) {
        clearGuestAgeEligibility();
        throw new Error('AGE_ELIGIBILITY_REQUIRED');
      }
      if (!res.ok) throw new Error('Falha ao carregar o catálogo de cursos.');
      return res.json();
    },
  });
}

export function usePublicTracksQuery() {
  return useQuery({
    queryKey: ['catalog-tracks'],
    queryFn: async () => {
      const token = getGuestAgeEligibilityToken();
      if (!token) throw new Error('AGE_ELIGIBILITY_REQUIRED');
      const response = await fetch(`${API_BASE}/catalog-tracks`, { headers: { 'x-age-eligibility-token': token } });
      if (response.status === 401) {
        clearGuestAgeEligibility();
        throw new Error('AGE_ELIGIBILITY_REQUIRED');
      }
      if (!response.ok) throw new Error('Falha ao carregar as trilhas.');
      return response.json();
    },
  });
}

export function useCourseActivitiesQuery(courseId?: string) {
  return useQuery({
    queryKey: queryKeys.courses.activities(courseId || ''),
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE}/activities?courseId=${courseId}`);
      if (!res.ok) throw new Error('Falha ao carregar atividades do curso.');
      return res.json();
    },
    enabled: Boolean(courseId),
  });
}

// B41 (Sprint 14) — detalhe real do curso (ementa da listagem) e
// progresso real do usuário logado (selos, banner e cabeçalho da
// página de cursos). Antes a listagem não consultava nenhum dos dois
// e exibia um catálogo estático com progresso fabricado.
export function useCourseDetailQuery(courseId?: string) {
  return useQuery({
    queryKey: queryKeys.courses.detail(courseId || ''),
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE}/courses/${courseId}`);
      if (!res.ok) throw new Error('Falha ao carregar o curso.');
      return res.json();
    },
    enabled: Boolean(courseId),
  });
}

export function useMyProgressQuery(userId: string | undefined) {
  return useQuery({
    queryKey: [...queryKeys.profile.progress, userId],
    queryFn: async () => {
      const res = await apiFetch(`${API_BASE}/users/me/progress`);
      if (!res.ok) throw new Error('Falha ao carregar o progresso.');
      return res.json();
    },
    enabled: Boolean(userId),
  });
}

export function useKnowledgeMapQuery(userId: string | undefined) {
  return useQuery({
    queryKey: ['adaptation', 'knowledge-map', userId],
    queryFn: async () => {
      const response = await apiFetch(`${API_BASE}/adaptation/knowledge-map`);
      if (!response.ok) throw new Error('Falha ao carregar o mapa de conhecimento.');
      return response.json();
    },
    enabled: Boolean(userId),
  });
}
