"use client";

import { useState, useEffect, useCallback } from "react";

interface OpportunityInfo {
  id: string;
  name: string;
  amount: string | null;
}

interface Contact {
  id: string; firstName: string; lastName: string; email: string | null;
  phone: string | null; position: string | null;
  account: { id: string; name: string };
  opportunities: OpportunityInfo[];
}

interface Account { id: string; name: string; }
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

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [showDetail, setShowDetail] = useState<Contact | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", phone: "", position: "", accountId: "", customCompany: "" });
  const [useCustomCompany, setUseCustomCompany] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });

  const [editDetail, setEditDetail] = useState({
    firstName: "", lastName: "", companyName: "", position: "", phone: "", email: "",
  });

  const fetchContacts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      const res = await fetch(`/api/contacts?${params}`);
      if (!res.ok) throw new Error("Failed to fetch contacts");
      setContacts(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки контактов");
    }
  }, [search]);

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Failed to fetch accounts");
      setAccounts(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки компаний");
    }
  };

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  const fetchActivities = async (entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/activities?entityType=${entityType}&entityId=${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch activities");
      setActivities(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки активностей");
    }
  };

  const openDetail = async (c: Contact) => {
    // Fetch fresh contact data with up-to-date opportunities
    try {
      const res = await fetch(`/api/contacts/${c.id}`);
      if (res.ok) {
        const freshContact = await res.json();
        setShowDetail(freshContact);
        setEditDetail({
          firstName: freshContact.firstName,
          lastName: freshContact.lastName,
          companyName: freshContact.account.name,
          position: freshContact.position || "",
          phone: freshContact.phone || "",
          email: freshContact.email || "",
        });
      } else {
        setShowDetail(c);
        setEditDetail({
          firstName: c.firstName,
          lastName: c.lastName,
          companyName: c.account.name,
          position: c.position || "",
          phone: c.phone || "",
          email: c.email || "",
        });
      }
    } catch {
      setShowDetail(c);
      setEditDetail({
        firstName: c.firstName,
        lastName: c.lastName,
        companyName: c.account.name,
        position: c.position || "",
        phone: c.phone || "",
        email: c.email || "",
      });
    }
    setNewNote("");
    setNewTask({ content: "", dueDate: "" });
    fetchActivities("contact", c.id);
  };

  const openCreate = () => {
    setShowForm(true);
    setUseCustomCompany(false);
    setForm({ firstName: "", lastName: "", email: "", phone: "", position: "", accountId: "", customCompany: "" });
    fetchAccounts();
  };

  const openEdit = (c: Contact) => {
    setEditingContact(c);
    setUseCustomCompany(false);
    setForm({ firstName: c.firstName, lastName: c.lastName, email: c.email || "", phone: c.phone || "", position: c.position || "", accountId: c.account.id, customCompany: "" });
    fetchAccounts();
  };

  const handleCreate = async () => {
    const missing: string[] = [];
    if (!form.firstName.trim()) missing.push("Имя");
    if (!form.lastName.trim()) missing.push("Фамилия");
    if (!form.phone.trim()) missing.push("Телефон");
    if (!form.email.trim()) missing.push("Email");
    if (!form.position.trim()) missing.push("Должность");

    let accountId = form.accountId;
    if (useCustomCompany) {
      if (!form.customCompany.trim()) {
        missing.push("Компания");
      }
    } else {
      if (!accountId) missing.push("Компания");
    }

    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }

    try {
      if (useCustomCompany) {
        const accRes = await fetch("/api/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.customCompany, website: "", phone: "" }),
        });
        if (!accRes.ok) {
          const err = await accRes.json();
          throw new Error(err.error || "Ошибка создания компании");
        }
        const acc = await accRes.json();
        accountId = acc.id;
      }

      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email || null,
          phone: form.phone || null,
          position: form.position || null,
          accountId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      setForm({ firstName: "", lastName: "", email: "", phone: "", position: "", accountId: "", customCompany: "" });
      fetchContacts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания контакта");
    }
  };

  const handleUpdate = async () => {
    if (!editingContact) return;
    const missing: string[] = [];
    if (!form.firstName.trim()) missing.push("Имя");
    if (!form.lastName.trim()) missing.push("Фамилия");
    if (!form.accountId) missing.push("Компания");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }
    try {
      const res = await fetch(`/api/contacts/${editingContact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setEditingContact(null);
      fetchContacts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления контакта");
    }
  };

  const handleSaveDetail = async () => {
    if (!showDetail) return;
    try {
      const res = await fetch(`/api/contacts/${showDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editDetail.firstName,
          lastName: editDetail.lastName,
          phone: editDetail.phone || null,
          email: editDetail.email || null,
          position: editDetail.position || null,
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
        phone: editDetail.phone || null,
        email: editDetail.email || null,
        position: editDetail.position || null,
      });
      fetchContacts();
      alert("Изменения сохранены");
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить контакт?")) return;
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка удаления");
      }
      fetchContacts();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления контакта");
    }
  };

  const addNote = async () => {
    if (!showDetail || !newNote.trim()) return;
    try {
      const res = await fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "note", content: newNote, entityType: "contact", entityId: showDetail.id }) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания заметки");
      }
      setNewNote("");
      fetchActivities("contact", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания заметки");
    }
  };

  const addTask = async () => {
    if (!showDetail || !newTask.content.trim()) return;
    try {
      const res = await fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "task", content: newTask.content, dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null, entityType: "contact", entityId: showDetail.id }) });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания задачи");
      }
      setNewTask({ content: "", dueDate: "" });
      fetchActivities("contact", showDetail.id);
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
      if (showDetail) fetchActivities("contact", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления задачи");
    }
  };

  return (
    <div className="container">
      {errorDialog && <ErrorDialog message={errorDialog} onClose={() => setErrorDialog(null)} />}

      <div className="page-header">
        <h1>Контакты</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Новый контакт</button>
      </div>

      <div className="search-bar">
        <input placeholder="Поиск по имени, email..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <table>
        <thead>
          <tr><th>Имя</th><th>Компания</th><th>Должность</th><th>Email</th><th>Телефон</th><th></th></tr>
        </thead>
        <tbody>
          {contacts.map((c) => (
            <tr key={c.id}>
              <td><span className="link" onClick={() => openDetail(c)}>{c.firstName} {c.lastName}</span></td>
              <td><span className="link">{c.account.name}</span></td>
              <td>{c.position || "—"}</td>
              <td>{c.email || "—"}</td>
              <td>{c.phone || "—"}</td>
              <td><button className="btn btn-secondary btn-sm" onClick={() => openEdit(c)}>✎</button> <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>✕</button></td>
            </tr>
          ))}
        </tbody>
      </table>

      {(showForm || editingContact) && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingContact(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingContact ? "Редактировать контакт" : "Новый контакт"}</h2>
            <div className="form-row">
              <div className="form-group"><label>Имя *</label><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
              <div className="form-group"><label>Фамилия *</label><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>Email *</label><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="form-group"><label>Телефон *</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label>Должность *</label><input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /></div>
              <div className="form-group">
                <label>Компания *</label>
                {!editingContact && (
                  <label style={{ fontSize: 12, fontWeight: 400, marginBottom: 4, display: "block" }}>
                    <input
                      type="checkbox"
                      checked={useCustomCompany}
                      onChange={(e) => setUseCustomCompany(e.target.checked)}
                      style={{ width: "auto", marginRight: 4 }}
                    />
                    Новая компания
                  </label>
                )}
                {useCustomCompany ? (
                  <input
                    value={form.customCompany}
                    onChange={(e) => setForm({ ...form, customCompany: e.target.value })}
                    placeholder="Название новой компании..."
                  />
                ) : (
                  <select value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}>
                    <option value="">Выберите...</option>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                )}
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={editingContact ? handleUpdate : handleCreate}>{editingContact ? "Сохранить" : "Создать"}</button>
              <button className="btn btn-secondary" onClick={() => { setShowForm(false); setEditingContact(null); }}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
            <h2>{showDetail.firstName} {showDetail.lastName}</h2>
            <div className="detail-grid">
              <div className="detail-item">
                <label>Имя</label>
                <input value={editDetail.firstName} onChange={(e) => setEditDetail({ ...editDetail, firstName: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Фамилия</label>
                <input value={editDetail.lastName} onChange={(e) => setEditDetail({ ...editDetail, lastName: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Компания</label>
                <span>{editDetail.companyName}</span>
              </div>
              <div className="detail-item">
                <label>Должность</label>
                <input value={editDetail.position} onChange={(e) => setEditDetail({ ...editDetail, position: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Email</label>
                <input value={editDetail.email} onChange={(e) => setEditDetail({ ...editDetail, email: e.target.value })} />
              </div>
              <div className="detail-item">
                <label>Телефон</label>
                <input value={editDetail.phone} onChange={(e) => setEditDetail({ ...editDetail, phone: e.target.value })} />
              </div>
            </div>
            <div className="form-actions" style={{ marginTop: 12 }}>
              <button className="btn btn-primary" onClick={handleSaveDetail}>Сохранить изменения</button>
            </div>

            <div style={{ marginTop: 24, borderTop: "1px solid #e5e7eb", paddingTop: 16 }}>
              <h3 style={{ marginBottom: 12, fontSize: 16, fontWeight: 600 }}>Сделки</h3>
              {showDetail.opportunities && showDetail.opportunities.length > 0 ? (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left", padding: "6px 8px", borderBottom: "1px solid #e5e7eb", fontWeight: 500, fontSize: 13 }}>Название</th>
                      <th style={{ textAlign: "right", padding: "6px 8px", borderBottom: "1px solid #e5e7eb", fontWeight: 500, fontSize: 13 }}>Сумма</th>
                    </tr>
                  </thead>
                  <tbody>
                    {showDetail.opportunities.map((opp) => (
                      <tr key={opp.id}>
                        <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6", fontSize: 14 }}>{opp.name}</td>
                        <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6", fontSize: 14, textAlign: "right" }}>
                          {opp.amount ? Number(opp.amount).toLocaleString("ru-RU", { style: "currency", currency: "RUB" }) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p style={{ color: "#9ca3af", fontSize: 14 }}>Нет связанных сделок</p>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
