export type Tone = "formal" | "neutral" | "informal";

export interface CountryConfig {
  code: string;
  label: string;
  language: string;
  languageLabel: string;
  defaultTone: Tone;
  styleNote: string;
}

export const COUNTRIES: CountryConfig[] = [
  {
    code: "DE",
    label: "Германия",
    language: "de",
    languageLabel: "немецкий",
    defaultTone: "formal",
    styleNote:
      "DIN 5008, обращение 'Sehr geehrte(r) Frau/Herr X', структурировано, акцент на квалификации и сертификатах, 300-400 слов",
  },
  {
    code: "US",
    label: "США",
    language: "en-US",
    languageLabel: "английский (американский)",
    defaultTone: "neutral",
    styleNote:
      "коротко, achievements и цифры, прямой hook в первой строке, без возраста/фото/семейного статуса, 250-350 слов",
  },
  {
    code: "PL",
    label: "Польша",
    language: "pl",
    languageLabel: "польский",
    defaultTone: "formal",
    styleNote:
      "формально-нейтрально, короче немецкого аналога, опционально клауза согласия на обработку персональных данных (RODO), 250-350 слов",
  },
  {
    code: "AE",
    label: "ОАЭ",
    language: "en",
    languageLabel: "английский",
    defaultTone: "formal",
    styleNote:
      "иерархичность, уважительное приветствие, упоминание доступности/визового статуса, менее прямое самопродвижение чем в США, 300-400 слов",
  },
  {
    code: "GB",
    label: "Великобритания",
    language: "en-GB",
    languageLabel: "английский (британский)",
    defaultTone: "formal",
    styleNote:
      "'Dear Hiring Manager', сдержанный тон (understatement), похоже на США но мягче, 250-300 слов",
  },
];

export function getCountry(code: string): CountryConfig {
  const found = COUNTRIES.find((c) => c.code === code);
  if (!found) throw new Error(`Unknown country code: ${code}`);
  return found;
}
