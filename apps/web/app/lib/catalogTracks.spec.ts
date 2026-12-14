import { describe, expect, it } from 'vitest';
import { parseAdminCatalogTracks } from './catalogTracks';

describe('parseAdminCatalogTracks', () => {
  const draft = { id: '1', slug: 'base', title: 'Base', description: '', published: false, version: 1, courses: [] };

  it('aceita rascunhos sem cursos', () => {
    expect(parseAdminCatalogTracks([draft])).toEqual([draft]);
  });

  it('rejeita respostas administrativas incompletas', () => {
    expect(parseAdminCatalogTracks([{ ...draft, version: 0 }])).toBeNull();
    expect(parseAdminCatalogTracks([{ ...draft, courses: [{ id: '1' }] }])).toBeNull();
    expect(parseAdminCatalogTracks([{ ...draft, published: 'false' }])).toBeNull();
  });

  it('mantém níveis explícitos e sinaliza cursos antigos sem classificação', () => {
    const courses = [{ id: 'a', title: 'Base', level: 'beginner' }, { id: 'b', title: 'Outro' }];
    expect(parseAdminCatalogTracks([{ ...draft, courses }])?.[0].courses).toEqual([
      { id: 'a', title: 'Base', level: 'beginner' }, { id: 'b', title: 'Outro', level: null },
    ]);
    expect(parseAdminCatalogTracks([{ ...draft, courses: [{ id: 'a', title: 'Base', level: 'expert' }] }])).toBeNull();
  });
});
