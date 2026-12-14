import { describe, expect, it, vi } from 'vitest';
import { useMyProgressQuery, usePublicCatalogQuery } from '../useCoursesQuery';

const state = vi.hoisted(() => ({
  useQuery: vi.fn((options: unknown) => options),
  token: null as string | null,
}));
vi.mock('@tanstack/react-query', () => ({ useQuery: state.useQuery }));
vi.mock('../../lib/ageEligibility', () => ({
  getGuestAgeEligibilityToken: () => state.token,
  clearGuestAgeEligibility: vi.fn(),
}));

describe('consultas de cursos', () => {
  it('separa o progresso em cache por usuário e desabilita sem sessão', () => {
    useMyProgressQuery('user-a');
    expect(state.useQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      queryKey: ['profile', 'progress', 'user-a'], enabled: true,
    }));
    useMyProgressQuery('user-b');
    expect(state.useQuery).toHaveBeenLastCalledWith(expect.objectContaining({
      queryKey: ['profile', 'progress', 'user-b'], enabled: true,
    }));
    useMyProgressQuery(undefined);
    expect(state.useQuery).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false }));
  });

  it('pede nova confirmação quando não existe token de elegibilidade', async () => {
    usePublicCatalogQuery();
    const options = state.useQuery.mock.lastCall?.[0] as { queryFn: () => Promise<unknown> };
    await expect(options.queryFn()).rejects.toThrow('AGE_ELIGIBILITY_REQUIRED');
  });
});
