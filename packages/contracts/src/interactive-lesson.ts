export interface LessonVisual {
  type: 'concept-flow';
  title: string;
  objects: string[];
  steps: Array<{ title: string; description: string; activeObject: number }>;
}

export interface InteractiveLesson {
  sections: Array<{
    title: string;
    content: string;
    question: { prompt: string; options: string[]; correctIndex: number; explanation: string };
  }>;
  example: { code: string; stdin: string; expectedOutput: string };
  visual?: LessonVisual;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown, max: number, allowEmpty = false): value is string {
  return typeof value === 'string' && value.length <= max && (allowEmpty || !!value.trim());
}

export function readLessonVisual(value: unknown): LessonVisual | null {
  if (!record(value) || value.type !== 'concept-flow' || !text(value.title, 120) ||
      !Array.isArray(value.objects) || value.objects.length < 2 || value.objects.length > 5 ||
      !value.objects.every((item): item is string => text(item, 40)) ||
      new Set(value.objects.map((item) => item.trim().toLowerCase())).size !== value.objects.length ||
      !Array.isArray(value.steps) || value.steps.length < 2 || value.steps.length > 8) return null;
  const steps: LessonVisual['steps'] = [];
  for (const step of value.steps) {
    if (!record(step) || !text(step.title, 120) || !text(step.description, 400) ||
        typeof step.activeObject !== 'number' || !Number.isInteger(step.activeObject) ||
        step.activeObject < 0 || step.activeObject >= value.objects.length) return null;
    steps.push({ title: step.title, description: step.description, activeObject: step.activeObject });
  }
  return { type: 'concept-flow', title: value.title, objects: value.objects, steps };
}

export function readInteractiveLesson(value: unknown): InteractiveLesson | null {
  if (!record(value) || !Array.isArray(value.sections) || value.sections.length < 2 || value.sections.length > 4 || !record(value.example)) return null;
  const { example } = value;
  if (!text(example.code, 12000) || !text(example.stdin, 1000, true) || !text(example.expectedOutput, 4000, true)) return null;
  const sections: InteractiveLesson['sections'] = [];
  for (const section of value.sections) {
    if (!record(section) || !text(section.title, 120) || !text(section.content, 3000) || !record(section.question)) return null;
    const question = section.question;
    if (!text(question.prompt, 500) || !text(question.explanation, 1000) ||
        !Array.isArray(question.options) || question.options.length < 2 || question.options.length > 4 ||
        !question.options.every((option): option is string => text(option, 300)) ||
        new Set(question.options.map((option) => option.trim().toLowerCase())).size !== question.options.length ||
        typeof question.correctIndex !== 'number' || !Number.isInteger(question.correctIndex) || question.correctIndex < 0 ||
        question.correctIndex >= question.options.length) return null;
    sections.push({ title: section.title, content: section.content,
      question: { prompt: question.prompt, options: question.options, correctIndex: question.correctIndex, explanation: question.explanation } });
  }
  const visual = value.visual === undefined ? undefined : readLessonVisual(value.visual);
  if (visual === null) return null;
  return { sections, example: { code: example.code, stdin: example.stdin, expectedOutput: example.expectedOutput }, ...(visual ? { visual } : {}) };
}
