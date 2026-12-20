'use client';
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Button } from '@/components/atoms/Button';

interface Ask {
  title: string;
  message: string;
  confirmLabel: string;
}

interface Feedback {
  toast: (text: string) => void;
  confirm: (ask: Ask) => Promise<boolean>;
}

const Context = createContext<Feedback>({ toast: () => {}, confirm: async () => false });

export const useFeedback = () => useContext(Context);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ id: number; text: string }>();
  const [ask, setAsk] = useState<Ask & { resolve: (ok: boolean) => void }>();

  const toast = useCallback((text: string) => {
    const id = Date.now();
    setMessage({ id, text });
    setTimeout(() => setMessage((m) => (m?.id === id ? undefined : m)), 4000);
  }, []);
  const confirm = useCallback(
    (next: Ask) => new Promise<boolean>((resolve) => setAsk({ ...next, resolve })),
    [],
  );

  const answer = (ok: boolean) => {
    ask?.resolve(ok);
    setAsk(undefined);
  };

  return (
    <Context.Provider value={{ toast, confirm }}>
      {children}
      {ask && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={() => answer(false)}
          className="bg-card text-foreground m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border p-6 shadow-lg backdrop:bg-black/50"
        >
          <h2 className="text-lg font-semibold">{ask.title}</h2>
          <p className="text-muted-foreground mt-1">{ask.message}</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={() => answer(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => answer(true)}>
              {ask.confirmLabel}
            </Button>
          </div>
        </dialog>
      )}
      {message && (
        <p
          role="status"
          className="bg-card fixed right-4 bottom-4 z-50 rounded-lg border px-4 py-3 shadow-lg"
        >
          {message.text}
        </p>
      )}
    </Context.Provider>
  );
}
