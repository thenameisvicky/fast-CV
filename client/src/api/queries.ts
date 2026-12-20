import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { describeError, type Status, type WireItem } from '@jumpjob/shared';
import { useFeedback } from '@/context/Feedback';
import { api } from '.';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: api.me });
export const useResumes = () => useQuery({ queryKey: ['resumes'], queryFn: api.resumes });
export const useModels = () => useQuery({ queryKey: ['models'], queryFn: api.models });
export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: api.settings });
export const useBilling = () => useQuery({ queryKey: ['billing'], queryFn: api.billing });

/** True once the visitor is known to be signed in. Anyone else is sent to the sign-in page. */
export function useSignedIn() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api.restore().then(
      (signedIn) => (signedIn ? setReady(true) : router.replace('/signin')),
      () => router.replace('/signin'),
    );
  }, [router]);
  return ready;
}

const PAGE = 50;
export const MAX_WIRES = 200;

async function allWires() {
  const list: WireItem[] = [];
  while (list.length < MAX_WIRES) {
    const page = await api.wires(list.at(-1)?.created_at);
    list.push(...page);
    if (page.length < PAGE) break;
  }
  return list;
}

export const useWires = () => useQuery({ queryKey: ['wires'], queryFn: allWires });

/** Moves a card at once and puts it back if the server refuses. */
export function useSetStatus() {
  const cache = useQueryClient();
  const { toast } = useFeedback();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) =>
      api.updateWire(id, { status }),
    onMutate: async ({ id, status }) => {
      await cache.cancelQueries({ queryKey: ['wires'] });
      const before = cache.getQueryData<WireItem[]>(['wires']);
      cache.setQueryData<WireItem[]>(['wires'], (list) =>
        list?.map((w) => (w.id === id ? { ...w, status } : w)),
      );
      return { before };
    },
    onError: (error, _, context) => {
      cache.setQueryData(['wires'], context?.before);
      toast(describeError(error));
    },
    onSuccess: (wire) => cache.setQueryData(['wire', wire.id], wire),
  });
}
