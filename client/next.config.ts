import type { NextConfig } from 'next';

const dev = process.env.NODE_ENV === 'development';

const csp = [
  "default-src 'self'",
  // Next inlines its bootstrap scripts; eval is only for React's dev tooling.
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // PDF previews are blobs shown by the browser's own viewer.
  "frame-src 'self' blob:",
  "object-src 'self' blob:",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const config: NextConfig = {
  // or `next dev` writes an AGENTS.md into the project
  agentRules: false,
  experimental: { agentUpgrade: false },
  output: 'standalone',
  // this folder, even if a lockfile higher up would suggest otherwise
  outputFileTracingRoot: __dirname,
  turbopack: { root: __dirname },
  devIndicators: false,
  poweredByHeader: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
      ],
    },
  ],
};

export default config;
