import { parsePersonalizedGuidance, selectPersonalizedGuidance } from './personalized-guidance';

describe('orientações personalizadas', () => {
  const guidance = [
    { level: 'junior', careerGoals: [], text: 'Orientação geral.' },
    { level: 'junior', careerGoals: ['backend'], text: 'Orientação para backend.' },
    { level: 'beginner', careerGoals: [], text: 'Comece pelo básico.' },
  ];

  it('prefere objetivo e nível exatos e recorre à orientação geral do mesmo nível', () => {
    expect(selectPersonalizedGuidance(guidance, { expLevel: 'junior', careerGoals: ['backend'] })?.text).toBe('Orientação para backend.');
    expect(selectPersonalizedGuidance(guidance, { expLevel: 'junior', careerGoal: 'frontend' })?.text).toBe('Orientação geral.');
    expect(selectPersonalizedGuidance(guidance, { expLevel: 'beginner', careerGoals: ['backend'] })?.text).toBe('Comece pelo básico.');
    expect(selectPersonalizedGuidance(guidance, { expLevel: 'mid', careerGoals: ['backend'] })).toBeNull();
    expect(selectPersonalizedGuidance(guidance, {})).toBeNull();
  });

  it('rejeita orientações inválidas ou duplicadas', () => {
    expect(() => parsePersonalizedGuidance([{ level: 'junior', careerGoals: ['inexistente'], text: 'oi' }])).toThrow();
    expect(() => parsePersonalizedGuidance([guidance[0], guidance[0]])).toThrow();
    expect(() => parsePersonalizedGuidance([guidance[1], { ...guidance[1], careerGoals: ['backend', 'frontend'] }])).toThrow();
  });
});
