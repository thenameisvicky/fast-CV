export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export const fullDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium' });

export const safeUrl = (url: string | null) => (url && /^https?:/.test(url) ? url : undefined);

export const cx = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
