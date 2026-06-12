"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import LeadsPage from "./leads/page";
import AccountsPage from "./accounts/page";
import ContactsPage from "./contacts/page";
import OpportunitiesPage from "./opportunities/page";

type Tab = "leads" | "accounts" | "contacts" | "opportunities";

interface SearchResult {
  leads: { id: string; name: string; companyName: string | null; status: string }[];
  accounts: { id: string; name: string; industry: string | null }[];
  contacts: { id: string; firstName: string; lastName: string; email: string | null; account: { name: string } | null }[];
  opportunities: { id: string; name: string; amount: number | null; account: { name: string } | null }[];
}

export default function MainScreen() {
  const [tab, setTab] = useState<Tab>("leads");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearch(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const doSearch = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchResults(null); return; }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data);
        setShowSearch(true);
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => doSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery, doSearch]);

  const statusLabels: Record<string, string> = {
    new: "Новый", contacted: "Связались", qualified: "Квалифицирован",
    disqualified: "Дисквалифицирован", converted: "Сконвертирован",
  };

  const totalResults = searchResults
    ? searchResults.leads.length + searchResults.accounts.length + searchResults.contacts.length + searchResults.opportunities.length
    : 0;

  return (
    <>
      <nav>
        <span className="logo">CRM-lite</span>
        <a href="#" className={tab === "leads" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("leads"); }}>Лиды</a>
        <a href="#" className={tab === "accounts" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("accounts"); }}>Компании</a>
        <a href="#" className={tab === "contacts" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("contacts"); }}>Контакты</a>
        <a href="#" className={tab === "opportunities" ? "active" : ""} onClick={(e) => { e.preventDefault(); setTab("opportunities"); }}>Сделки</a>
        <div className="global-search" ref={searchRef}>
          <input
            placeholder="Поиск по имени, компании, сделке..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => { if (searchResults && searchQuery.length >= 2) setShowSearch(true); }}
          />
          {showSearch && searchResults && searchQuery.length >= 2 && (
            <div className="search-dropdown">
              <div className="search-total">Найдено: {totalResults} результатов</div>
              {searchResults.leads.length > 0 && (
                <>
                  <div className="search-group-title">Лиды</div>
                  {searchResults.leads.map((l) => (
                    <div key={l.id} className="search-item" onClick={() => { setTab("leads"); setShowSearch(false); }}>
                      <span className="search-item-name">{l.name}</span>
                      <span className="search-item-detail">{l.companyName || "—"}</span>
                      <span className={`badge badge-${l.status}`} style={{ marginLeft: "auto" }}>{statusLabels[l.status] || l.status}</span>
                    </div>
                  ))}
                </>
              )}
              {searchResults.accounts.length > 0 && (
                <>
                  <div className="search-group-title">Компании</div>
                  {searchResults.accounts.map((a) => (
                    <div key={a.id} className="search-item" onClick={() => { setTab("accounts"); setShowSearch(false); }}>
                      <span className="search-item-name">{a.name}</span>
                      <span className="search-item-detail">{a.industry || "—"}</span>
                    </div>
                  ))}
                </>
              )}
              {searchResults.contacts.length > 0 && (
                <>
                  <div className="search-group-title">Контакты</div>
                  {searchResults.contacts.map((c) => (
                    <div key={c.id} className="search-item" onClick={() => { setTab("contacts"); setShowSearch(false); }}>
                      <span className="search-item-name">{c.firstName} {c.lastName}</span>
                      <span className="search-item-detail">{c.account?.name || c.email || "—"}</span>
                    </div>
                  ))}
                </>
              )}
              {searchResults.opportunities.length > 0 && (
                <>
                  <div className="search-group-title">Сделки</div>
                  {searchResults.opportunities.map((o) => (
                    <div key={o.id} className="search-item" onClick={() => { setTab("opportunities"); setShowSearch(false); }}>
                      <span className="search-item-name">{o.name}</span>
                      <span className="search-item-detail">{o.account?.name || "—"}</span>
                    </div>
                  ))}
                </>
              )}
              {totalResults === 0 && (
                <div className="search-empty">Ничего не найдено</div>
              )}
            </div>
          )}
        </div>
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
