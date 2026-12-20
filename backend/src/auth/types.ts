export type SocialProvider = 'google' | 'github';

export interface SignupRequest {
  email: string;
  password: string;
  full_name?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SsoRequest {
  provider: SocialProvider;
  code: string;
  code_verifier: string;
  redirect_uri: string;
  nonce?: string;
}

export interface RefreshRequest {
  refresh_token?: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  expires_at: Date;
  user_id: string;
}

export interface MeResponse {
  user_id: string;
  email: string;
  full_name: string | null;
  plan: string;
  status: string;
  is_paid: boolean;
  credits_left: number;
  resets_on: Date | null;
  flags: Record<string, boolean>;
}

export interface Identity {
  subject: string;
  email: string | null;
  name: string | null;
}

export interface IdentityProviders {
  exchange(request: SsoRequest): Promise<Identity>;
  publicClientIds(): Record<SocialProvider, string>;
}

export interface OAuthCredentials {
  clientId: string;
  clientSecret: string;
}
