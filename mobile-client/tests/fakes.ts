/** The phone's secure store, in memory. Jest mocks expo-secure-store with this. */
export const secure = new Map<string, string>();
export const secureStore = {
  getItemAsync: async (k: string) => secure.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => void secure.set(k, v),
  deleteItemAsync: async (k: string) => void secure.delete(k),
};

export const resume = {
  id: 'r1',
  name: 'Backend',
  is_template: false,
  updated_at: '2026-12-01T00:00:00Z',
  content: { name: 'Asha Rao', summary: { id: 's1', text: 'Backend engineer.' } },
};

export const wire = (id: string, status: string) => ({
  id,
  status,
  created_at: '2026-12-01T00:00:00Z',
  title: `Engineer ${id}`,
  company: 'Acme',
  mode: 'byo',
  provider: 'gemini',
  model: 'm',
  job_url: null,
  contact: null,
});
