"use client";

import { useState } from "react";
import LeadsPage from "./leads/page";
import AccountsPage from "./accounts/page";
import ContactsPage from "./contacts/page";
import OpportunitiesPage from "./opportunities/page";

type Tab = "leads" | "accounts" | "contacts" | "opportunities";

export default function MainScreen() {
  const [tab, setTab] = useState<Tab>("leads");

  return (
    <>
      <nav>
        <span className="logo">CRM-lite</span>
        <a
          href="#"
          className={tab === "leads" ? "active" : ""}
          onClick={(e) => { e.preventDefault(); setTab("leads"); }}
        >
          Лиды
        </a>
        <a
          href="#"
          className={tab === "accounts" ? "active" : ""}
          onClick={(e) => { e.preventDefault(); setTab("accounts"); }}
        >
          Компании
        </a>
        <a
          href="#"
          className={tab === "contacts" ? "active" : ""}
          onClick={(e) => { e.preventDefault(); setTab("contacts"); }}
        >
          Контакты
        </a>
        <a
          href="#"
          className={tab === "opportunities" ? "active" : ""}
          onClick={(e) => { e.preventDefault(); setTab("opportunities"); }}
        >
          Сделки
        </a>
      </nav>
      <main>
        {tab === "leads" && <LeadsPage />}
        {tab === "accounts" && <AccountsPage />}
        {tab === "contacts" && <ContactsPage />}
        {tab === "opportunities" && <OpportunitiesPage />}
      </main>
    </>
  );
}
