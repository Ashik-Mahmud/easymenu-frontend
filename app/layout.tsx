import { AppProviders } from "@/providers/app-providers";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

export const instant = false;

const bengali = Hind_Siliguri({
  variable: "--font-bn",
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600", "700"],
});

const english = Plus_Jakarta_Sans({
  variable: "--font-en",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "EasyMenu",
  description: "EasyMenu QR restaurant ordering and management",
};

export default async function RootLayout({
  children,
}: LayoutProps<"/">) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${bengali.variable} ${english.variable} h-full antialiased`}
    >
      <body
        className={`${locale === "bn" ? bengali.className : english.className} min-h-full flex flex-col`}
      >
        <NextIntlClientProvider messages={messages} locale={locale}>
          <AppProviders>{children}</AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
