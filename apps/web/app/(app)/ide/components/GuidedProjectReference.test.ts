import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GuidedProjectContent, parseGuidedProject } from './GuidedProjectReference';

const project = {
  candidateId: 'c8f76a24-02db-4d6e-a587-1f91cd01187a', commit: 'a'.repeat(40),
  targetLevel: 'junior' as const, levelReason: 'Pratica funções',
  referenceUrl: 'https://github.com/org/app', declaredLicense: 'MIT',
};
const reference = { title: 'Projeto', url: project.referenceUrl, license: 'MIT' };

describe('referência do projeto guiado', () => {
  it('mostra nível e link ao commit da referência revisada', () => {
    const html = renderToStaticMarkup(React.createElement(GuidedProjectContent, { project, reference }));
    expect(html).toContain('júnior');
    expect(html).toContain(`${project.referenceUrl}/tree/${project.commit}`);
    expect(parseGuidedProject({ guidedProject: project })).toEqual(project);
  });

  it('não cria link para referência alterada ou URL insegura', () => {
    const changed = renderToStaticMarkup(React.createElement(GuidedProjectContent, { project, reference: { ...reference, url: 'https://github.com/org/other' } }));
    expect(changed).toContain('precisa de nova revisão');
    expect(changed).not.toContain('<a ');
    const unsafe = { ...project, referenceUrl: 'https://github.com.evil.example/org/app' };
    const html = renderToStaticMarkup(React.createElement(GuidedProjectContent, { project: unsafe, reference: { ...reference, url: unsafe.referenceUrl } }));
    expect(html).toContain('Link da referência indisponível');
    expect(html).not.toContain('<a ');
  });

  it('recusa proveniência incompleta ou commit inválido', () => {
    expect(parseGuidedProject({ guidedProject: { ...project, commit: 'main' } })).toBeNull();
    expect(parseGuidedProject({ guidedProject: { ...project, referenceUrl: undefined } })).toBeNull();
  });
});
