import {
  Crimson_Pro,
  DM_Sans,
  DM_Serif_Display,
  IBM_Plex_Sans,
  Lora,
  Manrope,
  Noto_Naskh_Arabic,
  Noto_Sans_SC,
  Nunito_Sans,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Source_Sans_3,
  Work_Sans,
} from "next/font/google";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const plex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex",
  display: "swap",
});

const source = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
  display: "swap",
});

const crimson = Crimson_Pro({
  subsets: ["latin"],
  variable: "--font-crimson",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const dmSerif = DM_Serif_Display({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-dmserif",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dmsans",
  display: "swap",
});

const workSans = Work_Sans({
  subsets: ["latin"],
  variable: "--font-worksans",
  display: "swap",
});

const nunito = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

// RR-478: CVs in Arabic, Urdu and Chinese. The PDF is made on a server whose Chromium has no font for these scripts,
// so without a web font the download shows empty boxes. Not preloaded: fetched only when such a CV is on the page.
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "700"], variable: "--font-cv-arabic", display: "swap", preload: false });
const sansSC = Noto_Sans_SC({ weight: ["400", "700"], variable: "--font-cv-chinese", display: "swap", preload: false });

export const cvFontVariables = [
  naskh.variable,
  sansSC.variable,
  playfair.variable,
  jakarta.variable,
  plex.variable,
  source.variable,
  crimson.variable,
  manrope.variable,
  dmSerif.variable,
  lora.variable,
  dmSans.variable,
  workSans.variable,
  nunito.variable,
].join(" ");
