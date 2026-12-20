import type { ResumeContent } from '../builderEngine/types';

export interface SettingsRequest {
  default_provider?: 'managed' | 'local' | 'gemini' | 'openai' | 'anthropic' | null;
  default_model?: string | null;
  local_llm_url?: string | null;
  api_keys?: Partial<Record<'anthropic' | 'openai' | 'gemini', string | null>>;
}

export interface SettingsResponse {
  default_provider: string | null;
  default_model: string | null;
  local_llm_url: string | null;
  saved_keys: string[];
}

export interface ResumeRequest {
  name: string;
  content: ResumeContent;
}

export interface ResumeResponse {
  id: string;
  name: string;
  content: ResumeContent;
  is_template: boolean;
  updated_at: Date;
}

export interface ResumeIdRequest {
  id: string;
}

export interface ImportRequest {
  pdf_base64: string;
}
