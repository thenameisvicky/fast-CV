import type { PreviewParts, ResumeContent, Verification } from '../builderEngine/types';

export type Vendor = 'anthropic' | 'openai';
export type WireMode = 'managed' | 'byo' | 'local';
export type WireStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export interface LlmRequest {
  vendor: Vendor;
  model: string;
  system: string;
  user: string;
  maxTokens: number;
}

export interface LlmResult {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface LlmClient {
  complete(request: LlmRequest): Promise<LlmResult>;
}

export interface JobSummary {
  title: string | null;
  company: string | null;
  keywords: string[];
}

export interface Run extends ResumeContent {
  jd?: JobSummary;
  gaps?: string[];
  verification?: Verification;
}

export interface ManagedRequest {
  resume_id: string;
  job_description: string;
  model_id: string;
  job_url?: string;
  contact?: string;
}

export interface ManagedResponse {
  wire_id: string;
  result: Run;
  credits_left: number;
}

export interface SaveRequest {
  resume_id: string;
  job_url?: string;
  contact?: string;
  provider: string;
  model: string;
  mode: 'byo' | 'local';
  result: Run;
}

export interface RenderRequest {
  resume_id?: string;
  run: Run;
  editable: boolean;
  font_base: string;
}

export interface RenderResponse extends PreviewParts {
  run: Run;
}

export interface PdfRequest {
  run: Run;
}

export interface WireIdRequest {
  id: string;
}

export interface WireChanges {
  result?: Run;
  status?: WireStatus;
}

export interface UpdateWireRequest extends WireIdRequest, WireChanges {}

export interface ListRequest {
  before?: string;
}

/** What travels on the queue. */
export interface WireSavedMessage {
  wireId: string;
  userId: string;
  resumeId: string;
  jobUrl: string | null;
  contact: string | null;
  provider: string;
  model: string;
  mode: WireMode;
  result: Run;
}

export interface WireListItem {
  id: string;
  created_at: Date;
  title: string | null;
  company: string | null;
  mode: WireMode;
  provider: string;
  model: string;
  job_url: string | null;
  contact: string | null;
  status: WireStatus;
}

export interface WireResponse extends WireListItem {
  resume_id: string | null;
  result: Run;
}

export interface ModelResponse {
  id: string;
  provider: Vendor;
  model: string;
  label: string;
  credit_multiplier: number;
}
