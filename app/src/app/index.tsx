import { useSession } from '@/lib/session';
import { Redirect } from 'expo-router';

export default function Index() {
  const { accessToken } = useSession();
  return <Redirect href={accessToken ? '/(tabs)/home' : '/auth/login'} />;
}
