'use client';

import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../lib/apiClient';

interface GuidedProject {
  candidateId: string; commit: string; targetLevel: 'beginner' | 'junior' | 'mid'; levelReason: string;
  referenceUrl: string; declaredLicense: string;
}
interface Reference { title: string; url: string; license: string | null }

export function parseGuidedProject(payload: unknown): GuidedProject | null {
  if (!payload || typeof payload !== 'object' || !('guidedProject' in payload)) return null;
  const project = payload.guidedProject;
  if (!project || typeof project !== 'object' ||
      !('candidateId' in project) || typeof project.candidateId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(project.candidateId) ||
      !('commit' in project) || typeof project.commit !== 'string' || !/^[a-f0-9]{40}$/i.test(project.commit) ||
      !('targetLevel' in project) || (project.targetLevel !== 'beginner' && project.targetLevel !== 'junior' && project.targetLevel !== 'mid') ||
      !('levelReason' in project) || typeof project.levelReason !== 'string' ||
      !('referenceUrl' in project) || typeof project.referenceUrl !== 'string' ||
      !('declaredLicense' in project) || typeof project.declaredLicense !== 'string') return null;
  return { candidateId: project.candidateId, commit: project.commit, targetLevel: project.targetLevel, levelReason: project.levelReason,
    referenceUrl: project.referenceUrl, declaredLicense: project.declaredLicense };
}

export function GuidedProjectContent({ project, reference }: { project: GuidedProject; reference: Reference }) {
  if (reference.url !== project.referenceUrl || reference.license !== project.declaredLicense) {
    return <p role="alert">A referência do projeto foi alterada e precisa de nova revisão.</p>;
  }
  let url: URL;
  try { url = new URL(reference.url); } catch { return <p role="alert">Link da referência indisponível.</p>; }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.username || url.password || url.port ||
      url.search || url.hash || !/^\/[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_.-]{1,100}$/i.test(url.pathname) ||
      ['.', '..'].includes(url.pathname.split('/')[2])) return <p role="alert">Link da referência indisponível.</p>;
  const labels = { beginner: 'iniciante', junior: 'júnior', mid: 'pleno' };
  return <section className="m-4 space-y-1 rounded border border-zinc-700 p-3 text-sm text-zinc-300">
    <p>Projeto guiado · nível pretendido: {labels[project.targetLevel]}</p>
    <p>{project.levelReason}</p>
    <p>Referência de consulta: <a className="underline" href={`${url.origin}${url.pathname}/tree/${project.commit}`} target="_blank" rel="noopener noreferrer">{reference.title}</a></p>
    <p>Commit analisado: {project.commit} · licença declarada: {reference.license || 'não informada'}.</p>
    <p>O projeto é autoral; a referência é apenas material de consulta.</p>
  </section>;
}

export function GuidedProjectReference({ payload }: { payload: unknown }) {
  const project = parseGuidedProject(payload);
  const [reference, setReference] = useState<Reference | null>(null);
  const [error, setError] = useState(false);
  const id = project?.candidateId;
  useEffect(() => {
    if (!id) return;
    let active = true;
    setReference(null); setError(false);
    void apiFetch(`/knowledge/references/${encodeURIComponent(id)}`, { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw new Error('reference unavailable');
      return response.json() as Promise<Reference>;
    }).then((data) => { if (active) setReference(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [id]);
  if (!project) return null;
  if (error) return <p role="alert">Referência do projeto indisponível ou retirada da curadoria.</p>;
  if (!reference) return <p role="status">Carregando referência do projeto…</p>;
  return <GuidedProjectContent project={project} reference={reference} />;
}
