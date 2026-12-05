import { isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { axiosInstance } from './axiosInstance';
import { queryClient } from './provider';

const accessTokenKey = 'conti.accessToken';

type SessionState = {
  accessToken: string | null | undefined;
  isRestoring: boolean;
  restoreError: string | null;
  restoreSession: () => Promise<void>;
  saveAccessToken: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useSession = create<SessionState>()((set, get) => ({
  accessToken: undefined,
  isRestoring: false,
  restoreError: null,

  async restoreSession() {
    if (get().accessToken !== undefined || get().isRestoring) return;
    set({ isRestoring: true, restoreError: null });

    try {
      const token = Platform.OS === 'web' ? null : await SecureStore.getItemAsync(accessTokenKey);

      if (token) {
        try {
          await axiosInstance.get('/auth/verify', {
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch (error) {
          if (!isAxiosError(error) || error.response?.status !== 401) throw error;

          if (get().accessToken === undefined) {
            await SecureStore.deleteItemAsync(accessTokenKey).catch(() => {});
            if (get().accessToken === undefined) set({ accessToken: null });
          }
          return;
        }
      }

      if (get().accessToken === undefined) set({ accessToken: token });
    } catch {
      if (get().accessToken === undefined) {
        set({ restoreError: 'Could not verify your session. Check your connection and try again.' });
      }
    } finally {
      set({ isRestoring: false });
    }
  },
  async signOut() {
    if (Platform.OS !== 'web') {
      await SecureStore.deleteItemAsync(accessTokenKey);
    }
    queryClient.removeQueries({ queryKey: ['allGroups'] });
    queryClient.removeQueries({ queryKey: ['groupDetails'] });
    set({ accessToken: null, restoreError: null });
  },

  async saveAccessToken(token) {
    if (typeof token !== 'string' || !token.trim()) {
      throw new Error('Login response did not contain an access token.');
    }

    if (Platform.OS !== 'web') {
      await SecureStore.setItemAsync(accessTokenKey, token);
    }
    set({ accessToken: token });
  },
}));
