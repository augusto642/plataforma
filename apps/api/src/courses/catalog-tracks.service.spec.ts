import { BadRequestException, ConflictException, UnauthorizedException } from '@nestjs/common';
import { CatalogTracksController } from './catalog-tracks.controller';
import { CatalogTracksService } from './catalog-tracks.service';
import { validate } from 'class-validator';
import { SaveCatalogTrackDto } from './catalog-tracks.dto';

describe('trilhas do catálogo', () => {
  const tx = {
    course: { count: jest.fn() },
    catalogTrack: { create: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn(), findUniqueOrThrow: jest.fn(), findMany: jest.fn() },
    catalogTrackCourse: { deleteMany: jest.fn(), createMany: jest.fn(), findMany: jest.fn() },
    adminAuditEvent: { create: jest.fn() },
  };
  const prisma = { ...tx, $transaction: jest.fn((fn) => fn(tx)) };
  const validation = { validateCourses: jest.fn().mockResolvedValue('hash'), assertUnchanged: jest.fn().mockResolvedValue(undefined) };
  const service = new CatalogTracksService(prisma as never, validation as never);
  const data = { title: 'Fundamentos', description: 'Prática', courseIds: ['a', 'b'], published: false };

  beforeEach(() => {
    jest.clearAllMocks();
    tx.course.count.mockResolvedValue(2);
    tx.catalogTrack.create.mockResolvedValue({ id: 'track-1' });
    tx.catalogTrack.findUnique.mockResolvedValue({ published: false });
    tx.catalogTrack.updateMany.mockResolvedValue({ count: 1 });
    tx.catalogTrack.findUniqueOrThrow.mockResolvedValue({ id: 'track-1' });
    tx.catalogTrackCourse.findMany.mockResolvedValue([]);
  });

  it('cria rascunho com cursos ordenados e auditoria', async () => {
    await service.create({ ...data, slug: 'fundamentos' }, 'admin-1');
    expect(tx.catalogTrack.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ courses: { create: [{ courseId: 'a', position: 0, level: null }, { courseId: 'b', position: 1, level: null }] } }),
    }));
    expect(tx.adminAuditEvent.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ adminId: 'admin-1', action: 'catalog-track.created' }),
    }));
  });

  it('não publica na criação nem publica com menos de dois cursos', async () => {
    await expect(service.create({ ...data, slug: 'fundamentos', published: true }, 'admin-1')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.update('track-1', { ...data, courseIds: ['a'], published: true, version: 1 }, 'admin-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejeita curso inexistente ou interno e edições desatualizadas', async () => {
    tx.course.count.mockResolvedValueOnce(1);
    await expect(service.create({ ...data, slug: 'fundamentos' }, 'admin-1')).rejects.toBeInstanceOf(BadRequestException);
    tx.catalogTrack.updateMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.update('track-1', { ...data, version: 1 }, 'admin-1')).rejects.toBeInstanceOf(ConflictException);
    expect(tx.catalogTrackCourse.deleteMany).not.toHaveBeenCalled();
  });

  it('publica e substitui a ordem atomicamente com auditoria', async () => {
    await service.update('track-1', { ...data, published: true, version: 1 }, 'admin-1');
    expect(tx.catalogTrack.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'track-1', version: 1 } }));
    expect(tx.catalogTrackCourse.createMany).toHaveBeenCalledWith({ data: [
      { trackId: 'track-1', courseId: 'a', position: 0, level: null }, { trackId: 'track-1', courseId: 'b', position: 1, level: null },
    ] });
    expect(tx.adminAuditEvent.create).toHaveBeenCalled();
    expect(validation.validateCourses).toHaveBeenCalledWith(['a', 'b']);
    expect(validation.assertUnchanged).toHaveBeenCalledWith(tx, ['a', 'b'], 'hash');
  });

  it('salva níveis em ordem, preserva classificações ao editar por clientes antigos e rejeita regressões', async () => {
    await service.update('track-1', { ...data, version: 1, courseLevels: ['beginner', 'junior'] }, 'admin-1');
    expect(tx.catalogTrackCourse.createMany).toHaveBeenLastCalledWith({ data: [
      { trackId: 'track-1', courseId: 'a', position: 0, level: 'beginner' },
      { trackId: 'track-1', courseId: 'b', position: 1, level: 'junior' },
    ] });
    tx.catalogTrackCourse.findMany.mockResolvedValue([{ courseId: 'a', level: 'beginner' }, { courseId: 'b', level: 'junior' }]);
    await service.update('track-1', { ...data, version: 2 }, 'admin-1');
    expect(tx.catalogTrackCourse.createMany).toHaveBeenLastCalledWith({ data: [
      { trackId: 'track-1', courseId: 'a', position: 0, level: 'beginner' },
      { trackId: 'track-1', courseId: 'b', position: 1, level: 'junior' },
    ] });
    await expect(service.update('track-1', { ...data, version: 3, courseLevels: ['mid', 'junior'] }, 'admin-1')).rejects.toThrow('ordem');
    await expect(service.update('track-1', { ...data, version: 3, courseLevels: ['beginner'] }, 'admin-1')).rejects.toThrow('cada curso');
  });

  it('valida o formato dos níveis recebidos pela API', async () => {
    const dto = Object.assign(new SaveCatalogTrackDto(), {
      ...data, courseIds: [], courseLevels: null,
    });
    expect((await validate(dto)).some((error) => error.property === 'courseLevels')).toBe(true);
    Object.assign(dto, { courseLevels: ['senior'] });
    expect((await validate(dto)).some((error) => error.property === 'courseLevels')).toBe(true);
    Object.assign(dto, { courseLevels: ['beginner', null, 'mid'] });
    expect((await validate(dto)).some((error) => error.property === 'courseLevels')).toBe(false);
  });

  it('inclui níveis explicitamente atribuídos na leitura do catálogo', async () => {
    tx.catalogTrack.findMany.mockResolvedValue([{
      id: 't', slug: 'backend', title: 'Backend', description: '', published: true, version: 1,
      courses: [{ level: 'junior', course: { id: 'b', slug: 'api', title: 'API', description: null, _count: { activities: 1 } } }],
    }]);
    expect(await service.list(true)).toMatchObject([{ courses: [{ id: 'b', level: 'junior' }] }]);
  });

  it('não publica nem altera relações quando o sandbox reprova o conteúdo', async () => {
    validation.validateCourses.mockRejectedValueOnce(new ConflictException('referência reprovada'));
    await expect(service.update('track-1', { ...data, published: true, version: 1 }, 'admin-1')).rejects.toThrow('referência reprovada');
    expect(tx.catalogTrack.updateMany).not.toHaveBeenCalled();
    expect(tx.catalogTrackCourse.deleteMany).not.toHaveBeenCalled();
  });

  it('exige elegibilidade para leitura pública', async () => {
    const auth = { verifyGuestAgeEligibilityToken: jest.fn().mockResolvedValue(false) };
    const controller = new CatalogTracksController(service, auth as never);
    await expect(controller.list()).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tx.catalogTrack.findMany).not.toHaveBeenCalled();
  });

  it('publica somente trilhas publicadas com cursos públicos', async () => {
    tx.catalogTrack.findMany.mockResolvedValue([]);
    await service.list(true);
    expect(tx.catalogTrack.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { published: true, courses: { every: { course: { isPublicLibrary: false } } } },
    }));
  });
});
