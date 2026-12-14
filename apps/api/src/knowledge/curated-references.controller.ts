import { Controller, Get, Injectable, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';
import { parseKnowledgeTopics } from './knowledge-topics';

@Injectable()
export class CuratedReferencesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(topics: string[], kind?: 'repository') {
    if (!topics.length) return [];
    const candidates = await this.prisma.knowledgeCurationCandidate.findMany({
      where: {
        status: 'published',
        publishedAt: { not: null },
        publishedBy: { not: null },
        topics: { hasSome: topics },
        reference: { status: 'approved', reviewedAt: { not: null }, reviewedBy: { not: null }, license: { not: null }, ...(kind ? { kind } : {}) },
      },
      select: {
        id: true, topics: true, publishedAt: true,
        reference: { select: { title: true, url: true, kind: true, author: true, license: true } },
      },
      orderBy: { publishedAt: 'desc' },
      take: 100,
    });
    return candidates
      .sort((a, b) => b.topics.filter((topic) => topics.includes(topic)).length -
        a.topics.filter((topic) => topics.includes(topic)).length)
      .slice(0, 10)
      .map(({ id, reference, topics: matchedTopics, publishedAt }) => ({
        id, ...reference, topics: matchedTopics, publishedAt,
      }));
  }

  async findPublished(id: string) {
    const candidate = await this.prisma.knowledgeCurationCandidate.findFirst({
      where: {
        id, status: 'published', publishedAt: { not: null }, publishedBy: { not: null },
        reference: { status: 'approved', reviewedAt: { not: null }, reviewedBy: { not: null }, license: { not: null }, kind: 'repository' },
      },
      select: { id: true, reference: { select: { title: true, url: true, license: true } } },
    });
    if (!candidate) throw new NotFoundException('Referência publicada indisponível.');
    return { id: candidate.id, ...candidate.reference };
  }
}

@Controller('knowledge')
export class CuratedReferencesController {
  constructor(private readonly references: CuratedReferencesService) {}

  @Get('references')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async search(@Query('topics') query: string) {
    return this.references.search(parseKnowledgeTopics(query));
  }

  @Get('references/:id')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getReference(@Param('id', ParseUUIDPipe) id: string) {
    return this.references.findPublished(id);
  }
}
