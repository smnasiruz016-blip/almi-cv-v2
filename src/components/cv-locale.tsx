// RR-478 · the wrapper every rendered CV sits in (editor preview, print/PDF, dashboard card): language, direction, script font.
import type { ReactNode } from "react";
import { cvDir } from "@/lib/cv/cv-languages";
import type { CVData } from "@/lib/cv-types";

export function CvLocale({ data, children }: { data: Pick<CVData, "language">; children: ReactNode }) {
  const lang = data.language;
  if (!lang || lang === "en") return <>{children}</>;
  const dir = cvDir(lang);
  return (
    <div lang={lang} dir={dir} className={dir === "rtl" ? "cv-rtl" : lang === "zh" ? "cv-zh" : undefined}>
      {children}
    </div>
  );
}
