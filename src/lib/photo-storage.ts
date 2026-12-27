import {Directory, File, Paths} from 'expo-file-system';
import {Platform} from 'react-native';
import {supabase} from './supabase';

const photoBucket = 'sleep-photos';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Foto tidak dapat disimpan di browser.'));
    };
    reader.onerror = () => reject(reader.error ?? new Error('Foto tidak dapat dibaca.'));
    reader.readAsDataURL(blob);
  });
}

async function fetchPhotoBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  if (!response.ok) throw new Error(`Foto tidak dapat dibaca (${response.status}).`);
  return response.blob();
}

export async function persistLocalPhoto(uri: string, filename: string): Promise<string> {
  if (Platform.OS === 'web') return blobToDataUrl(await fetchPhotoBlob(uri));

  const directory = new Directory(Paths.document, 'sleeptrack-photos');
  directory.create({idempotent: true, intermediates: true});
  const destination = new File(directory, `${filename}.jpg`);
  await new File(uri).copy(destination);
  return destination.uri;
}

export async function uploadRemotePhoto(uri: string, userId: string, filename: string): Promise<string> {
  if (!supabase) throw new Error('Supabase belum siap untuk mengunggah foto.');

  const body = Platform.OS === 'web'
    ? await fetchPhotoBlob(uri)
    : await new File(uri).bytes();
  const objectPath = `${userId}/${filename}.jpg`;
  const {error} = await supabase.storage
    .from(photoBucket)
    .upload(objectPath, body, {contentType: 'image/jpeg', upsert: false});
  if (error) throw error;
  return objectPath;
}

export async function getRemotePhotoUrl(objectPath: string): Promise<string> {
  if (!supabase) throw new Error('Supabase belum siap untuk memuat foto.');

  const {data, error} = await supabase.storage
    .from(photoBucket)
    .createSignedUrl(objectPath, 60 * 60 * 24);
  if (error) throw error;
  return data.signedUrl;
}

export async function removeRemotePhoto(objectPath: string): Promise<void> {
  if (!supabase) throw new Error('Supabase belum siap untuk menghapus foto.');

  const {error} = await supabase.storage.from(photoBucket).remove([objectPath]);
  if (error) throw error;
}

export function removeLocalPhoto(uri: string): void {
  if (uri.startsWith('data:')) return;
  const file = new File(uri);
  if (file.exists) file.delete();
}
