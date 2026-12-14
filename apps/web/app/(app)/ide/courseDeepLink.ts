export async function resolveLinkedCourse<T extends { id: string }>(
  courses: T[],
  courseId: string,
  fetchCourse: (id: string) => Promise<T>,
): Promise<T> {
  const existing = courses.find((course) => course.id === courseId);
  if (existing) return existing;
  const course = await fetchCourse(courseId);
  if (course.id !== courseId) throw new Error('Curso solicitado não corresponde à resposta.');
  return course;
}
