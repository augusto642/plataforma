import { PipelineBudgetService } from './pipeline-budget.service';

describe('PipelineBudgetService', () => {
  const tx = { $queryRaw: jest.fn(), pipelineCallReservation: { create: jest.fn() } };
  const prisma = {
    $transaction: jest.fn((callback) => callback(tx)),
    pipelineDailyBudget: { findUnique: jest.fn() },
    pipelineCallReservation: { update: jest.fn() },
  };
  const config = { get: jest.fn() };
  const service = new PipelineBudgetService(prisma as never, config as never);

  beforeEach(() => {
    jest.clearAllMocks();
    config.get.mockReturnValue('2');
    tx.$queryRaw.mockResolvedValue([{ used: 1 }]);
    tx.pipelineCallReservation.create.mockResolvedValue({ id: 'reservation' });
  });

  it('reserva e registra na mesma transação antes de uma chamada', async () => {
    await expect(service.reserve('knowledge-pipeline', 'gemini', 'model')).resolves.toBe('reservation');
    expect(tx.pipelineCallReservation.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ purpose: 'knowledge-pipeline', provider: 'gemini', model: 'model' }) }));
  });

  it('não registra uma reserva excedente nem aceita configuração inválida', async () => {
    tx.$queryRaw.mockResolvedValueOnce([]);
    await expect(service.reserve('knowledge-generation', 'gemini', 'model')).rejects.toThrow('orçamento');
    expect(tx.pipelineCallReservation.create).not.toHaveBeenCalled();
    config.get.mockReturnValue('abc');
    await expect(service.status()).rejects.toThrow('PIPELINE_LLM_DAILY_CAP');
  });

  it('zero bloqueia antes de acessar o banco; erro de banco não zera orçamento', async () => {
    config.get.mockReturnValue('0');
    await expect(service.reserve('knowledge-pipeline', 'gemini', 'model')).rejects.toThrow('orçamento');
    expect(prisma.$transaction).not.toHaveBeenCalled();
    config.get.mockReturnValue('2');
    prisma.pipelineDailyBudget.findUnique.mockRejectedValueOnce(new Error('database offline'));
    await expect(service.status()).rejects.toThrow('database offline');
  });
});
