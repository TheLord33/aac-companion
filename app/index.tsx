import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../src/lib/AuthProvider';
import { useFamily } from '../src/lib/FamilyProvider';
import { colors } from '../src/theme/theme';

export default function Index() {
  const { session, initializing } = useAuth();
  const { familyId, loading: familyLoading } = useFamily();

  if (initializing || (session && familyLoading)) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!session) return <Redirect href="/sign-in" />;
  if (!familyId) return <Redirect href="/family-setup" />;
  return <Redirect href="/board" />;
}
