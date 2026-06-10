"use client";

import { useState, useEffect, useCallback } from "react";

interface Account {
  id: string; name: string; industry: string | null; website: string | null;
  phone: string | null; address: string | null;
  _count: { contacts: number; opportunities: number };
}

interface Contact { id: string; firstName: string; lastName: string; email: string | null; phone: string | null; position: string | null; }
interface Opportunity { id: string; name: string; amount: number | null; stage: { name: string }; }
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

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [showDetail, setShowDetail] = useState<Account | null>(null);
  const [detailData, setDetailData] = useState<{ contacts: Contact[]; opportunities: Opportunity[] } | null>(null);
  const [form, setForm] = useState({ name: "", website: "", phone: "" });
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });
  const [showCreateOpp, setShowCreateOpp] = useState(false);
  const [oppForm, setOppForm] = useState({ name: "", amount: "" });

  const [editDetail, setEditDetail] = useState({ website: "", phone: "" });

  const fetchAccounts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      const res = await fetch(`/api/accounts?${params}`);
      if (!res.ok) throw new Error("Failed to fetch accounts");
      setAccounts(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки компаний");
    }
  }, [search]);

  useEffect(() => { fetchAccounts(); }, [fetchAccounts]);

  const fetchDetail = async (id: string) => {
    try {
      const res = await fetch(`/api/accounts/${id}`);
      if (!res.ok) throw new Error("Failed to fetch account");
      const data = await res.json();
      setDetailData({ contacts: data.contacts, opportunities: data.opportunities });
      fetchActivities("account", id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки компании");
    }
  };

  const fetchActivities = async (entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/activities?entityType=${entityType}&entityId=${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch activities");
      setActivities(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки активностей");
    }
  };

  const openDetail = (account: Account) => {
    setShowDetail(account);
    setEditDetail({ website: account.website || "", phone: account.phone || "" });
    setNewNote("");
    setNewTask({ content: "", dueDate: "" });
    fetchDetail(account.id);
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
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      setForm({ name: "", website: "", phone: "" });
      fetchAccounts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания компании");
    }
  };

  const handleUpdate = async () => {
    if (!editingAccount) return;
    const missing: string[] = [];
    if (!form.name.trim()) missing.push("Название");
    if (!form.website.trim()) missing.push("Сайт");
    if (!form.phone.trim()) missing.push("Телефон");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }
    try {
      const res = await fetch(`/api/accounts/${editingAccount.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setEditingAccount(null);
      fetchAccounts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления компании");
    }
  };

  const handleSaveDetail = async () => {
    if (!showDetail) return;
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType: "account",
          entityId: showDetail.id,
          fields: {
            website: editDetail.website || null,
            phone: editDetail.phone || null,
          },
        }),
      });
      const res = await fetch(`/api/accounts/${showDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          website: editDetail.website || null,
          phone: editDetail.phone || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setShowDetail({ ...showDetail, website: editDetail.website || null, phone: editDetail.phone || null });
      fetchAccounts();
      alert("Изменения сохранены");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить компанию?")) return;
    try {
      const res = await fetch(`/api/accounts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка удаления");
      }
      fetchAccounts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления компании");
    }
  };

  const openEdit = (a: Account) => {
    setEditingAccount(a);
    setForm({ name: a.name, website: a.website || "", phone: a.phone || "" });
  };

  const createOpportunity = async () => {
    if (!showDetail) return;
    if (!oppForm.name.trim()) { alert("Название сделки обязательно"); return; }
    try {
      const stagesRes = await fetch("/api/opportunities");
      const allOpps = await stagesRes.json();
      const prospectingStage = allOpps.find((o: { stage: { name: string } }) => o.stage.name === "prospecting")?.stage;
      if (!prospectingStage) { alert("Stage 'prospecting' not found"); return; }
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: oppForm.name, amount: oppForm.amount ? Number(oppForm.amount) : null, accountId: showDetail.id, stageId: prospectingStage.id }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания сделки");
      }
      setShowCreateOpp(false);
      setOppForm({ name: "", amount: "" });
      fetchDetail(showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания сделки");
    }
  };

  const addNote = async () => {
    if (!showDetail || !newNote.trim()) return;
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "note", content: newNote, entityType: "account", entityId: showDetail.id }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания заметки");
      }
      setNewNote("");
      fetchActivities("account", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания заметки");
    }
  };

  const addTask = async () => {
    if (!showDetail || !newTask.content.trim()) return;
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "task", content: newTask.content,
          dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null,
          entityType: "account", entityId: showDetail.id,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания задачи");
      }
      setNewTask({ content: "", dueDate: "" });
      fetchActivities("account", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания задачи");
    }
  };

  const toggleDone = async (a: Activity) => {
    try {
      const res = await fetch(`/api/activities/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: !a.done }) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      if (showDetail) fetchActivities("account", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления задачи");
    }
  };

  const formatMoney = (val: number | null) =>
    val ? new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val) : "—";

  return (
    <div className="container">
      {errorDialog && <ErrorDialog message={errorDialog} onClose={() => setErrorDialog(null)} />}

      <div className="page-header">
        <h1>Компании</h1>
        <button className="btn btn-primary" onClick={() => {
          setShowForm(true);
          setForm({ name: "", website: "", phone: "" });
        }}>+ Новая компания</button>
      </div>

      <div className="search-bar">
        <input placeholder="Поиск по названию..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <table>
        <thead>
          <tr>
            <th>Название</th>
            <th>Телефон</th>
            <th>Контактов</th>
            <th>Сделок</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((a) => (
            <tr key={a.id}>
              <td><span className="link" onClick={() => openDetail(a)}>{a.name}</span></td>
              <td>{a.phone || "—"}</td>
              <td>{a._count.contacts}</td>
              <td>{a._count.opportunities}</td>
              <td>
                <button className="btn btn-secondary btn-sm" onClick={() => openEdit(a)}>✎</button>
                {" "}
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}>✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {(showForm || editingAccount) && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingAccount(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingAccount ? "Редактировать компанию" : "Новая компания"}</h2>
            <div className="form-group"><label>Название *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="form-group"><label>Сайт *</label><input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." /></div>
            <div className="form-group"><label>Телефон *</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={editingAccount ? handleUpdate : handleCreate}>{editingAccount ? "Сохранить" : "Создать"}</button>
              <button className="btn btn-secondary" onClick={() => { setShowForm(false); setEditingAccount(null); }}>Отмена</button>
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
                <label>Сайт</label>
                <input value={editDetail.website} onChange={(e) => setEditDetail({ ...editDetail, website: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Телефон</label>
                <input value={editDetail.phone} onChange={(e) => setEditDetail({ ...editDetail, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-actions" style={{ marginTop: 12 }}>
              <button className="btn btn-primary" onClick={handleSaveDetail}>Сохранить изменения</button>
            </div>

            <div className="quick-actions">
              <button className="btn btn-success" onClick={() => setShowCreateOpp(true)}>Создать сделку</button>
            </div>

            {showCreateOpp && (
              <div style={{ marginTop: 16, padding: 16, background: "#f9f9f9", borderRadius: 8 }}>
                <div className="form-group"><label>Название сделки *</label><input value={oppForm.name} onChange={(e) => setOppForm({ ...oppForm, name: e.target.value })} /></div>
                <div className="form-group"><label>Сумма</label><input type="number" value={oppForm.amount} onChange={(e) => setOppForm({ ...oppForm, amount: e.target.value })} /></div>
                <div className="form-actions">
                  <button className="btn btn-primary" onClick={createOpportunity}>Создать</button>
                  <button className="btn btn-secondary" onClick={() => setShowCreateOpp(false)}>Отмена</button>
                </div>
              </div>
            )}

            {detailData && (
              <>
                <h3 style={{ marginTop: 24, marginBottom: 8 }}>Контакты ({detailData.contacts.length})</h3>
                {detailData.contacts.map((c) => (
                  <div key={c.id} style={{ fontSize: 14, padding: "4px 0" }}>
                    {c.firstName} {c.lastName} — {c.position || "—"} ({c.email || "—"})
                  </div>
                ))}

                <h3 style={{ marginTop: 16, marginBottom: 8 }}>Сделки ({detailData.opportunities.length})</h3>
                {detailData.opportunities.map((o) => (
                  <div key={o.id} style={{ fontSize: 14, padding: "4px 0" }}>
                    <span className="link">{o.name}</span> — {formatMoney(o.amount)} <span className={`badge badge-${o.stage.name}`} style={{ marginLeft: 8 }}>{o.stage.name}</span>
                  </div>
                ))}
              </>
            )}

            <h3 style={{ marginTop: 24, marginBottom: 12 }}>Активности</h3>
            <div style={{ marginBottom: 12 }}>
              <div className="form-group"><label>Добавить заметку</label><div style={{ display: "flex", gap: 8 }}><input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Текст..." /><button className="btn btn-primary btn-sm" onClick={addNote}>+</button></div></div>
              <div className="form-group"><label>Добавить задачу</label><div style={{ display: "flex", gap: 8 }}><input value={newTask.content} onChange={(e) => setNewTask({ ...newTask, content: e.target.value })} placeholder="Описание..." /><input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} /><button className="btn btn-primary btn-sm" onClick={addTask}>+</button></div></div>
            </div>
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
        </div>
      )}
    </div>
  );
}
