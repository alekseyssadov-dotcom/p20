import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CRM-lite — Агентство выставочных стендов",
  description: "CRM для управления лидами, сделками и клиентами",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
