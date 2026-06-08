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
      <body>
        <nav>
          <span className="logo">CRM-lite</span>
          <a href="/leads">Лиды</a>
          <a href="/accounts">Компании</a>
          <a href="/contacts">Контакты</a>
          <a href="/opportunities">Сделки</a>
          <a href="/dashboard">Dashboard</a>
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
