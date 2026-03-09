import { Redirect } from 'expo-router';
import { useAppSelector } from '../src/store';

export default function Index() {
  const { isAuthenticated } = useAppSelector(s => s.auth);
  return <Redirect href={isAuthenticated ? '/(tabs)/dashboard' : '/(auth)/login'} />;
}