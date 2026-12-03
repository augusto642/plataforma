import type { CareerGoal } from '@plataforma/contracts';
import { CAREER_GOAL_MAP } from '../register/data/registrationOptions';

export type UnsupportedLevel = 'junior' | 'mid';

export interface UnavailableTrackView {
  level: UnsupportedLevel;
  levelLabel: string;
  areaTitle: string;
  accent: string;
  headline: string;
  explanation: string;
  availableNow: string;
  missingNow: string;
}

export function resolveUnavailableTrack(
  nivelParam: string | null | undefined,
  areaParam: string | null | undefined,
): UnavailableTrackView {
  const level: UnsupportedLevel = nivelParam === 'junior' ? 'junior' : 'mid';
  const goalOption =
    areaParam && areaParam in CAREER_GOAL_MAP
      ? CAREER_GOAL_MAP[areaParam as CareerGoal]
      : CAREER_GOAL_MAP.fullstack;
  const areaTitle = goalOption?.title ?? 'Full-stack';

  if (level === 'junior') {
    return {
      level: 'junior',
      levelLabel: 'Júnior',
      areaTitle,
      accent: '#22d3ee',
      headline: `Ainda não temos uma trilha de ${areaTitle} para nível Júnior`,
      explanation: `As trilhas guiadas atuais do Nexus Code vão do zero aos fundamentos práticos. Um percurso estruturado de ${areaTitle} para quem já programa no nível Júnior ainda está em construção.`,
      availableNow: 'Fundamentos práticos e lógica em sandbox',
      missingNow: 'Trilha guiada intermediária (Júnior)',
    };
  }

  return {
    level: 'mid',
    levelLabel: 'Pleno',
    areaTitle,
    accent: '#f59e0b',
    headline: `Ainda não temos uma trilha avançada de ${areaTitle} para Pleno`,
    explanation: `Nosso catálogo guiado hoje foca na construção da base prática. Módulos avançados de ${areaTitle} com arquitetura, escala e cenários de produção para nível Pleno ainda não estão disponíveis.`,
    availableNow: 'Fundamentos práticos e desafios avulsos',
    missingNow: 'Trilha avançada de arquitetura e escala (Pleno)',
  };
}
