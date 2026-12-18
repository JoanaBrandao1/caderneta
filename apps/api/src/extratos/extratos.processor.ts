import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { FILA_EXTRATOS } from './extratos.constants.js';
import { ExtratosService } from './extratos.service.js';

/** Worker da fila: processa os extratos fora da requisição HTTP. */
@Processor(FILA_EXTRATOS)
export class ExtratosProcessor extends WorkerHost {
  constructor(private readonly extratos: ExtratosService) {
    super();
  }

  async process(job: Job<{ extratoId: string }>): Promise<void> {
    await this.extratos.processar(job.data.extratoId);
  }
}
