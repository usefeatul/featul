import type { Metadata, Viewport } from "next";
import { DitherEngineScript } from "@featul/ui/components/dither-engine";
import { headers } from "next/headers";
import Script from "next/script";
import { Geist, Geist_Mono, Inter, Inter_Tight } from "next/font/google";
import { DashboardDesignProvider } from "@/components/providers/DashboardDesign";
import { getDashboardDesign } from "@/lib/dashboard/server";
import { Providers } from "../components/providers/providers";
import ConditionalThemeProvider from "@/components/global/ConditionalThemeProvider";
import WidgetTestEmbed from "@/components/widget/embed";
import "./globals.css";
import OrganizationJsonLd from "@/components/seo/OrganizationJsonLd";
import {
  SITE_URL,
  DEFAULT_TITLE,
  TITLE_TEMPLATE,
  DEFAULT_DESCRIPTION,
  DEFAULT_KEYWORDS,
} from "@/config/seo";
import { buildSoftwareApplicationSchema } from "@/lib/structured/data";

// The floating feedback widget inside the app is off for now.
const IN_APP_WIDGET_ENABLED: boolean = false;

const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans",
});

// The classic dashboard, picked in account settings, keeps its Inter Tight.
const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  preload: false,
  variable: "--font-inter-tight",
});

// Request pages are set in Inter, like a Notion page.
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inter",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: TITLE_TEMPLATE,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "featul",
    title: "featul",
    description: DEFAULT_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "featul" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "featul",
    description: DEFAULT_DESCRIPTION,
    images: ["/og.png"],
  },
  // Default noindex for the app/dashboard host. Public workspace pages
  // opt back into indexing via createWorkspaceMetadata / createPostMetadata.
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg?v=4", type: "image/svg+xml" },
    ],
    shortcut: "/favicon-96x96.png?v=4",
    apple: "/apple-touch-icon.png?v=4",
  },
  manifest: "/site.webmanifest",
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#161616" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const isPublicWorkspace =
    headerStore.get("x-featul-public-workspace") === "1";
  const dashboardDesign = await getDashboardDesign();

  return (
    <html
      lang="en"
      className={`${geist.variable} ${interTight.variable} ${inter.variable} ${geistMono.variable}`}
      data-dashboard={dashboardDesign}
      suppressHydrationWarning
    >
      <head>
        <DitherEngineScript />
        <OrganizationJsonLd />
        <Script
          id="software-app-jsonld"
          type="application/ld+json"
          strategy="beforeInteractive"
        >
          {JSON.stringify(buildSoftwareApplicationSchema(SITE_URL))}
        </Script>
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <DashboardDesignProvider initialDesign={dashboardDesign}>
            <ConditionalThemeProvider publicWorkspace={isPublicWorkspace}>
              {children}
            </ConditionalThemeProvider>
          </DashboardDesignProvider>
        </Providers>
        {IN_APP_WIDGET_ENABLED &&
        (process.env.NEXT_PUBLIC_WIDGET_TEST_PROJECT_ID ||
          process.env.NEXT_PUBLIC_FEATUL_WORKSPACE_ID) ? (
          <WidgetTestEmbed />
        ) : null}
      </body>
    </html>
  );
}
