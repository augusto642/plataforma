import { apiFetch } from '../../lib/apiClient';
import {
  evaluateChallengeLocally,
  getFallbackChallenge,
  normalizeApiChallenge,
  normalizeApiEvaluation,
  type LevelEvaluationResult,
  type PriorLanguageId,
  type RegistrationChallenge,
} from '../register/data/registrationOptions';

async function fetchEligibilityToken(): Promise<string | null> {
  try {
    const res = await apiFetch('/auth/guest-age-eligibility', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adultConfirmed: true }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: unknown };
    return typeof data.token === 'string' ? data.token : null;
  } catch {
    return null;
  }
}

export async function loadRegistrationChallenge(
  hasProgrammedBefore: boolean,
  language?: PriorLanguageId,
  cachedToken?: string | null,
): Promise<{ challenge: RegistrationChallenge; token: string | null }> {
  const token = cachedToken ?? (await fetchEligibilityToken());
  if (!token) {
    return { challenge: getFallbackChallenge(hasProgrammedBefore, language), token: null };
  }

  try {
    const params = new URLSearchParams({
      programmed: hasProgrammedBefore ? 'true' : 'false',
    });
    if (language) params.set('language', language);

    const res = await apiFetch(`/auth/registration-challenge?${params.toString()}`, {
      headers: { 'x-age-eligibility-token': token },
    });
    if (!res.ok) {
      return { challenge: getFallbackChallenge(hasProgrammedBefore, language), token };
    }
    const raw: unknown = await res.json();
    const normalized = normalizeApiChallenge(raw, hasProgrammedBefore, language);
    return {
      challenge: normalized ?? getFallbackChallenge(hasProgrammedBefore, language),
      token,
    };
  } catch {
    return { challenge: getFallbackChallenge(hasProgrammedBefore, language), token };
  }
}

export async function submitLevelExplanation(input: {
  hasProgrammedBefore: boolean;
  language?: PriorLanguageId;
  challengeId: string;
  explanation: string;
  cachedToken?: string | null;
}): Promise<LevelEvaluationResult> {
  const token = input.cachedToken ?? (await fetchEligibilityToken());
  if (!token) {
    return evaluateChallengeLocally({
      hasProgrammedBefore: input.hasProgrammedBefore,
      priorLanguage: input.language,
      explanation: input.explanation,
    });
  }

  try {
    const res = await apiFetch('/auth/evaluate-level', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-age-eligibility-token': token,
      },
      body: JSON.stringify({
        hasProgrammedBefore: input.hasProgrammedBefore,
        language: input.language,
        challengeId: input.challengeId,
        explanation: input.explanation,
      }),
    });
    if (!res.ok) {
      return evaluateChallengeLocally({
        hasProgrammedBefore: input.hasProgrammedBefore,
        priorLanguage: input.language,
        explanation: input.explanation,
      });
    }
    const raw: unknown = await res.json();
    return (
      normalizeApiEvaluation(raw, input.hasProgrammedBefore, input.explanation) ??
      evaluateChallengeLocally({
        hasProgrammedBefore: input.hasProgrammedBefore,
        priorLanguage: input.language,
        explanation: input.explanation,
      })
    );
  } catch {
    return evaluateChallengeLocally({
      hasProgrammedBefore: input.hasProgrammedBefore,
      priorLanguage: input.language,
      explanation: input.explanation,
    });
  }
}
