"use client";

import { useState, useEffect, useCallback } from "react";

interface Lead {
  id: string;
  name: string;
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
}

interface Activity { id: string; type: string; content: string; dueDate: string | null; done: boolean; }

function ErrorDialog({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="error-dialog-overlay" onClick={onClose}>
      <div className="error-dialog" onClick={(e) => e.stopPropagation()}>
        <h3>Ошибка заполнения</h3>
        <p>{message}</p>
        <button className="btn btn-primary" onClick={onClose}>OK</button>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [showDetail, setShowDetail] = useState<Lead | null>(null);
  const [showConvert, setShowConvert] = useState<Lead | null>(null);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", companyName: "",
    source: "site", notes: "", budget: "", website: "",
  });
  const [convertForm, setConvertForm] = useState({
    createOpportunity: false, opportunityName: "", opportunityAmount: "",
  });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });

  const [editDetail, setEditDetail] = useState({
    companyName: "", phone: "", email: "",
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

  const fetchActivities = useCallback(async (entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/activities?entityType=${entityType}&entityId=${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch activities");
      setActivities(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки активностей");
    }
  }, []);

  const openDetail = (lead: Lead) => {
    setShowDetail(lead);
    setNewNote("");
    setNewTask({ content: "", dueDate: "" });
    setEditDetail({
      companyName: lead.companyName || "",
      phone: lead.phone || "",
      email: lead.email || "",
    });
    fetchActivities("lead", lead.id);
  };

  const handleCreate = async () => {
    const missing: string[] = [];
    if (!form.name.trim()) missing.push("Название");
    if (!form.website.trim()) missing.push("Сайт");
    if (!form.phone.trim()) missing.push("Телефон");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email || null,
          phone: form.phone,
          companyName: form.companyName || null,
          source: form.source,
          notes: form.notes || null,
          budget: form.budget ? Number(form.budget) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      setForm({ name: "", email: "", phone: "", companyName: "", source: "site", notes: "", budget: "", website: "" });
      fetchLeads();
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
          name: form.name,
          email: form.email || null,
          phone: form.phone || null,
          companyName: form.companyName || null,
          source: form.source,
          notes: form.notes || null,
          budget: form.budget ? Number(form.budget) : null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setEditingLead(null);
      fetchLeads();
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
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления лида");
    }
  };

  const handleConvert = async () => {
    if (!showConvert) return;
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
      setShowConvert(null);
      setConvertForm({ createOpportunity: false, opportunityName: "", opportunityAmount: "" });
      fetchLeads();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка конвертации лида");
    }
  };

  const handleSaveActivities = async () => {
    if (!showDetail) return;
    const promises = [];
    if (newNote.trim()) {
      promises.push(
        fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "note", content: newNote, entityType: "lead", entityId: showDetail.id }),
        })
      );
    }
    if (newTask.content.trim()) {
      promises.push(
        fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "task", content: newTask.content,
            dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null,
            entityType: "lead", entityId: showDetail.id,
          }),
        })
      );
    }
    if (promises.length === 0) return;
    try {
      await Promise.all(promises);
      setNewNote("");
      setNewTask({ content: "", dueDate: "" });
      fetchActivities("lead", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const handleSaveDetail = async () => {
    if (!showDetail) return;
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "lead",
          entityId: showDetail.id,
          fields: {
            companyName: editDetail.companyName || null,
            phone: editDetail.phone || null,
          },
        }),
      });
      const res = await fetch(`/api/leads/${showDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: editDetail.companyName || null,
          phone: editDetail.phone || null,
          email: editDetail.email || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      const updated = await res.json();
      setShowDetail({ ...showDetail, ...updated });
      fetchLeads();
      alert("Изменения сохранены");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const toggleDone = async (a: Activity) => {
    try {
      const res = await fetch(`/api/activities/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !a.done }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      if (showDetail) fetchActivities("lead", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления задачи");
    }
  };

  const openEdit = (lead: Lead) => {
    setEditingLead(lead);
    setForm({
      name: lead.name, email: lead.email || "", phone: lead.phone || "",
      companyName: lead.companyName || "", source: lead.source,
      notes: lead.notes || "", budget: lead.budget?.toString() || "", website: "",
    });
  };

  const formatMoney = (val: number | null) =>
    val ? new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val) : "—";

  return (
    <div className="container">
      {errorDialog && <ErrorDialog message={errorDialog} onClose={() => setErrorDialog(null)} />}

      <div className="page-header">
        <h1>Лиды</h1>
        <button className="btn btn-primary" onClick={() => {
          setShowForm(true);
          setForm({ name: "", email: "", phone: "", companyName: "", source: "site", notes: "", budget: "", website: "" });
        }}>+ Новый лид</button>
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
              <td><span className={`badge badge-${lead.status}`}>{lead.status}</span></td>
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
                <label>Email</label>
                <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Телефон *</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Сайт *</label>
                <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." />
              </div>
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
            </div>
            <div className="form-row">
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
                <label>Email</label>
                <input value={editDetail.email} onChange={(e) => setEditDetail({ ...editDetail, email: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Телефон</label>
                <input value={editDetail.phone} onChange={(e) => setEditDetail({ ...editDetail, phone: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Статус</label>
                <span className={`badge badge-${showDetail.status}`}>{showDetail.status}</span>
              </div>
              <div className="detail-item">
                <label>Бюджет</label>
                <span>{formatMoney(showDetail.budget)}</span>
              </div>
            </div>
            <div className="form-actions" style={{ marginTop: 12 }}>
              <button className="btn btn-primary" onClick={handleSaveDetail}>Сохранить изменения</button>
            </div>

            {showDetail.notes && <p style={{ marginTop: 12, fontSize: 14, color: "#666" }}>{showDetail.notes}</p>}

            {showDetail.account && (
              <p style={{ marginTop: 8, fontSize: 13 }}>
                Связанная компания: <span className="link">{showDetail.account.name}</span>
              </p>
            )}
            {showDetail.contact && (
              <p style={{ fontSize: 13 }}>
                Контакт: <span className="link">{showDetail.contact.firstName} {showDetail.contact.lastName}</span>
              </p>
            )}
            {showDetail.opportunity && (
              <p style={{ fontSize: 13 }}>
                Сделка: <span className="link">{showDetail.opportunity.name}</span>
              </p>
            )}

            {showDetail.status !== "converted" && showDetail.status !== "disqualified" && (
              <div className="quick-actions">
                <button className="btn btn-success" onClick={() => { setShowConvert(showDetail); setShowDetail(null); }}>
                  Конвертировать в клиента
                </button>
              </div>
            )}

            <h3 style={{ marginTop: 24, marginBottom: 12 }}>Активности</h3>
            <div style={{ marginBottom: 12 }}>
              <div className="form-group">
                <label>Добавить заметку</label>
                <input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Текст заметки..." />
              </div>
              <div className="form-group">
                <label>Добавить задачу</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input style={{ flex: 2 }} value={newTask.content} onChange={(e) => setNewTask({ ...newTask, content: e.target.value })} placeholder="Описание задачи..." />
                  <input type="date" style={{ flex: 1 }} value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} />
                </div>
              </div>
              <button className="btn btn-primary" onClick={handleSaveActivities}>Сохранить</button>
            </div>

            {activities.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {activities.map((a) => (
                  <div key={a.id} className={`activity-item ${a.type === "task" && !a.done && a.dueDate && new Date(a.dueDate) < new Date() ? "task-overdue" : ""}`}>
                    <div className="activity-type">{a.type === "note" ? "Заметка" : "Задача"}</div>
                    <div className="activity-content">{a.content}</div>
                    <div className="activity-meta">
                      {a.dueDate && `Срок: ${new Date(a.dueDate).toLocaleDateString("ru-RU")} | `}
                      {a.type === "task" && (
                        <span style={{ cursor: "pointer" }} onClick={() => toggleDone(a)}>
                          {a.done ? "✓ Выполнено" : "○ В работе"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showConvert && (
        <div className="modal-overlay" onClick={() => setShowConvert(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Конвертировать лид: {showConvert.name}</h2>
            <p style={{ marginBottom: 16, fontSize: 14, color: "#666" }}>
              Будет создана компания &quot;{showConvert.companyName || showConvert.name}&quot; и контактное лицо.
            </p>
            <div className="form-group">
              <label>
                <input
                  type="checkbox"
                  checked={convertForm.createOpportunity}
                  onChange={(e) => setConvertForm({ ...convertForm, createOpportunity: e.target.checked })}
                />{" "}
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
                  />
                </div>
                <div className="form-group">
                  <label>Сумма</label>
                  <input
                    type="number"
                    value={convertForm.opportunityAmount}
                    onChange={(e) => setConvertForm({ ...convertForm, opportunityAmount: e.target.value })}
                    placeholder={showConvert.budget?.toString() || ""}
                  />
                </div>
              </>
            )}
            <div className="form-actions">
              <button className="btn btn-success" onClick={handleConvert}>Конвертировать</button>
              <button className="btn btn-secondary" onClick={() => setShowConvert(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
