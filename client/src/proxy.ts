import { NextResponse, type NextRequest } from 'next/server';

/**
 * The browser only talks to this app; /api is forwarded to the backend, so no CORS is needed.
 * API_URL is read on each request, so one build works in every environment.
 */
export function proxy(req: NextRequest) {
  const api = process.env.API_URL || 'http://localhost:8080';
  return NextResponse.rewrite(new URL(req.nextUrl.pathname + req.nextUrl.search, api));
}

export const config = { matcher: '/api/:path*' };
