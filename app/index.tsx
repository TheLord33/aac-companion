import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../src/lib/AuthProvider';
import { useFamily } from '../src/lib/FamilyProvider';
import { getOnboardingSeen } from '../src/lib/onboarding';
import { colors } from '../src/theme/theme';

export default function Index() {
  const { session, initializing } = useAuth();
  const { familyId, loading: familyLoading } = useFamily();
  const [onboardingSeen, setOnboardingSeen] = useState<boolean | null>(null);

  useEffect(() => {
    if (session && familyId) {
      getOnboardingSeen().then(setOnboardingSeen);
    }
  }, [session, familyId]);

  const checkingOnboarding = !!session && !!familyId && onboardingSeen === null;

  if (initializing || (session && familyLoading) || checkingOnboarding) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!session) return <Redirect href="/sign-in" />;
  if (!familyId) return <Redirect href="/family-setup" />;
  if (!onboardingSeen) return <Redirect href="/onboarding" />;
  return <Redirect href="/board" />;
}
