"use client";

import { useState } from "react";
import { COUNTRIES, getCountry, type Tone } from "@/lib/countries";
import AuthWidget from "@/components/AuthWidget";
import Postmark from "@/components/Postmark";
import BackgroundInput from "@/components/BackgroundInput";
import { downloadDocx, downloadPdf } from "@/lib/export";

type Step = "form" | "loading" | "result" | "error";

const FREE_LIMIT = 3;

export default function Home() {
  const [countryCode, setCountryCode] = useState(COUNTRIES[0].code);
  const [language, setLanguage] = useState(COUNTRIES[0].language);
  const [industry, setIndustry] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [candidateBackground, setCandidateBackground] = useState("");
  const [tone, setTone] = useState<Tone>(COUNTRIES[0].defaultTone);
  const [toneTouched, setToneTouched] = useState(false);

  const [step, setStep] = useState<Step>("form");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [payError, setPayError] = useState("");

  function handleCountryChange(code: string) {
    const country = getCountry(code);
    setCountryCode(code);
    setLanguage(country.language);
    if (!toneTouched) setTone(country.defaultTone);
  }

  async function generate() {
    setStep("loading");
    setError("");
    setLimitReached(false);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          countryCode,
          language,
          industry,
          jobDescription,
          candidateBackground,
          tone,
        }),
      });

      const data = await res.json();

      if (res.status === 402) {
        setError("Бесплатные генерации закончились. Оформи подписку, чтобы продолжить.");
        setLimitReached(true);
        setStep("error");
        return;
      }

      if (!res.ok) {
        setError(data.error || "Что-то пошло не так, попробуй ещё раз.");
        setStep("error");
        return;
      }

      setResult(data.result);
      setRemaining(typeof data.remaining === "number" ? data.remaining : null);
      setStep("result");
    } catch {
      setError("Ошибка сети. Проверь подключение и попробуй снова.");
      setStep("error");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    generate();
  }

  function copyResult() {
    navigator.clipboard.writeText(result);
  }

  async function startCheckout(kind: "card" | "crypto") {
    setPayError("");
    try {
      const res = await fetch(kind === "card" ? "/api/checkout" : "/api/checkout/crypto", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || "Не удалось начать оплату");
        return;
      }
      window.location.href = data.url;
    } catch {
      setPayError("Ошибка сети при попытке оплаты");
    }
  }

  async function downloadResult(format: "pdf" | "docx") {
    if (format === "pdf") {
      downloadPdf(result);
    } else {
      await downloadDocx(result);
    }
  }

  const selectedCountry = getCountry(countryCode);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 py-10 md:py-14">
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="font-doc mb-2 text-[11px] uppercase tracking-[0.25em] text-ink-soft">
            Par Avion · Cover Letters
          </p>
          <h1 className="font-doc text-[1.9rem] leading-[1.2] text-ink md:text-4xl">
            Один опыт.
            <br />
            Форма — под рынок.
          </h1>
          <p className="mt-3 max-w-xs text-sm text-ink-soft">
            ИИ переписывает твой опыт под деловые нормы страны, куда ты откликаешься.
          </p>
        </div>
        <div className="flex flex-col items-end gap-3">
          <Postmark country={selectedCountry} />
          <AuthWidget />
        </div>
      </header>

      <div className="h-px bg-paper-line" />

      {(step === "form" || step === "loading") && (
        <form onSubmit={handleSubmit} className="flex flex-col">
          <FieldRow n="01" label="Страна / рынок вакансии">
            <select
              className="field-input"
              value={countryCode}
              onChange={(e) => handleCountryChange(e.target.value)}
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </FieldRow>

          <FieldRow n="02" label="Язык отклика">
            <input
              className="field-input"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              placeholder={selectedCountry.languageLabel}
            />
          </FieldRow>

          <FieldRow n="03" label="Индустрия / сфера">
            <input
              className="field-input"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              placeholder="IT, медицина, маркетинг, строительство..."
              required
            />
          </FieldRow>

          <FieldRow n="04" label="Описание вакансии">
            <textarea
              className="field-input min-h-28 resize-y"
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Вставь текст объявления о вакансии"
              required
            />
          </FieldRow>

          <FieldRow n="05" label="О себе">
            <BackgroundInput value={candidateBackground} onChange={setCandidateBackground} />
          </FieldRow>

          <FieldRow n="06" label="Тон" last>
            <select
              className="field-input"
              value={tone}
              onChange={(e) => {
                setTone(e.target.value as Tone);
                setToneTouched(true);
              }}
            >
              <option value="formal">Формальный</option>
              <option value="neutral">Нейтральный</option>
              <option value="informal">Неформальный</option>
            </select>
          </FieldRow>

          <button
            type="submit"
            disabled={step === "loading"}
            className="stamp-btn mt-6 self-start bg-ink text-paper-raised disabled:opacity-50"
          >
            {step === "loading" ? "Генерируем письмо…" : "Сгенерировать отклик"}
          </button>

          {remaining !== null && (
            <p className="font-doc mt-3 text-[11px] tracking-wide text-ink-soft">
              Осталось бесплатных писем: {remaining} из {FREE_LIMIT}
            </p>
          )}
        </form>
      )}

      {step === "result" && (
        <section className="flex flex-col gap-5">
          <div className="letter-sheet relative border border-paper-line bg-paper-raised p-6 shadow-[5px_6px_0_0_rgba(30,42,56,0.07)] md:p-8">
            <div className="mb-4 flex items-start justify-between gap-4 border-b border-paper-line pb-4">
              <span className="font-doc text-[11px] uppercase tracking-[0.15em] text-ink-soft">
                Готовое письмо · {selectedCountry.label}
              </span>
              <Postmark country={selectedCountry} size={64} />
            </div>
            <pre className="whitespace-pre-wrap font-body text-[0.95rem] leading-relaxed text-ink">
              {result}
            </pre>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={copyResult} className="stamp-btn border border-ink text-ink">
              Скопировать
            </button>
            <button onClick={generate} className="stamp-btn border border-ink text-ink">
              Ещё вариант
            </button>
            <button
              onClick={() => downloadResult("pdf")}
              className="stamp-btn border border-ink text-ink"
            >
              Скачать PDF
            </button>
            <button
              onClick={() => downloadResult("docx")}
              className="stamp-btn border border-ink text-ink"
            >
              Скачать DOCX
            </button>
            <button
              onClick={() => setStep("form")}
              className="stamp-btn text-ink-soft underline decoration-paper-line underline-offset-4"
            >
              Новая вакансия
            </button>
          </div>
        </section>
      )}

      {step === "error" && (
        <section className="flex flex-col gap-4">
          <p className="rounded-sm border border-airmail-red/40 bg-airmail-red/5 px-4 py-3 text-sm text-airmail-red">
            {error}
          </p>

          {limitReached && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => startCheckout("crypto")}
                  className="stamp-btn bg-ink text-paper-raised"
                >
                  Оплатить криптой
                </button>
              </div>
              {payError && <p className="text-sm text-airmail-red">{payError}</p>}
            </div>
          )}

          <button
            onClick={() => setStep("form")}
            className="stamp-btn self-start text-ink-soft underline decoration-paper-line underline-offset-4"
          >
            Назад к форме
          </button>
        </section>
      )}
    </main>
  );
}

function FieldRow({
  n,
  label,
  children,
  last = false,
}: {
  n: string;
  label: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-4 py-4 ${last ? "" : "border-b border-paper-line"}`}
    >
      <span className="font-doc w-6 shrink-0 pt-6 text-xs text-ink-soft">{n}</span>
      <label className="flex flex-1 flex-col gap-1.5">
        <span className="font-doc text-[11px] uppercase tracking-[0.15em] text-ink-soft">
          {label}
        </span>
        {children}
      </label>
    </div>
  );
}
