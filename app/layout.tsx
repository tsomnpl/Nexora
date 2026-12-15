import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR, enUS } from "@clerk/localizations";
import { getClerkPublishableKey, isClerkConfigured } from "@/lib/auth/config";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { getRequestLocale } from "@/lib/i18n/locale";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#082B59" },
    { media: "(prefers-color-scheme: dark)", color: "#071526" },
  ],
  colorScheme: "light dark",
};

export const metadata: Metadata = {
  title: "NEXORA — Connecter les communautés. Mesurer l'impact.",
  description:
    "Plateforme institutionnelle de gestion, de coordination et de mesure d'impact des communautés technologiques de Lomé — Hackathon Les Pros de la Tech.",
  applicationName: "NEXORA",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      "https://nexora-6251.apps.grok.bot",
  ),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/brand/nexora-icon.png", type: "image/png", sizes: "192x192" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NEXORA",
    statusBarStyle: "default",
  },
  openGraph: {
    title: "NEXORA",
    description: "Connecter les communautés. Mesurer l'impact.",
    siteName: "NEXORA",
    locale: "fr_TG",
    type: "website",
  },
};

/** Inline before paint — system default on first visit, cookie/localStorage thereafter. */
const themeBootScript = `(function(){try{var k='theme';var s=localStorage.getItem(k);var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=s==='dark'||s==='light'?s:(d?'dark':'light');var r=document.documentElement;if(t==='dark')r.classList.add('dark');else r.classList.remove('dark');r.style.colorScheme=t;}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();
  const locale = await getRequestLocale();

  const content = (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body className="min-h-full bg-background text-foreground font-sans">
        <ThemeProvider>
          <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );

  if (clerkEnabled) {
    return (
      <ClerkProvider
        publishableKey={getClerkPublishableKey()}
        localization={locale === "en" ? enUS : frFR}
        appearance={{
          variables: {
            colorPrimary: "#082B59",
            colorForeground: "#0F172A",
            colorMutedForeground: "#64748B",
            colorBackground: "#FFFFFF",
            colorInput: "#FFFFFF",
            borderRadius: "0.375rem",
          },
          elements: {
            formButtonPrimary:
              "bg-[#082B59] hover:bg-[#164E8A] text-white font-semibold rounded-[6px]",
            card: "shadow-none border border-[#D8E0EA] rounded-[8px]",
            footerActionLink: "text-[#082B59] hover:text-[#164E8A]",
          },
        }}
      >
        {content}
      </ClerkProvider>
    );
  }

  return content;
}
