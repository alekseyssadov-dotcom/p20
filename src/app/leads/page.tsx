"use client";

import { useState, useEffect, useCallback } from "react";
import { useRefresh } from "../../components/RefreshContext";

interface Lead {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  companyName: string | null;
  source: string;
  status: string;
  notes: string | null;
  budget: number | null;
  account: { id: string; name: string } | null;
  contact: { id: string; firstName: string; lastName: string } | null;
  opportunity: { id: string; name: string } | null;
  canConvert: boolean;
}

const statusLabels: Record<string, string> = {
  new: "Новый",
  contacted: "Связались",
  qualified: "Квалифицирован",
  disqualified: "Дисквалифицирован",
  converted: "Сконвертирован",
};

export default function LeadsPage() {
  const { triggerRefresh } = useRefresh();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [showDetail, setShowDetail] = useState<Lead | null>(null);
  const [showConvert, setShowConvert] = useState<Lead | null>(null);
  const [form, setForm] = useState({
    name: "", firstName: "", lastName: "", email: "", phone: "", companyName: "",
    source: "site", notes: "", budget: "",
  });
  const [convertForm, setConvertForm] = useState({
    createOpportunity: false, opportunityName: "", opportunityAmount: "",
  });
  const [converting, setConverting] = useState(false);
  const [convertResult, setConvertResult] = useState<{
    account: { id: string; name: string };
    contact: { id: string; firstName: string; lastName: string };
    opportunity: { id: string; name: string } | null;
  } | null>(null);
  const [editDetail, setEditDetail] = useState({
    firstName: "", lastName: "", companyName: "", email: "", phone: "", budget: "", status: "",
  });

  const fetchLeads = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (sourceFilter) params.set("source", sourceFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/leads?${params}`);
      if (!res.ok) throw new Error("Failed to fetch leads");
      setLeads(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки лидов");
    }
  }, [search, sourceFilter, statusFilter]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const openDetail = (lead: Lead) => {
    setShowDetail(lead);
    setEditDetail({
      firstName: lead.firstName || "",
      lastName: lead.lastName || "",
      companyName: lead.companyName || "",
      email: lead.email || "",
      phone: lead.phone || "",
      budget: lead.budget?.toString() || "",
      status: lead.status,
    });
  };

  const handleCreate = async () => {
    if (!form.name.trim()) { alert("Название обязательно"); return; }
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          budget: form.budget ? Number(form.budget) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      setForm({ name: "", firstName: "", lastName: "", email: "", phone: "", companyName: "", source: "site", notes: "", budget: "" });
      fetchLeads();
      triggerRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания лида");
    }
  };

  const handleUpdate = async () => {
    if (!editingLead) return;
    if (!form.name.trim()) { alert("Название обязательно"); return; }
    try {
      const res = await fetch(`/api/leads/${editingLead.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          budget: form.budget ? Number(form.budget) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setEditingLead(null);
      fetchLeads();
      triggerRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления лида");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить лид?")) return;
    try {
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка удаления");
      }
      fetchLeads();
      triggerRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления лида");
    }
  };

  const handleConvert = async () => {
    if (!showConvert) return;
    setConverting(true);
    try {
      const res = await fetch(`/api/leads/${showConvert.id}/convert`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          createOpportunity: convertForm.createOpportunity,
          opportunityName: convertForm.opportunityName || undefined,
          opportunityAmount: convertForm.opportunityAmount ? Number(convertForm.opportunityAmount) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка конвертации");
      }
      const data = await res.json();
      // Show success result
      setConvertResult({
        account: data.account,
        contact: data.contact,
        opportunity: data.opportunity,
      });
      fetchLeads();
      triggerRefresh();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка конвертации лида");
    } finally {
      setConverting(false);
    }
  };

  const handleSaveDetail = async () => {
    if (!showDetail) return;
    try {
      const res = await fetch(`/api/leads/${showDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editDetail.firstName || null,
          lastName: editDetail.lastName || null,
          companyName: editDetail.companyName || null,
          email: editDetail.email || null,
          phone: editDetail.phone || null,
          budget: editDetail.budget ? Number(editDetail.budget) : null,
          status: editDetail.status,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setShowDetail({
        ...showDetail,
        firstName: editDetail.firstName,
        lastName: editDetail.lastName,
        companyName: editDetail.companyName || null,
        email: editDetail.email || null,
        phone: editDetail.phone || null,
        budget: editDetail.budget ? Number(editDetail.budget) : null,
        status: editDetail.status,
      });
      fetchLeads();
      triggerRefresh();
      alert("Изменения сохранены");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name, firstName: lead.firstName || "", lastName: lead.lastName || "",
      email: lead.email || "", phone: lead.phone || "",
      companyName: lead.companyName || "", source: lead.source,
      notes: lead.notes || "", budget: lead.budget?.toString() || "",
    });
  };

  const formatMoney = (val: number | null) =>
    val ? new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val) : "—";

  return (
    <div className="container">
      <div className="page-header">
        <h1>Лиды</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Новый лид</button>
      </div>

      <div className="search-bar">
        <input
          placeholder="Поиск по названию, компании, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
          <option value="">Все источники</option>
          <option value="site">Сайт</option>
          <option value="email">Email</option>
          <option value="phone">Телефон</option>
          <option value="referral">Рекомендация</option>
          <option value="manual">Вручную</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Все статусы</option>
          <option value="new">Новый</option>
          <option value="contacted">Связались</option>
          <option value="qualified">Квалифицирован</option>
          <option value="disqualified">Дисквалифицирован</option>
          <option value="converted">Сконвертирован</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Название</th>
            <th>Компания</th>
            <th>Источник</th>
            <th>Статус</th>
            <th>Бюджет</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id}>
              <td>
                <span className="link" onClick={() => openDetail(lead)}>{lead.name}</span>
              </td>
              <td>{lead.companyName || "—"}</td>
              <td><span className={`badge badge-${lead.source}`}>{lead.source}</span></td>
              <td><span className={`badge badge-${lead.status}`}>{statusLabels[lead.status] || lead.status}</span></td>
              <td>{formatMoney(lead.budget)}</td>
              <td>
                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(lead)}>✎</button>
                {" "}
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(lead.id)}>✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {(showForm || editingLead) && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingLead(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingLead ? "Редактировать лид" : "Новый лид"}</h2>
            <div className="form-row">
              <div className="form-group">
                <label>Название *</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Компания</label>
                <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Имя</label>
                <input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="Имя контактного лица" />
              </div>
              <div className="form-group">
                <label>Фамилия</label>
                <input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="Фамилия контактного лица" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Email</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Телефон</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Источник</label>
                <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                  <option value="site">Сайт</option>
                  <option value="email">Email</option>
                  <option value="phone">Телефон</option>
                  <option value="referral">Рекомендация</option>
                  <option value="manual">Вручную</option>
                </select>
              </div>
              <div className="form-group">
                <label>Бюджет</label>
                <input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
              </div>
            </div>
            <div className="form-group">
              <label>Заметки</label>
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={editingLead ? handleUpdate : handleCreate}>
                {editingLead ? "Сохранить" : "Создать"}
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowForm(false); setEditingLead(null); }}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <h2>{showDetail.name}</h2>
            <div className="detail-grid">
              <div className="detail-item">
                <label>Компания</label>
                <input value={editDetail.companyName} onChange={(e) => setEditDetail({ ...editDetail, companyName: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Источник</label>
                <span className={`badge badge-${showDetail.source}`}>{showDetail.source}</span>
              </div>
              <div className="detail-item">
                <label>Имя</label>
                <input value={editDetail.firstName} onChange={(e) => setEditDetail({ ...editDetail, firstName: e.target.value })} placeholder="Имя контактного лица" />
              </div>
              <div className="detail-item">
                <label>Фамилия</label>
                <input value={editDetail.lastName} onChange={(e) => setEditDetail({ ...editDetail, lastName: e.target.value })} placeholder="Фамилия контактного лица" />
              </div>
              <div className="detail-item">
                <label>Email</label>
                <input value={editDetail.email} onChange={(e) => setEditDetail({ ...editDetail, email: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Телефон</label>
                <input value={editDetail.phone} onChange={(e) => setEditDetail({ ...editDetail, phone: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Статус</label>
                <select value={editDetail.status} onChange={(e) => setEditDetail({ ...editDetail, status: e.target.value })}>
                  <option value="new">Новый</option>
                  <option value="contacted">Связались</option>
                  <option value="qualified">Квалифицирован</option>
                  <option value="disqualified">Дисквалифицирован</option>
                  <option value="converted">Сконвертирован</option>
                </select>
              </div>
              <div className="detail-item">
                <label>Бюджет</label>
                <input type="number" value={editDetail.budget} onChange={(e) => setEditDetail({ ...editDetail, budget: e.target.value })} />
              </div>
            </div>

            {showDetail.notes && <p style={{ marginTop: 12, fontSize: 14, color: "#666" }}>{showDetail.notes}</p>}

            {/* Convertibility status indicator */}
            <div style={{ marginTop: 16, padding: 12, borderRadius: 8, background: showDetail.status === "converted" ? "#e8f5e9" : !showDetail.canConvert ? "#ffebee" : "#fff3e0", border: `1px solid ${showDetail.status === "converted" ? "#a5d6a7" : !showDetail.canConvert ? "#ef9a9a" : "#ffcc80"}` }}>
              {showDetail.status === "converted" ? (
                <div>
                  <strong style={{ color: "#2e7d32" }}>✓ Сконвертирован</strong>
                  {showDetail.account && (
                    <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                      Компания: <span className="link">{showDetail.account.name}</span>
                    </p>
                  )}
                  {showDetail.contact && (
                    <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                      Контакт: <span className="link">{showDetail.contact.firstName} {showDetail.contact.lastName}</span>
                    </p>
                  )}
                  {showDetail.opportunity && (
                    <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                      Сделка: <span className="link">{showDetail.opportunity.name}</span>
                    </p>
                  )}
                </div>
              ) : !showDetail.canConvert ? (
                <div>
                  <strong style={{ color: "#c62828" }}>✕ Нельзя конвертировать</strong>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "#666" }}>
                    {showDetail.status === "disqualified"
                      ? "Лид дисквалифицирован"
                      : `Компания «${showDetail.companyName || showDetail.name}» уже существует во вкладке «Компании»`}
                  </p>
                </div>
              ) : (
                <div>
                  <strong style={{ color: "#e65100" }}>⟳ Можно конвертировать</strong>
                  <p style={{ margin: "4px 0 0", fontSize: 13, color: "#666" }}>
                    Лид готов к конвертации в компанию, контакт и сделку
                  </p>
                </div>
              )}
            </div>

            {showDetail.canConvert && (
              <div className="quick-actions">
                <button className="btn btn-success" onClick={() => { setShowConvert(showDetail); setShowDetail(null); }}>
                  Конвертировать в клиента
                </button>
              </div>
            )}

            <div className="form-actions" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={handleSaveDetail}>Сохранить изменения</button>
              <button className="btn btn-secondary" onClick={() => setShowDetail(null)}>Закрыть</button>
            </div>
          </div>
        </div>
      )}

      {showConvert && (
        <div className="modal-overlay" onClick={converting ? undefined : () => { setShowConvert(null); setConvertResult(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {convertResult ? (
              <>
                <h2 style={{ color: "#2e7d32" }}>✓ Лид сконвертирован</h2>
                <div style={{ marginTop: 16, padding: 16, borderRadius: 8, background: "#e8f5e9", border: "1px solid #a5d6a7" }}>
                  <p style={{ margin: "0 0 8px" }}>
                    <strong>Компания:</strong> {convertResult.account.name}
                  </p>
                  <p style={{ margin: "0 0 8px" }}>
                    <strong>Контакт:</strong> {convertResult.contact.firstName} {convertResult.contact.lastName}
                  </p>
                  {convertResult.opportunity && (
                    <p style={{ margin: 0 }}>
                      <strong>Сделка:</strong> {convertResult.opportunity.name}
                    </p>
                  )}
                  {!convertResult.opportunity && (
                    <p style={{ margin: 0, color: "#888", fontStyle: "italic" }}>
                      Сделка не создавалась
                    </p>
                  )}
                </div>
                <div className="form-actions" style={{ marginTop: 16 }}>
                  <button className="btn btn-primary" onClick={() => { setShowConvert(null); setConvertResult(null); }}>
                    Закрыть
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>Конвертировать лид: {showConvert.name}</h2>
                <p style={{ marginBottom: 16, fontSize: 14, color: "#666" }}>
                  Будет создана компания "{showConvert.companyName || showConvert.name}" и контактное лицо.
                </p>
                <div className="form-group">
                  <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={convertForm.createOpportunity}
                      onChange={(e) => setConvertForm({ ...convertForm, createOpportunity: e.target.checked })}
                      disabled={converting}
                      style={{ width: "auto", margin: 0 }}
                    />
                    Создать сделку
                  </label>
                </div>
                {convertForm.createOpportunity && (
                  <>
                    <div className="form-group">
                      <label>Название сделки</label>
                      <input
                        value={convertForm.opportunityName}
                        onChange={(e) => setConvertForm({ ...convertForm, opportunityName: e.target.value })}
                        placeholder={`Сделка по лиду: ${showConvert.name}`}
                        disabled={converting}
                      />
                    </div>
                    <div className="form-group">
                      <label>Сумма</label>
                      <input
                        type="number"
                        value={convertForm.opportunityAmount}
                        onChange={(e) => setConvertForm({ ...convertForm, opportunityAmount: e.target.value })}
                        placeholder={showConvert.budget?.toString() || ""}
                        disabled={converting}
                      />
                    </div>
                  </>
                )}
                <div className="form-actions">
                  <button className="btn btn-success" onClick={handleConvert} disabled={converting}>
                    {converting ? "Конвертация..." : "Конвертировать"}
                  </button>
                  <button className="btn btn-secondary" onClick={() => setShowConvert(null)} disabled={converting}>
                    Отмена
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}