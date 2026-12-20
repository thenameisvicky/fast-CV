'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { describeError, type Resume } from '@jumpjob/shared';
import { api } from '@/api';
import { cx } from '@/utils/format';
import { Alert } from './Alert';
import { Loader } from './Loader';

const readBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]!);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });

async function importPdf(file: File): Promise<Resume> {
  if (file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
  if (file.size > 7 * 1024 * 1024) throw new Error('The PDF must be under 7 MB.');
  const content = await api.importResume(await readBase64(file));
  return api.createResume(content.name || 'Resume', content);
}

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

  if (upload.isPending) return <Loader action="pack" label="Reading your PDF" />;
  return (
    <div className="flex flex-1 flex-col gap-2">
      <button
        type="button"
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
          'flex w-full flex-1 flex-col items-center justify-center gap-1 rounded-xl border-[1.5px] border-dashed border-foreground/40 p-8 transition-colors hover:border-foreground',
          over ? 'border-foreground bg-muted' : 'hover:bg-muted',
        )}
      >
        <Upload size={20} aria-hidden />
        <span className="font-medium">
          Drop your resume PDF here, or choose a file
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
