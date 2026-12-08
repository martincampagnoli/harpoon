import { UpdateJobRequestSchema } from '@harpoon/contracts';
import {
  JobEditFormSchema,
  toJobEditForm,
  toJobPatchInput,
} from './job-edit.model';
import { sampleJob } from './sample-job';

describe('job edit model', () => {
  it('round-trips the editable facts', () => {
    const job = sampleJob();
    const patch = UpdateJobRequestSchema.parse(
      toJobPatchInput(toJobEditForm(job)),
    );
    expect(patch).toMatchObject({
      title: job.title,
      countryCode: 'EE',
      salary: job.salary,
      languageReqs: job.languageReqs,
    });
  });

  it('maps "unknown" choices and an empty salary back to null', () => {
    const form = toJobEditForm(sampleJob());
    form.countryCode = '';
    form.workMode = '';
    form.seniority = '';
    form.salary.min = null;
    form.salary.max = null;
    expect(toJobPatchInput(form)).toMatchObject({
      countryCode: null,
      workMode: null,
      seniority: null,
      salary: null,
    });
  });

  it('reports contract errors on the edited fields', () => {
    const form = toJobEditForm(sampleJob());
    form.title = '';
    form.salary.min = 9000;
    form.salary.max = 5000;
    const paths = JobEditFormSchema.safeParse(form).error?.issues.map((i) =>
      i.path.join('.'),
    );
    expect(paths).toEqual(expect.arrayContaining(['title', 'salary.max']));
  });
});
