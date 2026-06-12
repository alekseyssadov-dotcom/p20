"use client";

import { useState, useEffect, useCallback } from "react";

interface Opportunity {
  id: string;
  name: string;
  amount: number | null;
  closeDate: string | null;
  lostReason: string | null;
  contractData: string | null;
  accountId: string;
  account: { id: string; name: string; phone: string | null; website: string | null };
  stage: { id: string; name: string; order: number };
  contacts: { id: string; firstName: string; lastName: string }[];
}

interface Stage { id: string; name: string; order: number; }
interface Account { id: string; name: string; }
interface Activity { id: string; type: string; content: string; dueDate: string | null; done: boolean; createdAt: string; }

const STAGE_LABELS: Record<string, string> = {
  prospecting: "Поиск",
  qualification: "Квалификация",
  proposal: "Предложение",
  negotiation: "Переговоры",
  closed_won: "Победа",
  closed_lost: "Проигрыш",
};

const STAGE_COLORS: Record<string, string> = {
  prospecting: "#e3f2fd",
  qualification: "#fff3e0",
  proposal: "#f3e5f5",
  negotiation: "#fff8e1",
  closed_won: "#e8f5e9",
  closed_lost: "#fce4ec",
};

function ErrorDialog({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="error-dialog-overlay" onClick={onClose}>
      <div className="error-dialog" onClick={(e) => e.stopPropagation()}>
        <h3>Ошибка</h3>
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
  const [showDetail, setShowDetail] = useState<Opportunity | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", amount: "", closeDate: "", accountId: "", stageId: "", customCompany: "", contactFirstName: "", contactLastName: "" });
  const [useCustomCompany, setUseCustomCompany] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });

  // Detail card state
  const [detailForm, setDetailForm] = useState({ name: "", amount: "", closeDate: "", accountId: "", stageId: "" });
  const [detailContacts, setDetailContacts] = useState<{ id: string; firstName: string; lastName: string }[]>([]);
  const [detailSaving, setDetailSaving] = useState(false);
  const [detailSaved, setDetailSaved] = useState(false);

  // Lost reason dialog
  const [lostReasonDialog, setLostReasonDialog] = useState<{ oppId: string; fromDetail: boolean } | null>(null);
  const [lostReasonText, setLostReasonText] = useState("");

  // Win dialog
  const [wonDialog, setWonDialog] = useState<{ oppId: string; fromDetail: boolean } | null>(null);
  const [wonContractAmount, setWonContractAmount] = useState("");
  const [wonContractData, setWonContractData] = useState("");

  const fetchOpportunities = useCallback(async () => {
    try {
      const res = await fetch("/api/opportunities");
      if (!res.ok) throw new Error("Failed to fetch");
      setOpportunities(await res.json());
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchStages = useCallback(async () => {
    try {
      const res = await fetch("/api/stages");
      if (!res.ok) throw new Error("Failed to fetch stages");
      setStages(await res.json());
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchAccounts = async () => {
    try {
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Failed to fetch accounts");
      setAccounts(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchActivities = async (entityId: string) => {
    try {
      const res = await fetch(`/api/activities?entityType=opportunity&entityId=${entityId}`);
      if (!res.ok) throw new Error("Failed to fetch activities");
      setActivities(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAccountContacts = async (accountId: string) => {
    try {
      const res = await fetch(`/api/contacts?accountId=${accountId}`);
      if (!res.ok) throw new Error("Failed to fetch contacts");
      const data = await res.json();
      setDetailContacts(data.map((c: any) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName })));
    } catch (e) {
      console.error(e);
      setDetailContacts([]);
    }
  };

  useEffect(() => {
    fetchOpportunities();
    fetchStages();
  }, [fetchOpportunities, fetchStages]);

  // Open detail card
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
    fetchActivities(o.id);
    fetchAccounts();
    fetchAccountContacts(o.accountId);
  };

  // Close detail and refresh
  const closeDetail = () => {
    setShowDetail(null);
    fetchOpportunities();
  };

  // Quick create deal
  const openCreate = () => {
    setShowForm(true);
    setUseCustomCompany(false);
    setForm({ name: "", amount: "", closeDate: "", accountId: "", stageId: "", customCompany: "", contactFirstName: "", contactLastName: "" });
    fetchAccounts();
  };

  const handleCreate = async () => {
    const missing: string[] = [];
    if (!form.name.trim()) missing.push("Название");
    if (!form.stageId) missing.push("Стадия");

    let accountId = form.accountId;
    if (useCustomCompany) {
      if (!form.customCompany.trim()) missing.push("Компания");
    } else {
      if (!accountId) missing.push("Компания");
    }

    if (missing.length > 0) {
      setErrorDialog("Не заполнены: " + missing.join(", "));
      return;
    }

    try {
      if (useCustomCompany) {
        const accRes = await fetch("/api/accounts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: form.customCompany, website: "", phone: "" }),
        });
        if (!accRes.ok) throw new Error("Ошибка создания компании");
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
          contactFirstName: form.contactFirstName || null,
          contactLastName: form.contactLastName || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Ошибка создания");
      }
      setShowForm(false);
      fetchOpportunities();
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка создания сделки");
    }
  };

  // Stage change handler
  const changeStage = async (id: string, stageName: string, options?: { lostReason?: string; contractAmount?: number; contractData?: string }) => {
    try {
      const body: any = { stageName };
      if (options?.lostReason) body.lostReason = options.lostReason;
      if (options?.contractAmount !== undefined) body.contractAmount = options.contractAmount;
      if (options?.contractData) body.contractData = options.contractData;

      const res = await fetch(`/api/opportunities/${id}/stage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const updated = await res.json();
        // Refresh opportunities list
        await fetchOpportunities();
        // If detail is open for this deal, update it
        if (showDetail && showDetail.id === id) {
          setShowDetail(updated);
          setDetailForm({
            name: updated.name,
            amount: updated.amount?.toString() || "",
            closeDate: updated.closeDate ? updated.closeDate.slice(0, 10) : "",
            accountId: updated.accountId,
            stageId: updated.stage?.id || detailForm.stageId,
          });
        }
        return true;
      } else {
        const err = await res.json();
        setErrorDialog(err.error || "Ошибка смены стадии");
        return false;
      }
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка смены стадии");
      return false;
    }
  };

  // Request stage change (handles dialogs)
  const requestStageChange = (oppId: string, targetStage: string) => {
    if (targetStage === "closed_lost") {
      setLostReasonDialog({ oppId, fromDetail: !!showDetail && showDetail.id === oppId });
      setLostReasonText("");
    } else if (targetStage === "closed_won") {
      // Find the opportunity to pre-fill amount
      const opp = opportunities.find((o) => o.id === oppId);
      setWonContractAmount(opp?.amount?.toString() || "");
      setWonContractData("");
      setWonDialog({ oppId, fromDetail: !!showDetail && showDetail.id === oppId });
    } else {
      changeStage(oppId, targetStage);
    }
  };

  // Confirm lost reason
  const confirmLostReason = async () => {
    if (!lostReasonDialog) return;
    if (!lostReasonText.trim()) {
      setErrorDialog("Укажите причину отказа");
      return;
    }
    await changeStage(lostReasonDialog.oppId, "closed_lost", { lostReason: lostReasonText });
    setLostReasonDialog(null);
    setLostReasonText("");
  };

  // Confirm win
  const confirmWon = async () => {
    if (!wonDialog) return;
    if (!wonContractAmount.trim() || Number(wonContractAmount) <= 0) {
      setErrorDialog("Укажите сумму контракта");
      return;
    }
    await changeStage(wonDialog.oppId, "closed_won", {
      contractAmount: Number(wonContractAmount),
      contractData: wonContractData,
    });
    setWonDialog(null);
    setWonContractAmount("");
    setWonContractData("");
  };

  // Add note
  const addNote = async () => {
    if (!showDetail || !newNote.trim()) return;
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "note", content: newNote, entityType: "opportunity", entityId: showDetail.id }),
      });
      if (!res.ok) throw new Error("Ошибка");
      setNewNote("");
      fetchActivities(showDetail.id);
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка создания заметки");
    }
  };

  // Add task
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
      if (!res.ok) throw new Error("Ошибка");
      setNewTask({ content: "", dueDate: "" });
      fetchActivities(showDetail.id);
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка создания задачи");
    }
  };

  // Toggle task done
  const toggleDone = async (a: Activity) => {
    try {
      const res = await fetch(`/api/activities/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ done: !a.done }),
      });
      if (!res.ok) throw new Error("Ошибка");
      if (showDetail) fetchActivities(showDetail.id);
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка обновления");
    }
  };

  // Delete activity
  const deleteActivity = async (activityId: string) => {
    if (!showDetail) return;
    try {
      const res = await fetch(`/api/activities/${activityId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Ошибка");
      fetchActivities(showDetail.id);
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка удаления");
    }
  };

  // Save detail changes
  const saveDetailChanges = async () => {
    if (!showDetail) return;
    const missing: string[] = [];
    if (!detailForm.name.trim()) missing.push("Название");
    if (!detailForm.accountId) missing.push("Компания");
    if (!detailForm.stageId) missing.push("Стадия");
    if (missing.length > 0) {
      setErrorDialog("Не заполнены: " + missing.join(", "));
      return;
    }
    setDetailSaving(true);
    try {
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

      if (newNote.trim()) {
        await fetch("/api/activities", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "note", content: newNote, entityType: "opportunity", entityId: showDetail.id }),
        });
        setNewNote("");
      }

      if (newTask.content.trim()) {
        await fetch("/api/activities", {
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
        setNewTask({ content: "", dueDate: "" });
      }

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
        fetchAccountContacts(freshData.accountId);
      }
      fetchActivities(showDetail.id);
      fetchOpportunities();
      setDetailSaved(true);
      setTimeout(() => setDetailSaved(false), 2000);
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка сохранения");
    } finally {
      setDetailSaving(false);
    }
  };

  // Delete deal
  const handleDelete = async (id: string) => {
    if (!confirm("Удалить сделку?")) return;
    try {
      const res = await fetch(`/api/opportunities/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Ошибка удаления");
      if (showDetail && showDetail.id === id) setShowDetail(null);
      fetchOpportunities();
    } catch (e) {
      setErrorDialog(e instanceof Error ? e.message : "Ошибка удаления");
    }
  };

  const formatMoney = (val: number | null) =>
    val ? new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val) : "—";

  const isClosed = (stageName: string) => stageName === "closed_won" || stageName === "closed_lost";

  // Check if a stage is "negotiation"
  const isNegotiation = (stageName: string) => stageName === "negotiation";

  // Group opportunities by stage
  const groupedByStage = stages.map((stage) => ({
    stage,
    opps: opportunities.filter((o) => o.stage.id === stage.id),
  }));

  return (
    <div className="container">
      {errorDialog && <ErrorDialog message={errorDialog} onClose={() => setErrorDialog(null)} />}

      {/* Lost Reason Dialog */}
      {lostReasonDialog && (
        <div className="modal-overlay" onClick={() => setLostReasonDialog(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h2>Причина отказа</h2>
            <p style={{ fontSize: 14, color: "#666", marginBottom: 16 }}>Укажите причину, по которой сделка проиграна:</p>
            <div className="form-group">
              <label>Причина отказа *</label>
              <textarea
                value={lostReasonText}
                onChange={(e) => setLostReasonText(e.target.value)}
                placeholder="Например: клиент выбрал другого подрядчика..."
                rows={4}
                autoFocus
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-danger" onClick={confirmLostReason}>Закрыть как проигрыш</button>
              <button className="btn btn-secondary" onClick={() => setLostReasonDialog(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Win Dialog */}
      {wonDialog && (
        <div className="modal-overlay" onClick={() => setWonDialog(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
            <h2>🏆 Победа!</h2>
            <p style={{ fontSize: 14, color: "#666", marginBottom: 16 }}>Заполните данные контракта для закрытия сделки:</p>
            <div className="form-group">
              <label>Сумма контракта *</label>
              <input
                type="number"
                value={wonContractAmount}
                onChange={(e) => setWonContractAmount(e.target.value)}
                placeholder="Введите сумму..."
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Данные контракта</label>
              <textarea
                value={wonContractData}
                onChange={(e) => setWonContractData(e.target.value)}
                placeholder="Номер контракта, условия, сроки..."
                rows={3}
              />
            </div>
            <div className="form-actions">
              <button className="btn btn-success" onClick={confirmWon}>Закрыть как победу</button>
              <button className="btn btn-secondary" onClick={() => setWonDialog(null)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Header with quick actions */}
      <div className="page-header">
        <h1>Сделки</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-primary" onClick={openCreate}>+ Новая сделка</button>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="kanban-board">
        {groupedByStage.map(({ stage, opps }) => (
          <div key={stage.id} className="kanban-column">
            <div className="kanban-column-header" style={{ background: STAGE_COLORS[stage.name] || "#f0f0f0" }}>
              <span className="kanban-column-title">{STAGE_LABELS[stage.name] || stage.name}</span>
              <span className="kanban-column-count">{opps.length}</span>
            </div>
            <div className="kanban-column-body">
              {opps.length === 0 && (
                <div style={{ padding: 16, textAlign: "center", color: "#aaa", fontSize: 13 }}>Пусто</div>
              )}
              {opps.map((o) => (
                <div key={o.id} className="kanban-card" onClick={() => openDetail(o)}>
                  <div className="kanban-card-name">{o.name}</div>
                  <div className="kanban-card-amount">{formatMoney(o.amount)}</div>
                  <div className="kanban-card-company">{o.account.name}</div>
                  {o.contacts.length > 0 && (
                    <div className="kanban-card-contacts">
                      {o.contacts.map((c) => `${c.firstName} ${c.lastName}`).join(", ")}
                    </div>
                  )}
                  {o.closeDate && (
                    <div className="kanban-card-date">
                      📅 {new Date(o.closeDate).toLocaleDateString("ru-RU")}
                    </div>
                  )}
                  {/* Stage change buttons */}
                  {!isClosed(o.stage.name) && (
                    <div className="kanban-card-actions" onClick={(e) => e.stopPropagation()}>
                      {stage.order > 1 && stages[stages.findIndex((s) => s.id === stage.id) - 1] && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            const prevStage = stages[stages.findIndex((s) => s.id === stage.id) - 1];
                            if (prevStage) requestStageChange(o.id, prevStage.name);
                          }}
                          title="Назад"
                        >
                          ◀
                        </button>
                      )}
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(o.id)} title="Удалить">✕</button>
                      {/* If current stage is negotiation, show both Победа and Проигрыш */}
                      {isNegotiation(stage.name) ? (
                        <>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => requestStageChange(o.id, "closed_won")}
                            title="Победа"
                          >
                            🏆 Победа
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => requestStageChange(o.id, "closed_lost")}
                            title="Проигрыш"
                          >
                            ✕ Проигрыш
                          </button>
                        </>
                      ) : (
                        /* Normal linear next stage */
                        stages[stages.findIndex((s) => s.id === stage.id) + 1] && (
                          <button
                            className={`btn btn-sm ${
                              stages[stages.findIndex((s) => s.id === stage.id) + 1].name === "closed_won" ? "btn-success"
                              : stages[stages.findIndex((s) => s.id === stage.id) + 1].name === "closed_lost" ? "btn-danger"
                              : "btn-primary"
                            }`}
                            onClick={() => {
                              const nextStage = stages[stages.findIndex((s) => s.id === stage.id) + 1];
                              if (nextStage) requestStageChange(o.id, nextStage.name);
                            }}
                            title="Следующая стадия"
                          >
                            ▶ {STAGE_LABELS[stages[stages.findIndex((s) => s.id === stage.id) + 1].name]}
                          </button>
                        )
                      )}
                    </div>
                  )}
                  {isClosed(o.stage.name) && (
                    <div className="kanban-card-actions" onClick={(e) => e.stopPropagation()}>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(o.id)} title="Удалить">✕</button>
                      {o.lostReason && (
                        <span style={{ fontSize: 11, color: "#999", marginLeft: 4 }}>Причина: {o.lostReason}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Create modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Новая сделка</h2>
            <div className="form-group">
              <label>Название *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Сумма</label>
                <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Дата закрытия</label>
                <input type="date" value={form.closeDate} onChange={(e) => setForm({ ...form, closeDate: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Компания *</label>
                <label style={{ fontSize: 12, fontWeight: 400, marginBottom: 4, display: "block" }}>
                  <input type="checkbox" checked={useCustomCompany} onChange={(e) => setUseCustomCompany(e.target.checked)} style={{ width: "auto", marginRight: 4 }} />
                  Новая компания
                </label>
                {useCustomCompany ? (
                  <input value={form.customCompany} onChange={(e) => setForm({ ...form, customCompany: e.target.value })} placeholder="Название компании..." />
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
                  {stages.map((s) => <option key={s.id} value={s.id}>{STAGE_LABELS[s.name] || s.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Контакт Имя</label>
                <input value={form.contactFirstName} onChange={(e) => setForm({ ...form, contactFirstName: e.target.value })} placeholder="Имя контакта..." />
              </div>
              <div className="form-group">
                <label>Контакт Фамилия</label>
                <input value={form.contactLastName} onChange={(e) => setForm({ ...form, contactLastName: e.target.value })} placeholder="Фамилия контакта..." />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn btn-primary" onClick={handleCreate}>Создать</button>
              <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Отмена</button>
            </div>
          </div>
        </div>
      )}

      {/* Detail card modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={closeDetail}>
          <div className="modal detail-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>Карточка сделки</h2>
              <span className={`badge badge-${showDetail.stage.name}`}>
                {STAGE_LABELS[showDetail.stage.name] || showDetail.stage.name}
              </span>
            </div>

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
                  {stages.map((s) => <option key={s.id} value={s.id}>{STAGE_LABELS[s.name] || s.name}</option>)}
                </select>
              </div>
            </div>

            {/* Contacts */}
            <div className="form-group">
              <label>Контакты</label>
              <div style={{ border: "1px solid #ddd", borderRadius: 4, padding: 12, background: "#fafafa" }}>
                {detailContacts.length === 0 ? (
                  <span style={{ color: "#999", fontSize: 13 }}>Нет контактов</span>
                ) : (
                  detailContacts.map((c) => (
                    <div key={c.id} style={{ fontSize: 14, padding: "4px 0", borderBottom: "1px solid #eee" }}>
                      {c.firstName} {c.lastName}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Contract data display for won deals */}
            {showDetail.stage.name === "closed_won" && (showDetail.amount || showDetail.contractData) && (
              <div style={{ background: "#e8f5e9", borderRadius: 4, padding: 12, marginBottom: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 8, color: "#2e7d32" }}>Данные контракта</div>
                {showDetail.amount && (
                  <div style={{ fontSize: 14, marginBottom: 4 }}>
                    <strong>Сумма контракта:</strong> {formatMoney(showDetail.amount)}
                  </div>
                )}
                {showDetail.contractData && (
                  <div style={{ fontSize: 14 }}>
                    <strong>Данные контракта:</strong> {showDetail.contractData}
                  </div>
                )}
              </div>
            )}

            {/* Lost reason display */}
            {showDetail.stage.name === "closed_lost" && showDetail.lostReason && (
              <div className="form-group">
                <label>Причина отказа</label>
                <div style={{ padding: 12, background: "#fce4ec", borderRadius: 4, fontSize: 14, color: "#c62828" }}>
                  {showDetail.lostReason}
                </div>
              </div>
            )}

            {/* Quick stage change buttons */}
            {!isClosed(showDetail.stage.name) && (
              <div className="quick-actions">
                {(() => {
                  const currentIdx = stages.findIndex((s) => s.id === showDetail.stage.id);
                  const currentStage = stages[currentIdx];
                  const prevStage = currentIdx > 0 ? stages[currentIdx - 1] : null;

                  // If current stage is negotiation, show Победа and Проигрыш
                  if (currentStage && isNegotiation(currentStage.name)) {
                    return (
                      <>
                        {prevStage && !isClosed(prevStage.name) && (
                          <button className="btn btn-secondary" onClick={() => requestStageChange(showDetail.id, prevStage.name)}>
                            ◀ {STAGE_LABELS[prevStage.name]}
                          </button>
                        )}
                        <button
                          className="btn btn-success"
                          onClick={() => requestStageChange(showDetail.id, "closed_won")}
                        >
                          🏆 Победа
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => requestStageChange(showDetail.id, "closed_lost")}
                        >
                          ✕ Проигрыш
                        </button>
                      </>
                    );
                  }

                  // Normal linear navigation for other stages
                  const nextStage = currentIdx < stages.length - 1 ? stages[currentIdx + 1] : null;
                  return (
                    <>
                      {prevStage && !isClosed(prevStage.name) && (
                        <button className="btn btn-secondary" onClick={() => requestStageChange(showDetail.id, prevStage.name)}>
                          ◀ {STAGE_LABELS[prevStage.name]}
                        </button>
                      )}
                      {nextStage && (
                        <button
                          className={`btn ${nextStage.name === "closed_won" ? "btn-success" : nextStage.name === "closed_lost" ? "btn-danger" : "btn-primary"}`}
                          onClick={() => requestStageChange(showDetail.id, nextStage.name)}
                        >
                          {nextStage.name === "closed_won" ? "🏆 Победа" : nextStage.name === "closed_lost" ? "✕ Проигрыш" : `▶ ${STAGE_LABELS[nextStage.name]}`}
                        </button>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* Activities section */}
            <h3 style={{ marginTop: 24, marginBottom: 12 }}>Активности</h3>

            {/* Quick add note */}
            <div className="quick-add-row">
              <input
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Быстрая заметка..."
                onKeyDown={(e) => { if (e.key === "Enter" && newNote.trim()) addNote(); }}
              />
              <button className="btn btn-primary btn-sm" onClick={addNote} disabled={!newNote.trim()}>+</button>
            </div>

            {/* Quick add task */}
            <div className="quick-add-row" style={{ marginTop: 8 }}>
              <input
                value={newTask.content}
                onChange={(e) => setNewTask({ ...newTask, content: e.target.value })}
                placeholder="Новая задача..."
                style={{ flex: 2 }}
                onKeyDown={(e) => { if (e.key === "Enter" && newTask.content.trim()) addTask(); }}
              />
              <input
                type="date"
                value={newTask.dueDate}
                onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                style={{ flex: 1 }}
              />
              <button className="btn btn-primary btn-sm" onClick={addTask} disabled={!newTask.content.trim()}>+</button>
            </div>

            {/* Activities list */}
            <div style={{ marginTop: 16 }}>
              {activities.length === 0 && (
                <div style={{ textAlign: "center", padding: 16, color: "#aaa", fontSize: 13 }}>Нет активностей</div>
              )}
              {activities.map((a) => (
                <div
                  key={a.id}
                  className={`activity-item ${a.type === "task" && !a.done && a.dueDate && new Date(a.dueDate) < new Date() ? "task-overdue" : ""}`}
                  style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                >
                  {a.type === "task" && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 2, flexShrink: 0 }}>
                      <input
                        type="checkbox"
                        checked={a.done}
                        onChange={() => toggleDone(a)}
                        style={{ marginTop: 1 }}
                      />
                      <span style={{ fontSize: 12, color: a.done ? "#c62828" : "#666", fontWeight: a.done ? 600 : 400, whiteSpace: "nowrap" }}>
                        {a.done ? "Задача выполнена" : "Задача"}
                      </span>
                    </div>
                  )}
                  {a.type === "note" && (
                    <span style={{ fontSize: 12, color: "#666", marginTop: 2, flexShrink: 0 }}>📝 Заметка</span>
                  )}
                  <div style={{ flex: 1 }}>
                    <div className="activity-content" style={a.done ? { textDecoration: "line-through", color: "#aaa" } : {}}>
                      {a.content}
                    </div>
                    <div className="activity-meta">
                      {a.dueDate && `Срок: ${new Date(a.dueDate).toLocaleDateString("ru-RU")}`}
                      {a.dueDate && " | "}
                      {new Date(a.createdAt).toLocaleDateString("ru-RU")}
                    </div>
                  </div>
                  <button
                    className="btn btn-danger btn-sm"
                    style={{ flexShrink: 0, padding: "2px 8px", fontSize: 12 }}
                    onClick={() => deleteActivity(a.id)}
                    title="Удалить"
                  >
                    −
                  </button>
                </div>
              ))}
            </div>

            {/* Save all changes button */}
            <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid #eee" }}>
              <button
                className="btn btn-primary"
                style={{ width: "100%", padding: "12px 0", fontSize: 15 }}
                onClick={saveDetailChanges}
                disabled={detailSaving}
              >
                {detailSaving ? "Сохранение..." : detailSaved ? "✓ Сохранено" : "Сохранить изменения"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}