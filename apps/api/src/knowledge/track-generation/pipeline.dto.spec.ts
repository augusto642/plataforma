import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { GeneratePipelineSegmentDto } from './pipeline.dto';

describe('opções de geração do segmento', () => {
  const base = { title: 'Funções', topics: ['funcoes'], stageOrder: 1 };

  it('aceita solicitação explícita de rascunho completo e mantém o modo anterior opcional', () => {
    expect(validateSync(plainToInstance(GeneratePipelineSegmentDto, base))).toHaveLength(0);
    expect(validateSync(plainToInstance(GeneratePipelineSegmentDto, {
      ...base, generationMode: 'ai-complete', includeProject: true,
    }))).toHaveLength(0);
  });

  it('rejeita modo desconhecido e opção de projeto não booleana', () => {
    const errors = validateSync(plainToInstance(GeneratePipelineSegmentDto, {
      ...base, generationMode: 'auto-publish', includeProject: 'true',
    }));
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['generationMode', 'includeProject']));
  });
});
