'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { describeError, type Resume } from '@jumpjob/shared';
import { importPdf } from '@/api/resume';
import { cx } from '@/utils/format';
import { Alert } from './Alert';

export function PdfDrop({ onImported }: { onImported: (resume: Resume) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const cache = useQueryClient();
  const upload = useMutation({
    mutationFn: importPdf,
    onSuccess: async (resume) => {
      await cache.invalidateQueries({ queryKey: ['resumes'] });
      onImported(resume);
    },
  });
  const take = (file?: File) => file && upload.mutate(file);

  return (
    <div className="flex flex-1 flex-col gap-2">
      <button
        type="button"
        disabled={upload.isPending}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
        className={cx(
          'flex w-full flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-8 disabled:opacity-60',
          over ? 'bg-muted' : 'hover:bg-muted',
        )}
      >
        <Upload size={20} aria-hidden />
        <span className="font-medium">
          {upload.isPending ? 'Reading your PDF…' : 'Drop your resume PDF here, or choose a file'}
        </span>
        <span className="text-muted-foreground text-xs">PDF, under 7 MB</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <Alert>{upload.error ? describeError(upload.error) : ''}</Alert>
    </div>
  );
}
