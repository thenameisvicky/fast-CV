export interface Principal {
  id: string;
  email: string;
  plan: 'free' | 'managed';
  status: 'active' | 'past_due' | 'canceled';
  periodEnd: Date | null;
  flags: Record<string, boolean>;
}

/** Resolves a token subject to a principal; null when the user is missing or inactive. */
export type PrincipalLookup = (userId: string) => Promise<Principal | null>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: Principal;
      requestId?: string;
    }
  }
}
