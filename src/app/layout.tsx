import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  Instrument_Sans,
  Newsreader,
  Silkscreen,
  Special_Elite,
  UnifrakturMaguntia,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Tips } from "@/components/Tips";
import "./globals.css";

// Pages shown dark whatever the saved setting; each also renders <ForceDark />.
const DARK_PATHS = ["/experiments/answer"];

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const silkscreen = Silkscreen({
  variable: "--font-silkscreen",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
});

const fraktur = UnifrakturMaguntia({
  variable: "--font-fraktur",
  subsets: ["latin"],
  weight: "400",
});

// Typewriter face for answers from Talkie 1930 on the home page walkthrough.
const typewriter = Special_Elite({
  variable: "--font-special-elite",
  subsets: ["latin"],
  weight: "400",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
});

const description =
  "What people wrote about humans and machines between 1600 and 1950, used to measure how wide a range of answers today's language models give.";

export const metadata: Metadata = {
  metadataBase: new URL("https://humanitys-first-exam.vercel.app"),
  title: {
    default: "Humanity's First Exam",
    template: "%s · Humanity's First Exam",
  },
  description,
  openGraph: {
    type: "website",
    siteName: "Humanity's First Exam",
    description,
  },
  twitter: {
    card: "summary_large_image",
    description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${instrument.variable} ${newsreader.variable} ${silkscreen.variable} ${fraktur.variable} ${plexMono.variable} ${typewriter.variable} antialiased`}
    >
      <head>
        {/* Apply the saved heading face and colour theme before paint. Some pages are always dark (ForceDark).
            On a full load of the home page, turn on the intro (globals.css) and turn it off once it has played. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var d=document.documentElement;if(localStorage.getItem("face")==="fraktur")d.dataset.face="fraktur";var t=localStorage.getItem("theme");if(t==="light"||t==="dark")d.dataset.theme=t;var p=location.pathname;if(p.length>1&&p.slice(-1)==="/")p=p.slice(0,-1);if(${JSON.stringify(DARK_PATHS)}.indexOf(p)>=0)d.dataset.theme="dark";if(p==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.intro="";addEventListener("DOMContentLoaded",function(){setTimeout(function(){delete d.dataset.intro},2500)})}}catch(e){}`,
          }}
        />
      </head>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-16 sm:px-8 sm:pt-14 sm:pb-24">
          {children}
        </main>
        <SiteFooter />
        <Tips />
        <Analytics />
      </body>
    </html>
  );
}
