import { useQuery } from "@tanstack/react-query";

import { getSession } from "@/lib/auth-client";

export function useSession() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const session = await getSession();
      return session;
    },
    staleTime: 1000 * 60 * 5,
    refetchInterval: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchOnReconnect: true,
  });

  return {
    data: data?.data,
    session: data?.data?.session,
    user: data?.data?.user,
    isPending,
    error,
    refetch,
  };
}
