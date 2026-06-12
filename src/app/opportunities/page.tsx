"use client";

import { useState, useEffect, useCallback } from "react";

interface Opportunity {
  id: string; name: string; amount: number | null; closeDate: string | null; accountId: string;
  account: { id: string; name: string; phone: string | null; website: string | null };
  stage: { id: string; name: string; order: number };
  contacts: { id: string; firstName: string; lastName: string }[];
}

interface Stage { id: string; name: string; order: number; }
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

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showDetail, setShowDetail] = useState<Opportunity | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", amount: "", closeDate: "", accountId: "", stageId: "", customCompany: "", status: "open" });
  const [useCustomCompany, setUseCustomCompany] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });

  // Detail card state
  const [detailForm, setDetailForm] = useState({ name: "", amount: "", closeDate: "", accountId: "", stageId: "" });
  const [detailContacts, setDetailContacts] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [detailSaving, setDetailSaving] = useState(false);
  const [detailSaved, setDetailSaved] = useState(false);

  const fetchOpportunities = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (stageFilter) params.set("stage", stageFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/opportunities?${params}`);
      if (!res.ok) throw new Error("Failed to fetch opportunities");
      setOpportunities(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки сделок");
    }
  }, [search, stageFilter, statusFilter]);

  const fetchStages = async () => {
    try {
      const res = await fetch("/api/opportunities");
      const all = await res.json();
      const stageMap = new Map<string, Stage>();
      all.forEach((o: Opportunity) => { if (!stageMap.has(o.stage.id)) stageMap.set(o.stage.id, o.stage); });
      setStages(Array.from(stageMap.values()).sort((a, b) => a.order - b.order));
    } catch (e) {
      console.error("Failed to fetch stages:", e);
    }
  };

  const fetchAccountsList = async () => {
    try {
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Failed to fetch accounts");
      setAccounts(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки компаний");
    }
  };

  const fetchStagesDirect = async () => {
    try {
      const res = await fetch("/api/opportunities");
      const all = await res.json();
      const stageMap = new Map<string, Stage>();
      all.forEach((o: Opportunity) => { if (!stageMap.has(o.stage.id)) stageMap.set(o.stage.id, o.stage); });
      setStages(Array.from(stageMap.values()).sort((a, b) => a.order - b.order));
    } catch (e) {
      console.error("Failed to fetch stages:", e);
    }
  };

  // Fetch contacts for a specific account (auto-synced from Contacts tab)
  const fetchAccountContacts = async (accountId: string) => {
    try {
      const res = await fetch(`/api/contacts?accountId=${accountId}`);
      if (!res.ok) throw new Error("Failed to fetch contacts");
      const data = await res.json();
      setDetailContacts(data.map((c: any) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName })));
    } catch (e) {
      console.error("Failed to fetch contacts:", e);
      setDetailContacts([]);
    }
  };

  useEffect(() => { fetchOpportunities(); fetchStages(); }, [fetchOpportunities]);

  const fetchActivities = async (entityType: string, entityId: string) => {
    try {
      const res = await fetch(`/api/activities?entityType=${entityType}&entityId=${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch activities");
      setActivities(await res.json());
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка загрузки активностей");
    }
  };

  const openDetail = async (o: Opportunity) => {
    setShowDetail(o);
    setDetailForm({
      name: o.name,
      amount: o.amount?.toString() || "",
      closeDate: o.closeDate ? o.closeDate.slice(0, 10) : "",
      accountId: o.accountId,
      stageId: o.stage.id,
    });
    setNewNote("");
    setNewTask({ content: "", dueDate: "" });
    setDetailSaved(false);
    fetchActivities("opportunity", o.id);
    fetchAccountsList();
    fetchStagesDirect();
    // Auto-load contacts from this deal's account
    fetchAccountContacts(o.accountId);
  };

  const openCreate = () => {
    setShowForm(true);
    setUseCustomCompany(false);
    setForm({ name: "", amount: "", closeDate: "", accountId: "", stageId: "", customCompany: "", status: "open" });
    fetchAccountsList();
    fetchStagesDirect();
  };

  const openEdit = (o: Opportunity) => {
    setEditingOpp(o);
    setUseCustomCompany(false);
    setForm({
      name: o.name,
      amount: o.amount?.toString() || "",
      closeDate: o.closeDate ? o.closeDate.slice(0, 10) : "",
      accountId: o.accountId,
      stageId: o.stage.id,
      customCompany: "",
      status: "open",
    });
    fetchAccountsList();
    fetchStagesDirect();
  };

  const handleCreate = async () => {
    const missing: string[] = [];
    if (!form.name.trim()) missing.push("Название");
    if (!form.amount.trim()) missing.push("Сумма");
    if (!form.closeDate) missing.push("Дата закрытия");
    if (!form.stageId) missing.push("Стадия");

    let accountId = form.accountId;
    if (useCustomCompany) {
      if (!form.customCompany.trim()) missing.push("Компания");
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

      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          amount: form.amount ? Number(form.amount) : null,
          closeDate: form.closeDate ? new Date(form.closeDate).toISOString() : null,
          accountId,
          stageId: form.stageId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      setForm({ name: "", amount: "", closeDate: "", accountId: "", stageId: "", customCompany: "", status: "open" });
      fetchOpportunities();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания сделки");
    }
  };

  const handleUpdate = async () => {
    if (!editingOpp) return;
    const missing: string[] = [];
    if (!form.name.trim()) missing.push("Название");
    if (!form.accountId) missing.push("Компания");
    if (!form.stageId) missing.push("Стадия");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }
    try {
      const res = await fetch(`/api/opportunities/${editingOpp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          amount: form.amount ? Number(form.amount) : null,
          closeDate: form.closeDate ? new Date(form.closeDate).toISOString() : null,
          accountId: form.accountId,
          stageId: form.stageId,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка обновления");
      }
      setEditingOpp(null);
      fetchOpportunities();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления сделки");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить сделку?")) return;
    try {
      const res = await fetch(`/api/opportunities/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка удаления");
      }
      fetchOpportunities();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления сделки");
    }
  };

  const changeStage = async (id: string, stageName: string) => {
    try {
      const res = await fetch(`/api/opportunities/${id}/stage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stageName }),
      });
      if (res.ok) {
        fetchOpportunities();
        if (showDetail && showDetail.id === id) {
          const updated = await res.json();
          setShowDetail(updated);
        }
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка смены стадии");
    }
  };

  const addNote = async () => {
    if (!showDetail || !newNote.trim()) return;
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "note", content: newNote, entityType: "opportunity", entityId: showDetail.id }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания заметки");
      }
      setNewNote("");
      fetchActivities("opportunity", showDetail.id);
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
          type: "task",
          content: newTask.content,
          dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null,
          entityType: "opportunity",
          entityId: showDetail.id,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания задачи");
      }
      setNewTask({ content: "", dueDate: "" });
      fetchActivities("opportunity", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка создания задачи");
    }
  };

  const deleteActivity = async (activityId: string) => {
    if (!showDetail) return;
    try {
      const res = await fetch(`/api/activities/${activityId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка удаления");
      }
      fetchActivities("opportunity", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка удаления активности");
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
      if (showDetail) fetchActivities("opportunity", showDetail.id);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка обновления задачи");
    }
  };

  // Save all detail card changes (including new notes and tasks)
  const saveDetailChanges = async () => {
    if (!showDetail) return;
    const missing: string[] = [];
    if (!detailForm.name.trim()) missing.push("Название");
    if (!detailForm.accountId) missing.push("Компания");
    if (!detailForm.stageId) missing.push("Стадия");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены обязательные поля: " + missing.join(", "));
      return;
    }
    setDetailSaving(true);
    try {
      // Save deal fields (include contactIds to maintain M2M links)
      const res = await fetch(`/api/opportunities/${showDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: detailForm.name,
          amount: detailForm.amount ? Number(detailForm.amount) : null,
          closeDate: detailForm.closeDate ? new Date(detailForm.closeDate).toISOString() : null,
          accountId: detailForm.accountId,
          stageId: detailForm.stageId,
          contactIds: detailContacts.map((c) => c.id),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка сохранения");
      }

      // Save new note if entered
      if (newNote.trim()) {
        const noteRes = await fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "note", content: newNote, entityType: "opportunity", entityId: showDetail.id }),
        });
        if (!noteRes.ok) {
          const err = await noteRes.json();
          throw new Error(err.error || "Ошибка создания заметки");
        }
        setNewNote("");
      }

      // Save new task if entered
      if (newTask.content.trim()) {
        const taskRes = await fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "task",
            content: newTask.content,
            dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null,
            entityType: "opportunity",
            entityId: showDetail.id,
          }),
        });
        if (!taskRes.ok) {
          const err = await taskRes.json();
          throw new Error(err.error || "Ошибка создания задачи");
        }
        setNewTask({ content: "", dueDate: "" });
      }

      // Refresh the detail with fresh data
      const freshRes = await fetch(`/api/opportunities/${showDetail.id}`);
      if (freshRes.ok) {
        const freshData = await freshRes.json();
        setShowDetail(freshData);
        setDetailForm({
          name: freshData.name,
          amount: freshData.amount?.toString() || "",
          closeDate: freshData.closeDate ? freshData.closeDate.slice(0, 10) : "",
          accountId: freshData.accountId,
          stageId: freshData.stage?.id || detailForm.stageId,
        });
        // Re-fetch contacts for the (possibly changed) account
        fetchAccountContacts(freshData.accountId);
      }
      // Refresh activities list
      fetchActivities("opportunity", showDetail.id);
      fetchOpportunities();
      setDetailSaved(true);
      setTimeout(() => setDetailSaved(false), 2000);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Ошибка сохранения изменений");
    } finally {
      setDetailSaving(false);
    }
  };

  const formatMoney = (val: number | null) =>
    val ? new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val) : "—";

  const nextStage = (current: string): string | null => {
    const currentIdx = stages.findIndex((s) => s.name === current);
    if (currentIdx < 0 || currentIdx >= stages.length - 1) return null;
    return stages[currentIdx + 1].name;
  };

  const prevStage = (current: string): string | null => {
    const currentIdx = stages.findIndex((s) => s.name === current);
    if (currentIdx <= 0) return null;
    return stages[currentIdx - 1].name;
  };

  const stageOrder = ["prospecting", "qualification", "proposal", "negotiation", "closed_won", "closed_lost"];

  return (
    <div className="container">
      {errorDialog && <ErrorDialog message={errorDialog} onClose={() => setErrorDialog(null)} />}

      <div className="page-header">
        <h1>Сделки</h1>
        <button className="btn btn-primary" onClick={openCreate}>+ Новая сделка</button>
      </div>

      <div className="search-bar">
        <input placeholder="Поиск по названию..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="">Все стадии</option>
          {stageOrder.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">Все статусы</option>
          <option value="open">Открыта</option>
          <option value="closed">Закрыта</option>
        </select>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="chart-container">
          <h3>Воронка сделок</h3>
          {stageOrder.map((stageName) => {
            const count = opportunities.filter((o) => o.stage.name === stageName).length;
            const maxCount = Math.max(...stageOrder.map((s) => opportunities.filter((o) => o.stage.name === s).length), 1);
            const width = (count / maxCount) * 100;
            return (
              <div key={stageName} style={{ marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 2 }}>
                  <span>{stageName}</span><span>{count}</span>
                </div>
                <div style={{ background: "#eee", borderRadius: 4, height: 20, overflow: "hidden" }}>
                  <div style={{ width: `${width}%`, height: "100%", background: stageName === "closed_won" ? "#2ed573" : stageName === "closed_lost" ? "#ff4757" : "#e94560", borderRadius: 4, transition: "width 0.3s" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {opportunities.slice(0, 5).map((o) => (
            <div key={o.id} className="card" style={{ cursor: "pointer" }} onClick={() => openDetail(o)}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{o.name}</div>
              <div style={{ fontSize: 13, color: "#666" }}>
                {o.account.name} — {formatMoney(o.amount)}
                <span className={`badge badge-${o.stage.name}`} style={{ marginLeft: 8 }}>{o.stage.name}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <table>
        <thead>
          <tr><th>Название</th><th>Компания</th><th>Сумма</th><th>Статус</th><th>Стадия</th><th>Действия</th></tr>
        </thead>
        <tbody>
          {opportunities.map((o) => {
            const ns = nextStage(o.stage.name);
            const ps = prevStage(o.stage.name);
            const isClosed = o.stage.name === "closed_won" || o.stage.name === "closed_lost";
            return (
              <tr key={o.id}>
                <td><span className="link" onClick={() => openDetail(o)}>{o.name}</span></td>
                <td>{o.account.name}</td>
                <td>{formatMoney(o.amount)}</td>
                <td><span className={`badge badge-${o.stage.name}`}>{isClosed ? (o.stage.name === "closed_won" ? "Закрыта (Победа)" : "Закрыта (Проигрыш)") : "Открыта"}</span></td>
                <td><span className={`badge badge-${o.stage.name}`}>{o.stage.name}</span></td>
                <td>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(o)}>✎</button>
                  {" "}
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(o.id)}>✕</button>
                  {" "}
                  {!isClosed && (
                    <>
                      {ps && <button className="btn btn-secondary btn-sm" onClick={() => changeStage(o.id, ps)}>◀</button>}
                      {" "}
                      {ns && <button className={`btn btn-sm ${ns === "closed_won" ? "btn-success" : ns === "closed_lost" ? "btn-danger" : "btn-primary"}`} onClick={() => changeStage(o.id, ns)}>▶ {ns}</button>}
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Create / Edit modal */}
      {(showForm || editingOpp) && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingOpp(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editingOpp ? "Редактировать сделку" : "Новая сделка"}</h2>
            <div className="form-group">
              <label>Название *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Сумма *</label>
                <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Дата закрытия *</label>
                <input type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Компания *</label>
                {!editingOpp && (
                  <label style={{ fontSize: 12, fontWeight: 400, marginBottom: 4, display: "block" }}>
                    <input type="checkbox" checked={useCustomCompany} onChange={(e) => setUseCustomCompany(e.target.checked)} style={{ width: "auto", marginRight: 4 }} />
                    Новая компания
                  </label>
                )}
                {useCustomCompany ? (
                  <input value={form.customCompany} onChange={(e) => setForm({ ...form, customCompany: e.target.value })} placeholder="Название новой компании..." />
                ) : (
                  <select value={form.accountId} onChange={(e) => setForm({ ...form, accountId: e.target.value })}>
                    <option value="">Выберите...</option>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                )}
              </div>
              <div className="form-group">
                <label>Стадия *</label>
                <select value={form.stageId} onChange={(e) => setForm({ ...form, stageId: e.target.value })}>
                  <option value="">Выберите...</option>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={editingOpp ? handleUpdate : handleCreate}>
                {editingOpp ? "Сохранить" : "Создать"}
              </button>
              <button className="btn btn-secondary" onClick={() => { setShowForm(false); setEditingOpp(null); }}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail card — editable with Save button */}
      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ marginBottom: 16 }}>Карточка сделки</h2>

            {/* Editable fields */}
            <div className="form-group">
              <label>Название *</label>
              <input value={detailForm.name} onChange={(e) => setDetailForm({ ...detailForm, name: e.target.value })} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Сумма</label>
                <input type="number" value={detailForm.amount} onChange={(e) => setDetailForm({ ...detailForm, amount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Дата закрытия</label>
                <input type="date" value={detailForm.closeDate} onChange={(e) => setDetailForm({ ...detailForm, closeDate: e.target.value })} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Компания *</label>
                <select
                  value={detailForm.accountId}
                  onChange={(e) => {
                    const newAccountId = e.target.value;
                    setDetailForm({ ...detailForm, accountId: newAccountId });
                    // Auto-load contacts for the selected account
                    if (newAccountId) fetchAccountContacts(newAccountId);
                    else setDetailContacts([]);
                  }}
                >
                  <option value="">Выберите...</option>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Стадия *</label>
                <select value={detailForm.stageId} onChange={(e) => setDetailForm({ ...detailForm, stageId: e.target.value })}>
                  <option value="">Выберите...</option>
                  {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
            </div>

            {/* Contacts — auto-displayed from Contacts tab (read-only) */}
            <div className="form-group">
              <label>Контакты</label>
              <div style={{ border: "1px solid #ddd", borderRadius: 4, padding: 12, background: "#fafafa" }}>
                {detailContacts.length === 0 ? (
                  <span style={{ color: "#999", fontSize: 13 }}>Нет контактов для данной компании</span>
                ) : (
                  detailContacts.map((c) => (
                    <div key={c.id} style={{ fontSize: 14, padding: "4px 0", borderBottom: "1px solid #eee" }}>
                      {c.firstName} {c.lastName}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quick stage change buttons */}
            {!["closed_won", "closed_lost"].includes(showDetail.stage.name) && (
              <div className="quick-actions">
                {prevStage(showDetail.stage.name) && (
                  <button className="btn btn-secondary" onClick={() => changeStage(showDetail.id, prevStage(showDetail.stage.name)!)}>
                    ◀ Назад
                  </button>
                )}
                {nextStage(showDetail.stage.name) && (
                  <button
                    className={`btn ${nextStage(showDetail.stage.name) === "closed_won" ? "btn-success" : nextStage(showDetail.stage.name) === "closed_lost" ? "btn-danger" : "btn-primary"}`}
                    onClick={() => changeStage(showDetail.id, nextStage(showDetail.stage.name)!)}
                  >
                    {nextStage(showDetail.stage.name) === "closed_won" ? "Победа" : nextStage(showDetail.stage.name) === "closed_lost" ? "Проигрыш" : `▶ ${nextStage(showDetail.stage.name)}`}
                  </button>
                )}
              </div>
            )}

            {/* Activities section */}
            <h3 style={{ marginTop: 24, marginBottom: 12 }}>Активности</h3>
            <div style={{ marginBottom: 12 }}>
              <div className="form-group">
                <label>Добавить заметку</label>
                <input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Текст заметки..." />
              </div>
              <div className="form-group">
                <label>Добавить задачу</label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input value={newTask.content} onChange={(e) => setNewTask({ ...newTask, content: e.target.value })} placeholder="Описание задачи..." style={{ flex: 2 }} />
                  <input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} style={{ flex: 1 }} />
                </div>
              </div>
            </div>
            {activities.map((a) => (
              <div key={a.id} className={`activity-item ${a.type === "task" && !a.done && a.dueDate && new Date(a.dueDate) < new Date() ? "task-overdue" : ""}`} style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <button
                  className="btn btn-danger btn-sm"
                  style={{ flexShrink: 0, padding: "2px 8px", fontSize: 14, lineHeight: "20px" }}
                  onClick={() => deleteActivity(a.id)}
                  title="Удалить активность"
                >
                  −
                </button>
                <div style={{ flex: 1 }}>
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
              </div>
            ))}

            {/* Save all changes button */}
            <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #eee" }}>
              <button
                className="btn btn-primary"
                style={{ width: "100%", padding: "12px 0", fontSize: 15 }}
                onClick={saveDetailChanges}
                disabled={detailSaving}
              >
                {detailSaving ? "Сохранение..." : detailSaved ? "✓ Изменения сохранены" : "Сохранить изменения"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}