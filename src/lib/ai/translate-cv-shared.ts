import { CV_LANGUAGES, isRtlLanguage } from "@/lib/cv/cv-languages";

// RR-478: the language list lives in src/lib/cv/cv-languages.ts (one list for the translator, the editor and the pages).
export const SUPPORTED_LANGUAGES = CV_LANGUAGES;

export type SupportedLanguage = (typeof CV_LANGUAGES)[number]["code"];

export const LANGUAGE_NAME = Object.fromEntries(
  CV_LANGUAGES.map((l) => [l.code, l.name === l.nativeName ? l.name : `${l.name} (${l.nativeName})`]),
) as Record<SupportedLanguage, string>;

export const isRTL = (lang: SupportedLanguage): boolean => isRtlLanguage(lang);

export function isSupportedLanguage(code: string): code is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some((l) => l.code === code);
}

export function getLanguageName(code: SupportedLanguage): string {
  return LANGUAGE_NAME[code] || code;
}

export interface SectionLabels {
  summary?: string;
  experience?: string;
  workExperience?: string;
  education?: string;
  skills?: string;
  competencies?: string;
  contact?: string;
  certifications?: string;
  languages?: string;
  projects?: string;
  awards?: string;
  [key: string]: any;
}

export interface TranslatedCV {
  basics: any;
  experience: any[];
  education?: any[];
  skills?: any[];
  certifications?: any[];
  languages?: any[];
  labels?: SectionLabels;
  [key: string]: any;
}

export type TranslateCvResult =
  | {
      ok: true;
      translated: TranslatedCV;
      languageCode: SupportedLanguage;
      languageName: string;
    }
  | {
      ok: false;
      error: string;
    };
