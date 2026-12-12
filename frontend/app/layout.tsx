import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/geist-mono";
import "./style.css";
import "./landing.css";
import "./desk-theme.css";
import "./appearance.css";
import { appearanceScript } from "../lib/appearance";

export const metadata: Metadata = {
  referrer: "no-referrer",
  title: "Concordat AI | Trade confirmation and matching",
  description:
    "Bring every trade, confirmation and exception into one intelligent workspace. Extract intelligently. Match precisely. Resolve confidently.",
  applicationName: "Concordat AI",
  openGraph: {
    title: "Concordat AI | Trade confirmation and matching",
    description:
      "Intelligent trade confirmation, matching and exception resolution in one workspace.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html: appearanceScript}} /></head>
      <body>{children}</body>
    </html>
  );
}
