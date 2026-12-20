import { queryOptions, useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

export interface AuthUser {
  id: string;
  email: string;
}

export const authUserQueryOptions = queryOptions({
  queryKey: ["auth", "user"],
  queryFn: async (): Promise<AuthUser | null> => {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    return user ? { id: user.id, email: user.email ?? "" } : null;
  },
  staleTime: Infinity,
});

/** Who is signed in, for showing the right controls. Access itself is enforced by the database. */
export function useAuth() {
  const hydrated = useHydrated();
  const userQuery = useQuery({ ...authUserQueryOptions, enabled: hydrated });
  const user = userQuery.data ?? null;
  const userId = user?.id;

  const hostQuery = useQuery({
    queryKey: ["auth", "isHost", userId],
    enabled: userId !== undefined,
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<boolean> => {
      if (userId === undefined) return false;
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "host" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });

  return {
    user,
    isHost: hostQuery.data === true,
    isLoading: !hydrated || userQuery.isPending,
    isHostLoading: userId !== undefined && hostQuery.isPending,
  };
}
