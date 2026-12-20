import { DEFAULT_MODELS, tailorResume, type Vendor } from '@jumpjob/shared';
import { getKey } from '@/store/keys';
import { api } from '.';

export interface CraftInput {
  resumeId: string;
  jobText: string;
  jobUrl?: string;
  mode: 'managed' | 'byo';
  managedModelId?: string;
  vendor: Vendor;
  modelName?: string;
}

/** Returns the id of the saved result. */
export async function craft(input: CraftInput, progress: (stage: string) => void): Promise<string> {
  const job_url = /^https?:\/\//.test(input.jobUrl ?? '') ? input.jobUrl : undefined;

  if (input.mode === 'managed') {
    progress('Crafting, this can take a minute');
    const models = await api.models();
    const model = models.find((m) => m.id === input.managedModelId) ?? models[0];
    if (!model) throw new Error('No managed model is available.');
    const done = await api.craftManaged({
      resume_id: input.resumeId,
      model_id: model.id,
      job_description: input.jobText,
      job_url,
    });
    return done.wire_id;
  }

  const apiKey = await getKey(input.vendor);
  if (!apiKey) throw new Error('Add your API key under Account, Model and key.');
  const model = input.modelName || DEFAULT_MODELS[input.vendor];
  const resume = await api.resume(input.resumeId);
  const draft = await tailorResume(
    resume.content,
    input.jobText,
    { provider: input.vendor, model, apiKey },
    progress,
  );
  progress('Checking it against your resume');
  // the server checks the result against the resume; neither call carries the key
  const checked = await api.render(resume.id, draft);
  const saved = await api.saveWire({
    resume_id: resume.id,
    job_url,
    provider: input.vendor,
    model,
    mode: 'byo',
    result: checked.run,
  });
  return saved.wire_id;
}
