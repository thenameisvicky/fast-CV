import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, type Status, type WireItem } from '@jumpjob/shared';
import { haptic } from '@/haptics';
import { usePrefs } from '@/store/prefs';
import { api } from '.';

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: api.me });
export const useBilling = () => useQuery({ queryKey: ['billing'], queryFn: api.billing });
export const useModels = () => useQuery({ queryKey: ['models'], queryFn: api.models });
export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: api.settings });
export const useResumes = () => useQuery({ queryKey: ['resumes'], queryFn: api.resumes });
export const useWires = () => useQuery({ queryKey: ['wires'], queryFn: () => api.wires() });
export const useWire = (id: string) =>
  useQuery({
    queryKey: ['wire', id],
    queryFn: () => api.wire(id),
    // a result just crafted is saved through a queue, so it can be missing for a moment
    retry: (count, e) => count < 8 && e instanceof ApiError && e.status === 404,
    retryDelay: 1000,
  });

/** Managed or own key. Until the user picks, own key once the free credits are gone. */
export function useMode() {
  const chosen = usePrefs().mode;
  const me = useMe().data;
  const locked = !!me && !me.is_paid && me.credits_left === 0;
  return { locked, mode: chosen ?? (locked ? ('byo' as const) : ('managed' as const)) };
}

/** Moves a job to another stage. The list changes at once and goes back if the server refuses. */
export function useSetStatus() {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Status }) => api.updateWire(id, { status }),
    onMutate: async ({ id, status }) => {
      haptic('stageChanged');
      await cache.cancelQueries({ queryKey: ['wires'] });
      const before = cache.getQueryData<WireItem[]>(['wires']);
      cache.setQueryData<WireItem[]>(['wires'], (list) =>
        list?.map((w) => (w.id === id ? { ...w, status } : w)),
      );
      return { before };
    },
    onError: (_error, _input, context) => {
      haptic('failed');
      cache.setQueryData(['wires'], context?.before);
    },
    onSettled: (_data, _error, { id }) => {
      cache.invalidateQueries({ queryKey: ['wires'] });
      cache.invalidateQueries({ queryKey: ['wire', id] });
    },
  });
}
