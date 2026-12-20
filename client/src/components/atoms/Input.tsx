import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cx } from '@/utils/format';

const base =
  'w-full rounded-lg border-[1.5px] bg-background px-3 text-sm transition-colors placeholder:text-muted-foreground focus:border-foreground';

export const Input = ({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} className={cx(base, 'h-9', className)} />
);

export const Textarea = ({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...props} className={cx(base, 'field-sizing-content min-h-20 py-2', className)} />
);

export const Select = ({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...props} className={cx(base, 'h-9', className)} />
);
