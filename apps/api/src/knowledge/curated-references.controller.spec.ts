import { BadRequestException } from '@nestjs/common';
import { CuratedReferencesController, CuratedReferencesService } from './curated-references.controller';

describe('curated reference search', () => {
  const findMany = jest.fn();
  const controller = new CuratedReferencesController(new CuratedReferencesService({ knowledgeCurationCandidate: { findMany } } as never));

  beforeEach(() => jest.clearAllMocks());

  it('returns reviewed metadata ordered by matching concepts', async () => {
    findMany.mockResolvedValue([
      { id: 'a', topics: ['loops'], publishedAt: new Date(), reference: { title: 'A', url: 'https://example.org/a', license: 'CC BY' } },
      { id: 'b', topics: ['loops', 'funcoes'], publishedAt: new Date(), reference: { title: 'B', url: 'https://example.org/b', license: 'CC BY' } },
    ]);
    const result = await controller.search('loops,funcoes');
    expect(result.map((item) => item.id)).toEqual(['b', 'a']);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        status: 'published', publishedAt: { not: null }, publishedBy: { not: null },
        topics: { hasSome: ['loops', 'funcoes'] },
        reference: expect.objectContaining({
          status: 'approved', reviewedAt: { not: null }, reviewedBy: { not: null }, license: { not: null },
        }),
      }),
    }));
  });

  it('rejects invalid topics before querying', async () => {
    await expect(controller.search('loops,../bad')).rejects.toBeInstanceOf(BadRequestException);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('filters repositories before applying the published and reviewed result limit', async () => {
    findMany.mockResolvedValue([]);
    const service = new CuratedReferencesService({ knowledgeCurationCandidate: { findMany } } as never);
    await service.search(['funcoes'], 'repository');
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        status: 'published',
        reference: expect.objectContaining({
          kind: 'repository', status: 'approved', reviewedAt: { not: null }, reviewedBy: { not: null }, license: { not: null },
        }),
      }),
    }));
  });

  it('retorna somente referência de repositório publicada e revisada', async () => {
    const findFirst = jest.fn().mockResolvedValue({
      id: 'candidate', reference: { title: 'Projeto', url: 'https://github.com/org/app', license: 'MIT' },
    });
    const service = new CuratedReferencesService({ knowledgeCurationCandidate: { findFirst } } as never);
    await expect(service.findPublished('candidate')).resolves.toEqual({
      id: 'candidate', title: 'Projeto', url: 'https://github.com/org/app', license: 'MIT',
    });
    expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
      status: 'published', publishedAt: { not: null }, publishedBy: { not: null },
      reference: expect.objectContaining({ kind: 'repository', status: 'approved', reviewedAt: { not: null }, reviewedBy: { not: null } }),
    }) }));
    findFirst.mockResolvedValue(null);
    await expect(service.findPublished('candidate')).rejects.toThrow('indisponível');
  });
});
