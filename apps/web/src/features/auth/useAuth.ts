import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userSchema, type Credentials, type User } from '@utka/shared';
import { api, ApiError, apiVoid } from '@/api/client';

/** The signed-in user, or null for a guest. */
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async ({ signal }): Promise<User | null> => {
      try {
        return await api('/auth/me', userSchema, { signal });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 5 * 60_000,
  });
}

export function useSignIn(mode: 'login' | 'register') {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Credentials) => api(`/auth/${mode}`, userSchema, { method: 'POST', body }),
    onSuccess: (user) => {
      // nothing cached for the previous visitor may survive
      client.removeQueries({ queryKey: ['favorites'] });
      client.removeQueries({ queryKey: ['game'] });
      client.setQueryData(['me'], user);
    },
  });
}

export function useSignOut() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => apiVoid('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      client.removeQueries({ queryKey: ['favorites'] });
      client.removeQueries({ queryKey: ['game'] });
      client.setQueryData(['me'], null);
    },
  });
}
