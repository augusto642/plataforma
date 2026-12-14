import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ActivitiesController } from './activities.controller';

describe('ActivitiesController access', () => {
  const activities = { findByCourse: jest.fn(), findById: jest.fn(), syncReview: jest.fn(), getDaily: jest.fn() };
  const access = { requireCourse: jest.fn(), requireActivity: jest.fn() };
  const drafts = { read: jest.fn(), save: jest.fn() };
  const controller = new ActivitiesController(activities as never, access as never, drafts as never);
  const user = { sub: 'student', role: 'student' } as never;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('disables caching on personalized activity responses', () => {
    for (const handler of [controller.findByCourse, controller.findById]) {
      expect(Reflect.getMetadata('__headers__', handler)).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'Cache-Control', value: 'no-store' })]),
      );
    }
  });

  it('rejects unauthorized reads, review synchronization and drafts', async () => {
    access.requireCourse.mockRejectedValue(new ForbiddenException());
    access.requireActivity.mockRejectedValue(new ForbiddenException());
    await expect(controller.findByCourse('course', undefined, user)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.findById('activity', user)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.readDraft('activity', user)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(controller.syncReview('activity', user, { expectedUserId: 'student', clientId: '1', score: 100, passed: true }))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(activities.findByCourse).not.toHaveBeenCalled();
    expect(activities.findById).not.toHaveBeenCalled();
    expect(activities.syncReview).not.toHaveBeenCalled();
    expect(drafts.read).not.toHaveBeenCalled();
  });

  it('rejects missing or mismatched account before reading or writing', async () => {
    expect(() => controller.getReviewDaily(user, undefined)).toThrow(ConflictException);
    expect(() => controller.getReviewDaily(user, 'other')).toThrow(ConflictException);
    await expect(controller.syncReview('activity', user, { expectedUserId: 'other', clientId: '1', score: 100, passed: true })).rejects.toBeInstanceOf(ConflictException);
    await expect(controller.syncReview('activity', user, { expectedUserId: '', clientId: '1', score: 100, passed: true })).rejects.toBeInstanceOf(ConflictException);
    await expect(controller.syncReview('activity', user, undefined as never)).rejects.toBeInstanceOf(ConflictException);
    expect(activities.getDaily).not.toHaveBeenCalled();
    expect(access.requireActivity).not.toHaveBeenCalled();
    expect(activities.syncReview).not.toHaveBeenCalled();
  });

  it('permits account-matched reads and writes', async () => {
    activities.getDaily.mockReturnValue({ activity: null });
    activities.syncReview.mockResolvedValue({ synced: true });
    expect(controller.getReviewDaily(user, 'student')).toEqual({ activity: null });
    await expect(controller.syncReview('activity', user, { expectedUserId: 'student', clientId: '1', score: 100, passed: true })).resolves.toEqual({ synced: true });
    expect(activities.syncReview).toHaveBeenCalledWith('student', 'activity', expect.objectContaining({ clientId: '1' }));
  });
});
