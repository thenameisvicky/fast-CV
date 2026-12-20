import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

const api = process.env.WXT_API_URL || 'http://localhost:8080';
const origin = (url: string) => `${new URL(url).protocol}//${new URL(url).hostname}/*`;

export default defineConfig({
  srcDir: 'src',
  // not .output: file pickers hide dot folders, and this is the folder you load in the browser
  outDir: 'dist',
  modules: ['@wxt-dev/module-react'],
  imports: false,
  alias: {
    '@jumpjob/shared': path.resolve(__dirname, '../client/src/components/common/shared/index.ts'),
    '@jumpjob/logo': path.resolve(__dirname, '../client/src/components/common/shared/web/index.ts'),
  },
  vite: () => ({
    plugins: [tailwindcss()],
    // the shared API client lives in ../client; give it this app's zod
    resolve: { alias: { zod: path.resolve(__dirname, 'node_modules/zod') } },
  }),
  manifest: ({ browser }) => ({
    name: 'JumpJob',
    description: 'Re-angle your existing resume to the job you are looking at, without inventing anything.',
    permissions: ['activeTab', 'storage', 'identity', 'scripting'],
    host_permissions: [...new Set([
      origin(api),
      'https://generativelanguage.googleapis.com/*',
      'https://api.openai.com/*',
      'https://api.anthropic.com/*',
      'http://localhost/*',
      'http://127.0.0.1/*',
    ])],
    // asked for one site at a time, when the user turns the launcher on there
    optional_host_permissions: ['*://*/*'],
    action: { default_title: 'JumpJob' },
    web_accessible_resources: [
      {
        // the launcher on a site the user switched on loads its styles this way too
        resources: ['panel.html', 'content-scripts/launcher.css'],
        matches: ['*://*/*'],
        ...(browser === 'chrome' ? { use_dynamic_url: true } : {}),
      },
    ],
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'jumpjob@jumpjob.in',
              strict_min_version: '128.0',
              data_collection_permissions: {
                required: ['authenticationInfo', 'personallyIdentifyingInfo', 'websiteContent'],
              },
            },
          },
        }
      : {}),
  }),
});
