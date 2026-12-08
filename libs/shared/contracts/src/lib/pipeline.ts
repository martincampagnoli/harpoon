import { z } from 'zod';
import { JobStatusSchema, type JobStatus } from './job';

/**
 * Allowed pipeline moves. Rejection can happen at any stage; moving back
 * one step is allowed to fix mistakes. Shared by the API (enforced) and
 * the UI (to disable impossible moves).
 */
export const JOB_STATUS_TRANSITIONS: Readonly<
  Record<JobStatus, readonly JobStatus[]>
> = {
  NEW: ['APPLIED', 'REJECTED'],
  APPLIED: ['NEW', 'CALL', 'REJECTED'],
  CALL: ['APPLIED', 'INTERVIEW', 'REJECTED'],
  INTERVIEW: ['CALL', 'OFFER', 'REJECTED'],
  OFFER: ['INTERVIEW', 'REJECTED'],
  REJECTED: ['NEW'],
};

export function canTransition(from: JobStatus, to: JobStatus): boolean {
  return JOB_STATUS_TRANSITIONS[from].includes(to);
}

export const UpdateJobStatusRequestSchema = z.object({
  status: JobStatusSchema,
  /** Defaults to now; lets you back-date "applied on Monday". */
  at: z.iso.datetime().optional(),
  note: z.string().trim().max(500).optional(),
});
export type UpdateJobStatusRequest = z.infer<
  typeof UpdateJobStatusRequestSchema
>;
