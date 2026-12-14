import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { frFR } from "@clerk/localizations";
import { getClerkPublishableKey, isClerkConfigured } from "@/lib/auth/config";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "NEXORA — Connecter les communautés. Mesurer l'impact.",
  description:
    "Plateforme institutionnelle de gestion, de coordination et de mesure d'impact des communautés technologiques de Lomé — Hackathon Les Pros de la Tech.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const clerkEnabled = isClerkConfigured();

  const content = (
    <html
      lang="fr"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );

  if (clerkEnabled) {
    return (
      <ClerkProvider
        publishableKey={getClerkPublishableKey()}
        localization={frFR}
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
