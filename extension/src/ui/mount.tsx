import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { queryClient } from './data';
import './styles.css';

export const mount = (node: ReactNode) =>
  createRoot(document.getElementById('root')!).render(
    <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>,
  );
