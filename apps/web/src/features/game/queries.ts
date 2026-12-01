import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  answerResultSchema,
  leaderboardSchema,
  PAGE_LIMIT,
  questionSchema,
  statsSchema,
  type GameMode,
} from '@utka/shared';
import { api } from '@/api/client';

/** The server returns the pending question until it is answered, so asking again is safe. */
export function useQuestion(mode: GameMode) {
  return useQuery({
    queryKey: ['game', 'question', mode],
    queryFn: ({ signal }) => api('/game/questions', questionSchema, { method: 'POST', body: { mode }, signal }),
    // the next question appears only when the player asks for it
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });
}

export function useAnswer() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: string }) =>
      api(`/game/questions/${id}/answer`, answerResultSchema, { method: 'POST', body: { answer } }),
    onSuccess: (result) => {
      client.setQueryData(['game', 'stats'], result.stats);
      void client.invalidateQueries({ queryKey: ['game', 'leaderboard'] });
    },
  });
}

export const useStats = () =>
  useQuery({ queryKey: ['game', 'stats'], queryFn: ({ signal }) => api('/game/stats', statsSchema, { signal }) });

export function useLeaderboard(mode: GameMode | undefined) {
  return useQuery({
    queryKey: ['game', 'leaderboard', mode ?? 'all'],
    queryFn: ({ signal }) =>
      api(`/game/leaderboard?limit=${PAGE_LIMIT.default}${mode ? `&mode=${mode}` : ''}`, leaderboardSchema, {
        signal,
      }),
  });
}
