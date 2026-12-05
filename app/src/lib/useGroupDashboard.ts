import { useQueries, useQuery } from '@tanstack/react-query';
import query from './query/query';

export function useGroupDashboard() {
  const groups = useQuery({ queryKey: ['allGroups'], queryFn: query.allGroups });
  const details = useQueries({
    queries: (groups.data?.Allgroups ?? []).map(({ id }) => ({
      queryKey: ['groupDetails', id], queryFn: () => query.groupDetails(id),
    })),
  });
  return {
    groups: details.flatMap((result) => result.data ? [result.data] : []),
    loading: groups.isPending || details.some((result) => result.isPending),
    error: groups.error ?? details.find((result) => result.isError)?.error,
    refresh: () => {
      if (groups.isError) void groups.refetch();
      for (const result of details) void result.refetch();
    },
  };
}
