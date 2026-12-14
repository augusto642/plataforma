import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { levelsForPythonCourses } from '../python-track-content.mjs';

test('classifica etapas autorais conhecidas e preserva decisão anterior da curadoria', () => {
  const courses = [
    { courseId: 'a', level: null },
    { courseId: 'b', level: 'junior' },
    { courseId: 'other', level: null },
  ];
  const revisions = [
    { courseId: 'a', stageSlug: 'python-zero-primeiros-passos' },
    { courseId: 'b', stageSlug: 'python-zero-funcoes-e-textos' },
    { courseId: 'other', stageSlug: 'nao-revisado' },
  ];
  assert.deepEqual(levelsForPythonCourses(courses, revisions), ['beginner', 'junior', null]);
});
