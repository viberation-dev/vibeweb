import type { Metadata } from "next";

import { AboutPage } from "@/components/features/marketing/AboutPage";

export const metadata: Metadata = {
  title: "About",
  description:
    "Viberation is a free, independent guide to building with AI. How tools get listed, how the site makes money, and what we promise you.",
};

/** Static: nothing here reads the database. */
export default function Page() {
  return <AboutPage />;
}
