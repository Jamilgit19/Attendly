import { webRepository } from './web';
export async function openRepository() {
  return webRepository(
    window.localStorage,
    process.env.EXPO_PUBLIC_DEMO === '1' ? 'attendly.preview.v1' : 'attendly.v1',
  );
}
export async function exportJSON(json: string) {
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'attendly-backup.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function importJSON(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (file) file.text().then(resolve, reject);
      else resolve(null);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}
