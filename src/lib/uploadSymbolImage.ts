import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

// Custom symbol photos are picked from the local library/camera as a
// file:// URI. Before a symbol row can sync to another device, that local
// file has to become a durable, shared URL - this uploads it once and
// returns the public URL to store in the row going forward.
export async function uploadSymbolImage(
  familyId: string,
  symbolId: string,
  localFileUri: string
): Promise<string> {
  const base64 = await FileSystem.readAsStringAsync(localFileUri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const path = `${familyId}/${symbolId}.jpg`;

  const { error } = await supabase.storage
    .from('symbol-images')
    .upload(path, decode(base64), { contentType: 'image/jpeg', upsert: true });

  if (error) throw error;

  const { data } = supabase.storage.from('symbol-images').getPublicUrl(path);
  return data.publicUrl;
}

export function isLocalFileUri(uri: string | null): boolean {
  return !!uri && uri.startsWith('file://');
}
