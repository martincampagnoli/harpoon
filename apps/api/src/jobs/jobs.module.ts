import { Module } from '@nestjs/common';
import { ManualTextAdapter } from '../ingestion/manual-text.adapter';
import { ManualUrlAdapter } from '../ingestion/manual-url.adapter';
import { SOURCE_ADAPTERS } from '../ingestion/source-adapter';
import { LlmModule } from '../llm/llm.module';
import { JobParser } from './job-parser';
import { JobsController } from './jobs.controller';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';

@Module({
  imports: [LlmModule],
  controllers: [JobsController],
  providers: [
    ManualTextAdapter,
    ManualUrlAdapter,
    {
      provide: SOURCE_ADAPTERS,
      inject: [ManualTextAdapter, ManualUrlAdapter],
      // Order matters: the first adapter that can handle a request wins.
      useFactory: (...adapters: unknown[]) => adapters,
    },
    JobParser,
    JobsRepository,
    JobsService,
  ],
  exports: [JobsRepository],
})
export class JobsModule {}
