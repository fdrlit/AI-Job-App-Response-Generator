"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        setError(error.message);
        return;
      }
      setSent(true);
    } catch {
      setError("Ошибка сети. Проверь подключение и попробуй снова.");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-12">
      <div>
        <p className="font-doc mb-2 text-[11px] uppercase tracking-[0.25em] text-ink-soft">
          Par Avion · Cover Letters
        </p>
        <h1 className="font-doc text-2xl text-ink">Вход</h1>
      </div>

      {sent ? (
        <p className="text-sm text-ink-soft">
          Ссылка для входа отправлена на {email}. Проверь почту.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-doc text-[11px] uppercase tracking-[0.15em] text-ink-soft">
              Email
            </span>
            <input
              type="email"
              required
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {error && <p className="text-sm text-airmail-red">{error}</p>}
          <button type="submit" className="stamp-btn self-start bg-ink text-paper-raised">
            Получить ссылку для входа
          </button>
        </form>
      )}
    </main>
  );
}
