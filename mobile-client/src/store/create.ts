import { useSyncExternalStore } from 'react';

/** A tiny store: a value, a way to change it, and a hook that follows it. */
export function createStore<T extends object>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  const get = () => value;
  const set = (patch: Partial<T>) => {
    value = { ...value, ...patch };
    listeners.forEach((l) => l());
  };
  return { get, set, use: () => useSyncExternalStore(subscribe, get, get) };
}
