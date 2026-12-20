import type { Resume } from '@jumpjob/shared';
import { api } from '.';

const readBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]!);
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(file);
  });

export async function importPdf(file: File): Promise<Resume> {
  if (file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
  if (file.size > 7 * 1024 * 1024) throw new Error('The PDF must be under 7 MB.');
  const content = await api.importResume(await readBase64(file));
  return api.createResume(content.name || 'Resume', content);
}

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
