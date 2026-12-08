import {
  type IngestJobRequest,
  IngestJobRequestSchema,
  type IngestJobResponse,
  type JobDetail,
  type ListJobsQuery,
  ListJobsQuerySchema,
  type UpdateJobRequest,
  UpdateJobRequestSchema,
} from '@harpoon/contracts';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../auth/auth-user';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly service: JobsService,
    private readonly jobs: JobsRepository,
  ) {}

  /** Always 200; `duplicate: true` means an existing job was returned. */
  @Post('ingest')
  @HttpCode(200)
  ingest(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(IngestJobRequestSchema)) body: IngestJobRequest,
  ): Promise<IngestJobResponse> {
    return this.service.ingest(user, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(ListJobsQuerySchema)) query: ListJobsQuery,
  ): Promise<JobDetail[]> {
    return this.jobs.list(user.uid, query);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<JobDetail> {
    return this.service.get(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateJobRequestSchema)) body: UpdateJobRequest,
  ): Promise<JobDetail> {
    return this.service.update(user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.service.delete(user, id);
  }
}
