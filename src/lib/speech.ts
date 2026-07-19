import * as Speech from 'expo-speech';
import { getSpeechRate, getVoiceIdentifier } from './speechSettings';

export async function speak(text: string): Promise<void> {
  const [rate, voice] = await Promise.all([getSpeechRate(), getVoiceIdentifier()]);
  Speech.stop();
  Speech.speak(text, {
    rate,
    pitch: 1.0,
    voice: voice ?? undefined,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}
