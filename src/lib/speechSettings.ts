import AsyncStorage from '@react-native-async-storage/async-storage';

const RATE_KEY = 'settings.speechRate';
const VOICE_KEY = 'settings.voiceIdentifier';
const TILE_SIZE_KEY = 'settings.tileSize';

export type TileSize = 'small' | 'medium' | 'large';

export async function getSpeechRate(): Promise<number> {
  const stored = await AsyncStorage.getItem(RATE_KEY);
  return stored ? Number(stored) : 0.85;
}

export async function setSpeechRate(rate: number): Promise<void> {
  await AsyncStorage.setItem(RATE_KEY, String(rate));
}

export async function getVoiceIdentifier(): Promise<string | null> {
  return AsyncStorage.getItem(VOICE_KEY);
}

export async function setVoiceIdentifier(identifier: string | null): Promise<void> {
  if (identifier) {
    await AsyncStorage.setItem(VOICE_KEY, identifier);
  } else {
    await AsyncStorage.removeItem(VOICE_KEY);
  }
}

export async function getTileSize(): Promise<TileSize> {
  const stored = await AsyncStorage.getItem(TILE_SIZE_KEY);
  return (stored as TileSize) ?? 'medium';
}

export async function setTileSize(size: TileSize): Promise<void> {
  await AsyncStorage.setItem(TILE_SIZE_KEY, size);
}
