"use client";

import { useRef, useState } from "react";

type Mode = "text" | "voice" | "resume";

export default function BackgroundInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [mode, setMode] = useState<Mode>("text");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        await transcribe(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Нет доступа к микрофону. Разреши доступ или используй текст.");
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    setRecording(false);
  }

  async function transcribe(blob: Blob) {
    setBusy(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("audio", blob, "recording.webm");

      const res = await fetch("/api/transcribe", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Не удалось распознать речь");
        return;
      }

      onChange(value ? `${value}\n${data.text}` : data.text);
    } catch {
      setError("Ошибка сети при распознавании речи");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-resume", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Не удалось прочитать файл");
        return;
      }

      onChange(data.text);
    } catch {
      setError("Ошибка сети при чтении файла");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="font-doc flex gap-4 text-[11px] uppercase tracking-[0.1em] text-ink-soft">
        {(["text", "voice", "resume"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError("");
            }}
            className={mode === m ? "text-airmail-blue underline underline-offset-4" : ""}
          >
            {m === "text" ? "Текст" : m === "voice" ? "Голос" : "Резюме"}
          </button>
        ))}
      </div>

      {mode === "voice" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={busy}
            className="stamp-btn border border-ink text-ink disabled:opacity-50"
          >
            {busy ? "Расшифровываем…" : recording ? "Остановить ●" : "Записать"}
          </button>
          {recording && (
            <span className="font-doc text-[11px] text-airmail-red">идёт запись</span>
          )}
        </div>
      )}

      {mode === "resume" && (
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt"
            onChange={handleFileSelect}
            disabled={busy}
            className="font-doc text-xs text-ink-soft file:mr-3 file:rounded-sm file:border file:border-ink file:bg-transparent file:px-3 file:py-1.5 file:font-doc file:text-[11px] file:uppercase file:tracking-[0.1em] file:text-ink"
          />
          {busy && <span className="font-doc text-[11px] text-ink-soft">читаем…</span>}
        </div>
      )}

      {error && <p className="text-xs text-airmail-red">{error}</p>}

      <textarea
        className="field-input min-h-28 resize-y"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Расскажи о своём опыте, навыках, достижениях"
        required
      />
    </div>
  );
}
