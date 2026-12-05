import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';

const accessTokenKey = 'conti.accessToken';

const SessionContext = createContext<{
  accessToken: string | null | undefined;
  saveAccessToken: (token: string) => Promise<void>;
} | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [accessToken, setAccessToken] = useState<string | null>();

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const token = Platform.OS === 'web' ? null : await SecureStore.getItemAsync(accessTokenKey);
        if (active) setAccessToken(token);
      } catch {
        if (active) setAccessToken(null);
      }
    }

    void restoreSession();
    return () => { active = false; };
  }, []);

  async function saveAccessToken(token: string) {
    if (typeof token !== 'string' || !token.trim()) {
      throw new Error('Login response did not contain an access token.');
    }

    if (Platform.OS !== 'web') {
      await SecureStore.setItemAsync(accessTokenKey, token);
    }
    setAccessToken(token);
  }

  return (
    <SessionContext.Provider value={{ accessToken, saveAccessToken }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession requires a SessionProvider.');
  return session;
}
