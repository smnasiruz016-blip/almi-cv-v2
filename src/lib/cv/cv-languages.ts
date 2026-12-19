// RR-478 · the languages a CV can be written in: direction and every fixed heading, with no AI.
//
// The AI translator (Pro) turns the user's own words into another language. These headings are for everyone: pick a
// CV language in the editor and the headings, the words for "present" and the writing direction follow, so a person
// who writes their CV in Arabic or Urdu themselves gets a right-to-left CV for free.
import type { CVData, LanguageCode } from "@/lib/cv-types";

export const CV_LANGUAGES = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "ur", name: "Urdu", nativeName: "اردو" },
  { code: "ar", name: "Arabic", nativeName: "العربية" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "it", name: "Italian", nativeName: "Italiano" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
  { code: "zh", name: "Mandarin Chinese", nativeName: "中文" },
  { code: "nl", name: "Dutch", nativeName: "Nederlands" },
  { code: "sv", name: "Swedish", nativeName: "Svenska" },
  { code: "da", name: "Danish", nativeName: "Dansk" },
  { code: "no", name: "Norwegian", nativeName: "Norsk" },
  { code: "pl", name: "Polish", nativeName: "Polski" },
  { code: "tr", name: "Turkish", nativeName: "Türkçe" },
] as const satisfies ReadonlyArray<{ code: LanguageCode; name: string; nativeName: string }>;

/** How many languages the AI translator can turn an English CV into. Every page that says a number reads this one. */
export const TRANSLATOR_LANGUAGE_COUNT = CV_LANGUAGES.length - 1;

const RTL: ReadonlySet<string> = new Set(["ar", "ur"]);
export const isRtlLanguage = (code: string | null | undefined): boolean => RTL.has(code ?? "");
export const cvDir = (code: string | null | undefined): "rtl" | "ltr" => (isRtlLanguage(code) ? "rtl" : "ltr");

const KEYS = [
  "profile", "experience", "education", "skills", "projects", "languages", "awards", "certifications", "interests",
  "achievements", "personal", "contact", "references", "onRequest", "present", "dateOfBirth", "nationality", "maritalStatus",
  "visaStatus", "noticePeriod", "drivingLicence", "fatherName", "idNumber", "address", "phone", "email", "signature", "title",
] as const;
export type CvLabelKey = (typeof KEYS)[number];
export type CvLabels = Record<CvLabelKey, string>;

