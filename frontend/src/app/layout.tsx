import type { Metadata, Viewport } from "next";
import "../index.css";

const DESCRIPTION =
  "MinAksjeportal drives av Torstein Vadla. Aksjeanalyser, investeringsverktøy og innsikt for investorer i nordiske aksjer.";

export const metadata: Metadata = {
  metadataBase: new URL("https://minaksjeportal.no"),
  title: "Min Aksjeportal – nordisk aksjedashboard",
  description: DESCRIPTION,
  keywords: ["Torstein Vadla", "MinAksjeportal", "aksjer", "investering", "aksjeportal"],
  alternates: { canonical: "/" },
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website", title: "Min Aksjeportal – Torstein Vadla", description: DESCRIPTION,
    url: "https://minaksjeportal.no/", locale: "nb_NO",
  },
  twitter: { card: "summary", title: "Min Aksjeportal – Torstein Vadla", description: DESCRIPTION },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Min Aksjeportal",
  url: "https://minaksjeportal.no/",
  author: { "@type": "Person", name: "Torstein Vadla", jobTitle: "Seniorkonsulent", url: "https://minaksjeportal.no/om/" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="no">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
