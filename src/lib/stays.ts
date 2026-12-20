import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Stay = Tables<"farm_stays">;

export const staysQueryOptions = queryOptions({
  queryKey: ["stays"],
  queryFn: async (): Promise<Stay[]> => {
    const { data, error } = await supabase
      .from("farm_stays")
      .select("*")
      .order("name", { ascending: true });
    if (error) throw new Error(error.message);
    return data;
  },
  staleTime: 5 * 60 * 1000,
});

export const stayQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["stays", slug],
    queryFn: async (): Promise<Stay | null> => {
      const { data, error } = await supabase
        .from("farm_stays")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
