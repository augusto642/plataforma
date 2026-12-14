import { BadRequestException, Controller, Get, Header, NotFoundException, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { KnowledgeService, type KnowledgeSearchOptions } from './knowledge.service';
import { parseKnowledgeTopics } from './knowledge-topics';

@Controller('knowledge')
export class KnowledgeContextController {
  constructor(private readonly knowledge: KnowledgeService) {}

  @Get('context')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async getContext(@Query('topics') query: string) {
    const topics = parseKnowledgeTopics(query);
    const context = await this.knowledge.approvedContext(topics);
    return {
      lessons: context.lessons.map(({ id, title, courseName, summary }) => ({ id, title, courseName, summary })),
      entries: context.entries.map(({ slug, title, version, summary }) => ({ slug, title, version, summary })),
    };
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async search(@Query('q') rawQuery?: string, @Query('topics') rawTopics?: string, @Query('level') level?: string) {
    if ((rawQuery !== undefined && (typeof rawQuery !== 'string' || rawQuery.length > 200)) ||
        (rawTopics !== undefined && typeof rawTopics !== 'string') ||
        (level !== undefined && !['beginner', 'intermediate', 'advanced'].includes(level))) {
      throw new BadRequestException('Filtros de busca inválidos.');
    }
    const query = rawQuery?.trim() ?? '';
    const topics = rawTopics ? parseKnowledgeTopics(rawTopics) : [];
    if (!query && !topics.length) throw new BadRequestException('Informe uma busca ou assunto.');
    const options: KnowledgeSearchOptions = { query, limit: 20, requireTopics: true, requireQuery: true };
    if (level === 'beginner' || level === 'intermediate' || level === 'advanced') options.difficulty = level;
    const [lessons, entries] = await Promise.all([
      this.knowledge.findByTopics(topics, options),
      level ? [] : this.knowledge.findEntriesByTopics(topics, options),
    ]);
    return {
      lessons: lessons.map(({ id, title, courseName, summary, topics: tags, difficulty }) =>
        ({ id, title, courseName, summary, topics: tags, difficulty })),
      entries: entries.map(({ slug, title, version, summary, topicIds }) =>
        ({ slug, title, version, summary, topics: topicIds })),
      entriesExcludedByLevel: Boolean(level),
    };
  }

  @Get('lesson')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  async lesson(@Query('id') id: string) {
    if (typeof id !== 'string' || id.length < 1 || id.length > 300) throw new BadRequestException('Identificador inválido.');
    const lesson = await this.knowledge.findById(id);
    if (!lesson) throw new NotFoundException('Conteúdo não encontrado.');
    return lesson;
  }

  @Get('entry')
  @UseGuards(JwtAuthGuard)
  @Header('Cache-Control', 'no-store')
  async entry(@Query('slug') slug: string) {
    if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9._-]{0,199}$/i.test(slug)) throw new BadRequestException('Identificador inválido.');
    const entry = await this.knowledge.findEntryBySlug(slug);
    if (!entry) throw new NotFoundException('Conteúdo não encontrado.');
    return {
      slug: entry.slug, title: entry.title, version: entry.version, summary: entry.summary,
      topics: entry.topicIds, courseName: entry.courseName, lessonTitle: entry.lessonTitle, lessonId: entry.lessonId,
    };
  }
}
