import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Resume } from '@jumpjob/shared';
import { api } from '.';

const MAX_PDF_BYTES = 7 * 1024 * 1024;

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(new Error('Could not read the file.'));
    reader.readAsDataURL(blob);
  });

/** Writes the PDF to the app's cache and opens the system share sheet. */
export async function sharePdf(pdf: Promise<Blob>) {
  const file = new File(Paths.cache, 'resume.pdf');
  if (file.exists) file.delete();
  file.create();
  file.write(await toBase64(await pdf), { encoding: 'base64' });
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: 'Share resume' });
}

/** Null when the person backs out of the file picker. */
export async function importPdf(): Promise<Resume | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' });
  if (picked.canceled) return null;
  const asset = picked.assets[0]!;
  if ((asset.size ?? 0) > MAX_PDF_BYTES) throw new Error('The PDF must be under 7 MB.');
  const content = await api.importResume(await new File(asset.uri).base64());
  return api.createResume(content.name || 'Resume', content);
}
