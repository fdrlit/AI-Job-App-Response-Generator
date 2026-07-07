"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

export default function AuthWidget() {
  const [user, setUser] = useState<User | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoaded(true));

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function logout() {
    const supabase = createClient();
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore network errors on logout, still clear local state
    }
    setUser(null);
  }

  if (!loaded) return null;

  return (
    <div className="font-doc flex items-center gap-3 text-[11px] uppercase tracking-[0.1em]">
      {user ? (
        <>
          <span className="text-ink-soft normal-case tracking-normal">{user.email}</span>
          <button onClick={logout} className="text-airmail-blue underline underline-offset-4">
            Выйти
          </button>
        </>
      ) : (
        <a href="/login" className="text-airmail-blue underline underline-offset-4">
          Войти
        </a>
      )}
    </div>
  );
}
