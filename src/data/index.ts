import { File, Paths } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { shareAsync } from 'expo-sharing';
export { openRepository } from './sqlite';
export async function exportJSON(json: string) {
  const file = new File(Paths.cache, 'attendly-backup.json');
  file.create({ overwrite: true });
  file.write(json);
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}
export async function importJSON(): Promise<string | null> {
  const result = await getDocumentAsync({
    type: ['application/json', 'text/plain'],
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  return new File(result.assets[0].uri).text();
}
