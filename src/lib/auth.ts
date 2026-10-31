import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export function useAuthUser() {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setState({ user: data.user, loading: false }));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setState({ user: session?.user ?? null, loading: false }));
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}

export function useDisplayName(user: User | null) {
  const [name, setName] = useState<string>("");
  useEffect(() => {
    if (!user) return setName("");
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle()
      .then(({ data }) => setName(data?.display_name ?? user.email ?? ""));
  }, [user]);
  return name;
}