// One row per language, in the order of KEYS.
const ROWS: Record<LanguageCode, readonly string[]> = {
  en: ["Profile", "Work experience", "Education", "Skills", "Projects", "Languages", "Awards", "Certifications", "Interests", "Achievements", "Personal details", "Contact", "References", "References available on request", "Present", "Date of birth", "Nationality", "Marital status", "Visa status", "Notice period", "Driving licence", "Father's name", "CNIC", "Address", "Phone", "Email", "Place, date, signature", "Curriculum Vitae"],
  ur: ["تعارف", "ملازمت کا تجربہ", "تعلیم", "مہارتیں", "منصوبے", "زبانیں", "اعزازات", "اسناد", "دلچسپیاں", "کامیابیاں", "ذاتی معلومات", "رابطہ", "حوالہ جات", "حوالہ جات طلب کرنے پر فراہم کیے جائیں گے", "تا حال", "تاریخِ پیدائش", "قومیت", "ازدواجی حیثیت", "ویزا کی حیثیت", "نوٹس کی مدت", "ڈرائیونگ لائسنس", "والد کا نام", "شناختی کارڈ نمبر", "پتہ", "فون", "ای میل", "مقام، تاریخ، دستخط", "کوائف نامہ"],
  ar: ["نبذة شخصية", "الخبرة العملية", "التعليم", "المهارات", "المشاريع", "اللغات", "الجوائز", "الشهادات المهنية", "الاهتمامات", "الإنجازات", "البيانات الشخصية", "معلومات الاتصال", "المراجع", "المراجع متاحة عند الطلب", "حتى الآن", "تاريخ الميلاد", "الجنسية", "الحالة الاجتماعية", "حالة التأشيرة", "فترة الإشعار", "رخصة القيادة", "اسم الأب", "رقم الهوية", "العنوان", "الهاتف", "البريد الإلكتروني", "المكان والتاريخ والتوقيع", "السيرة الذاتية"],
  es: ["Perfil", "Experiencia laboral", "Formación", "Competencias", "Proyectos", "Idiomas", "Premios", "Certificaciones", "Intereses", "Logros", "Datos personales", "Contacto", "Referencias", "Referencias disponibles a petición", "Actualidad", "Fecha de nacimiento", "Nacionalidad", "Estado civil", "Situación del visado", "Plazo de preaviso", "Permiso de conducir", "Nombre del padre", "Número de identidad", "Dirección", "Teléfono", "Correo electrónico", "Lugar, fecha y firma", "Curriculum vitae"],
  fr: ["Profil", "Expérience professionnelle", "Formation", "Compétences", "Projets", "Langues", "Distinctions", "Certifications", "Centres d'intérêt", "Réalisations", "Informations personnelles", "Contact", "Références", "Références disponibles sur demande", "Aujourd'hui", "Date de naissance", "Nationalité", "Situation familiale", "Statut du visa", "Préavis", "Permis de conduire", "Nom du père", "Numéro d'identité", "Adresse", "Téléphone", "E-mail", "Lieu, date et signature", "Curriculum vitae"],
  de: ["Profil", "Berufserfahrung", "Ausbildung", "Kenntnisse", "Projekte", "Sprachkenntnisse", "Auszeichnungen", "Weiterbildung und Zertifikate", "Interessen", "Erfolge", "Persönliche Daten", "Kontakt", "Referenzen", "Referenzen auf Anfrage", "heute", "Geburtsdatum", "Staatsangehörigkeit", "Familienstand", "Aufenthaltsstatus", "Kündigungsfrist", "Führerschein", "Name des Vaters", "Ausweisnummer", "Anschrift", "Telefon", "E-Mail", "Ort, Datum, Unterschrift", "Lebenslauf"],
  it: ["Profilo", "Esperienza lavorativa", "Istruzione e formazione", "Competenze", "Progetti", "Lingue", "Premi", "Certificazioni", "Interessi", "Risultati", "Dati personali", "Contatti", "Referenze", "Referenze disponibili su richiesta", "Oggi", "Data di nascita", "Nazionalità", "Stato civile", "Stato del visto", "Periodo di preavviso", "Patente di guida", "Nome del padre", "Numero di identità", "Indirizzo", "Telefono", "E-mail", "Luogo, data e firma", "Curriculum vitae"],
  pt: ["Perfil", "Experiência profissional", "Formação académica", "Competências", "Projetos", "Idiomas", "Prémios", "Certificações", "Interesses", "Conquistas", "Dados pessoais", "Contacto", "Referências", "Referências disponíveis mediante pedido", "Atual", "Data de nascimento", "Nacionalidade", "Estado civil", "Situação do visto", "Período de aviso prévio", "Carta de condução", "Nome do pai", "Número de identificação", "Morada", "Telefone", "E-mail", "Local, data e assinatura", "Curriculum vitae"],
  zh: ["个人简介", "工作经历", "教育背景", "技能", "项目经验", "语言能力", "获奖情况", "资格证书", "兴趣爱好", "主要成就", "个人信息", "联系方式", "推荐人", "可按要求提供推荐人", "至今", "出生日期", "国籍", "婚姻状况", "签证状态", "离职通知期", "驾驶执照", "父亲姓名", "身份证号码", "地址", "电话", "电子邮箱", "地点、日期、签名", "个人简历"],
  nl: ["Profiel", "Werkervaring", "Opleiding", "Vaardigheden", "Projecten", "Talen", "Prijzen", "Certificaten", "Interesses", "Prestaties", "Persoonlijke gegevens", "Contact", "Referenties", "Referenties op aanvraag beschikbaar", "heden", "Geboortedatum", "Nationaliteit", "Burgerlijke staat", "Visumstatus", "Opzegtermijn", "Rijbewijs", "Naam van vader", "Identiteitsnummer", "Adres", "Telefoon", "E-mail", "Plaats, datum, handtekening", "Curriculum vitae"],
  sv: ["Profil", "Arbetslivserfarenhet", "Utbildning", "Kompetenser", "Projekt", "Språk", "Utmärkelser", "Certifikat", "Intressen", "Resultat", "Personuppgifter", "Kontakt", "Referenser", "Referenser lämnas på begäran", "nu", "Födelsedatum", "Nationalitet", "Civilstånd", "Visumstatus", "Uppsägningstid", "Körkort", "Faderns namn", "ID-nummer", "Adress", "Telefon", "E-post", "Ort, datum, underskrift", "Curriculum vitae"],
  da: ["Profil", "Erhvervserfaring", "Uddannelse", "Kompetencer", "Projekter", "Sprog", "Priser", "Certifikater", "Interesser", "Resultater", "Personlige oplysninger", "Kontakt", "Referencer", "Referencer gives på forespørgsel", "nu", "Fødselsdato", "Nationalitet", "Civilstand", "Visumstatus", "Opsigelsesvarsel", "Kørekort", "Faderens navn", "ID-nummer", "Adresse", "Telefon", "E-mail", "Sted, dato, underskrift", "Curriculum vitae"],
  no: ["Profil", "Arbeidserfaring", "Utdanning", "Ferdigheter", "Prosjekter", "Språk", "Priser", "Sertifikater", "Interesser", "Resultater", "Personopplysninger", "Kontakt", "Referanser", "Referanser oppgis på forespørsel", "nå", "Fødselsdato", "Nasjonalitet", "Sivilstand", "Visumstatus", "Oppsigelsestid", "Førerkort", "Fars navn", "ID-nummer", "Adresse", "Telefon", "E-post", "Sted, dato, underskrift", "Curriculum vitae"],
  pl: ["Profil zawodowy", "Doświadczenie zawodowe", "Wykształcenie", "Umiejętności", "Projekty", "Języki", "Nagrody", "Certyfikaty", "Zainteresowania", "Osiągnięcia", "Dane osobowe", "Kontakt", "Referencje", "Referencje dostępne na życzenie", "obecnie", "Data urodzenia", "Obywatelstwo", "Stan cywilny", "Status wizowy", "Okres wypowiedzenia", "Prawo jazdy", "Imię ojca", "Numer dowodu", "Adres", "Telefon", "E-mail", "Miejsce, data, podpis", "Curriculum vitae"],
  tr: ["Profil", "İş deneyimi", "Eğitim", "Beceriler", "Projeler", "Diller", "Ödüller", "Sertifikalar", "İlgi alanları", "Başarılar", "Kişisel bilgiler", "İletişim", "Referanslar", "Referanslar istek üzerine sunulur", "devam ediyor", "Doğum tarihi", "Uyruk", "Medeni durum", "Vize durumu", "İhbar süresi", "Sürücü belgesi", "Baba adı", "Kimlik numarası", "Adres", "Telefon", "E-posta", "Yer, tarih, imza", "Özgeçmiş"],
};

