import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./style.css";
export const metadata: Metadata = {
  title: "Concordat AI | Trade confirmation and matching",
  description:
    "Review trade confirmations, reconcile financial terms and resolve exceptions with independent approval.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
