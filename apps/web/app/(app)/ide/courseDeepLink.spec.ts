import { describe, expect, it, vi } from 'vitest';
import { resolveLinkedCourse } from './courseDeepLink';

describe('resolveLinkedCourse', () => {
  it('uses the listed course without another request', async () => {
    const fetchCourse = vi.fn();
    const course = { id: 'listed', title: 'Curso' };
    expect(await resolveLinkedCourse([course], 'listed', fetchCourse)).toBe(course);
    expect(fetchCourse).not.toHaveBeenCalled();
  });

  it('loads a linked course absent from the listing and propagates errors', async () => {
    const library = { id: 'library', title: 'Biblioteca' };
    expect(await resolveLinkedCourse([], 'library', async () => library)).toEqual(library);
    await expect(resolveLinkedCourse([], 'library', async () => { throw new Error('indisponível'); })).rejects.toThrow('indisponível');
    await expect(resolveLinkedCourse([], 'library', async () => ({ id: 'other' }))).rejects.toThrow();
  });
});
