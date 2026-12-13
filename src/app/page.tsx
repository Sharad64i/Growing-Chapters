import type { Metadata } from "next";

import { FinalCta } from "@/features/marketing/components/cta";
import { FaqSection } from "@/features/marketing/components/faq";
import { Hero } from "@/features/marketing/components/hero";
import { PlatformSection, PortalsSection } from "@/features/marketing/components/platform";
import {
  HowItWorks,
  SecuritySection,
  StatusSection,
} from "@/features/marketing/components/process";
import { SiteFooter } from "@/features/marketing/components/site-footer";
import { SiteHeader } from "@/features/marketing/components/site-header";
import { WhoWeAre } from "@/features/marketing/components/who-we-are";

export const metadata: Metadata = {
  title: {
    absolute: "Next Chapter — Student journey platform for Classes 1–12",
  },
  description:
    "Next Chapter brings academic operations, assessment and whole-child support into one role-based workspace for administrators, teachers, students and guardians.",
  openGraph: {
    title: "Next Chapter — Student journey platform for Classes 1–12",
    description:
      "One connected workspace for the academic, personal and future journey of every student.",
    type: "website",
    siteName: "Next Chapter",
    locale: "en",
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Next Chapter",
  applicationCategory: "EducationalApplication",
  operatingSystem: "Web",
  description:
    "A student journey platform for schools serving Classes 1 to 12, connecting academic operations, assessment and whole-child support for administrators, teachers, students and guardians.",
  audience: {
    "@type": "EducationalAudience",
    educationalRole: "student",
  },
};

export default function HomePage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <WhoWeAre />
        <PlatformSection />
        <PortalsSection />
        <HowItWorks />
        <SecuritySection />
        <StatusSection />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </div>
  );
}
