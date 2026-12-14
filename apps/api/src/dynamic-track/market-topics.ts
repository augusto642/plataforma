const MARKET_TOPICS: Record<string, string[]> = {
  python: ['python'], javascript: ['javascript'], typescript: ['typescript'],
  java: ['java'], react: ['react'], 'next.js': ['nextjs'], 'node.js': ['nodejs'],
  sql: ['sql'], postgresql: ['postgresql'], aws: ['aws'], docker: ['docker'],
  kubernetes: ['kubernetes'], git: ['git'],
};

export function marketTopicsForSkill(skill: string): string[] {
  return MARKET_TOPICS[skill.trim().toLowerCase()] ?? [];
}
