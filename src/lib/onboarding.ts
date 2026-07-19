import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_SEEN_KEY = 'onboarding.seen';

export async function getOnboardingSeen(): Promise<boolean> {
  const stored = await AsyncStorage.getItem(ONBOARDING_SEEN_KEY);
  return stored === 'true';
}

export async function setOnboardingSeen(seen: boolean): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_SEEN_KEY, seen ? 'true' : 'false');
}
