import { BadRequestException } from '@nestjs/common';

export function parseKnowledgeTopics(query: string): string[] {
  if (typeof query !== 'string' || query.length > 1299) {
    throw new BadRequestException('Informe tópicos válidos.');
  }
  const topics = [...new Set(query.split(','))];
  if (!topics.length || topics.length > 20 || topics.some((topic) => !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(topic))) {
    throw new BadRequestException('Informe tópicos válidos.');
  }
  return topics;
}
