import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cabin, Outfit, Noto_Naskh_Arabic } from "next/font/google";
import "../globals.css";
import { dirOf, hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { ChromePublic, ZonePrincipale } from "@/components/ChromePublic";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { messageAvecSite } from "@/lib/whatsapp";
import { SITE_URL } from "@/lib/site";

// Polices web de substitution : Cabin (proche de Gill Sans), Outfit (proche de Gilroy).
// Remplaçables par les polices de la charte une fois les licences web acquises.
const body = Cabin({ subsets: ["latin"], variable: "--font-body" });
const title = Outfit({ subsets: ["latin"], variable: "--font-title" });
const arabic = Noto_Naskh_Arabic({ subsets: ["arabic"], variable: "--font-ar" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: dict.meta.title, template: `%s · ${dict.meta.title}` },
    description: dict.meta.description,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])) },
    openGraph: {
      type: "website",
      siteName: dict.meta.title,
      title: dict.meta.title,
      description: dict.meta.description,
      locale: { fr: "fr_SN", en: "en_US", ar: "ar_SN" }[lang],
      url: `/${lang}`,
      // Aperçu affiché par WhatsApp, Facebook… quand un lien du site est partagé.
      images: [{ url: "/brand/apercu-site.png", width: 1200, height: 630, alt: dict.meta.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${body.variable} ${title.variable} ${arabic.variable} antialiased`}
    >
      <body className="flex min-h-screen flex-col">
        <ChromePublic>
          <Header lang={lang} dict={dict} />
        </ChromePublic>
        <ZonePrincipale>{children}</ZonePrincipale>
        <ChromePublic>
          <Footer lang={lang} dict={dict} />
          <WhatsAppButton label={dict.whatsapp.label} message={messageAvecSite(dict.whatsapp.message, lang)} />
        </ChromePublic>
      </body>
    </html>
  );
}
