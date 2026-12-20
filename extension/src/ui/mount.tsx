import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { queryClient } from './data';
import { followHeight } from './frame';
import './styles.css';

export function mount(node: ReactNode) {
  const root = document.getElementById('root')!;
  followHeight(root);
  createRoot(root).render(<QueryClientProvider client={queryClient}>{node}</QueryClientProvider>);
}