export const CV_LABELS: Record<LanguageCode, CvLabels> = Object.fromEntries(
  Object.entries(ROWS).map(([code, row]) => [code, Object.fromEntries(KEYS.map((k, i) => [k, row[i]]))]),
) as Record<LanguageCode, CvLabels>;
export const CV_LABEL_KEYS: readonly CvLabelKey[] = KEYS;

/** The headings of one CV: what the translator (or the user) stored wins, then the CV's language, then `fallback`. */
export function labelsFor(data: Pick<CVData, "language" | "sectionLabels">, fallback: LanguageCode = "en"): CvLabels {
  const out: CvLabels = { ...(CV_LABELS[data.language ?? fallback] ?? CV_LABELS.en) };
  for (const [k, v] of Object.entries(data.sectionLabels ?? {})) if (typeof v === "string" && v.trim() && k in out) out[k as CvLabelKey] = v.trim();
  return out;
}

const PRESENT = /^(present|current|now|today|ongoing|to date)\.?$/i;
const LRM = "\u200E";
/** A value with no right-to-left letter in it (a phone, an ID number, "14 May 1996") keeps its own order inside Arabic or Urdu text. */
export const isLtrValue = (v: string): boolean => /[0-9A-Za-z]/.test(v) && !/[\u0590-\u08FF\uFB1D-\uFEFC]/.test(v);
export const keepLtr = (v: string): string => (isLtrValue(v) && !v.startsWith(LRM) ? `${LRM}${v}${LRM}` : v);

/**
 * The ONE step between a stored CV and any template (editor preview, print/PDF, dashboard card): headings and the word
 * for "present" in the CV's language, and a phone number that keeps its order inside right-to-left text.
 * An English CV, or one with no language, is returned untouched.
 */
export function localizeForRender(data: CVData): CVData {
  const lang = data.language;
  if (!lang || lang === "en" || !CV_LABELS[lang]) return data;
  const L = labelsFor(data), phone = data.basics?.phone;
  return {
    ...data,
    basics: isRtlLanguage(lang) && phone ? { ...data.basics, phone: keepLtr(phone) } : data.basics,
    ...(isRtlLanguage(lang) && data.personal ? { personal: Object.fromEntries(Object.entries(data.personal).map(([k, v]) => [k, typeof v === "string" ? keepLtr(v) : v])) as CVData["personal"] } : {}),
    experience: (data.experience ?? []).map((e) =>
      e.current || !(e.endDate ?? "").trim() || PRESENT.test((e.endDate ?? "").trim()) ? { ...e, current: undefined, endDate: e.startDate || e.endDate || e.current ? L.present : e.endDate } : e,
    ),
    sectionLabels: {
      ...data.sectionLabels, profile: L.profile, experience: L.experience, education: L.education, skills: L.skills, projects: L.projects, languages: L.languages,
      awards: L.awards, certifications: L.certifications, interests: L.interests,
      // read by some templates under these names
      ...({ summary: L.profile, contact: L.contact, achievements: L.achievements, references: L.references } as Record<string, string>),
    },
  };
}
