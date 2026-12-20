'use client';
import { useEffect, useState } from 'react';
import { describeError, type Run } from '@jumpjob/shared';
import { api } from '@/api';
import { Alert } from './Alert';

/** PDF of a saved result, or of resume content. `version` asks for a fresh copy. */
export function PdfPreview({
  source,
  version,
}: {
  source: { wireId: string } | { run: Run };
  version: number;
}) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    let made = '';
    setError('');
    ('wireId' in source ? api.wirePdf(source.wireId) : api.pdf(source.run)).then(
      (blob) => {
        if (!live) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      },
      (e) => live && setError(describeError(e)),
    );
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
    // The source object is rebuilt on every render; `version` says when it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  if (error) return <Alert>{error}</Alert>;
  if (!url) return <p className="text-muted-foreground grid flex-1 place-items-center p-8">Preparing the preview…</p>;
  return (
    <iframe
      title="Resume preview"
      // fit the page to the width, without the viewer's side panel
      src={`${url}#navpanes=0&view=FitH`}
      className="w-full flex-1 rounded-lg border bg-white"
    />
  );
}
