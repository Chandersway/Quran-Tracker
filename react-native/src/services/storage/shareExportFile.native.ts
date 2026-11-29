import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Writes a binary export to the cache and opens the system share sheet (save, mail, Drive…). */
export async function shareExportFile(
  bytes: Uint8Array,
  fileName: string,
  mimeType: string,
  uti: string,
): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  await file.write(bytes);
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is unavailable on this device');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: fileName, UTI: uti });
}
