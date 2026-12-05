import { useSession } from '@/lib/session';
import { Redirect } from 'expo-router';

export default function Index() {
  const accessToken = useSession((state) => state.accessToken);
  return <Redirect href={accessToken ? '/(tabs)/home' : '/auth/login'} />;
}
