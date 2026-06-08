"use client";

import { useState, useEffect, useCallback } from "react";

interface Opportunity {
  id: string; name: string; amount: number | null; closeDate: string | null; accountId: string;
  account: { id: string; name: string };
  stage: { id: string; name: string; order: number };
}

interface Stage { id: string; name: string; order: number; }
interface Activity { id: string; type: string; content: string; dueDate: string | null; done: boolean; }

export default function OpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [showDetail, setShowDetail] = useState<Opportunity | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [newNote, setNewNote] = useState("");
  const [newTask, setNewTask] = useState({ content: "", dueDate: "" });

  const fetchOpportunities = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (stageFilter) params.set("stage", stageFilter);
    const res = await fetch(`/api/opportunities?${params}`);
    setOpportunities(await res.json());
  }, [search, stageFilter]);

  const fetchStages = async () => {
    const res = await fetch("/api/opportunities");
    const all = await res.json();
    const stageMap = new Map<string, Stage>();
    all.forEach((o: Opportunity) => { if (!stageMap.has(o.stage.id)) stageMap.set(o.stage.id, o.stage); });
    setStages(Array.from(stageMap.values()).sort((a, b) => a.order - b.order));
  };

  useEffect(() => { fetchOpportunities(); fetchStages(); }, [fetchOpportunities]);

  const fetchActivities = async (entityType: string, entityId: string) => {
    const res = await fetch(`/api/activities?entityType=${entityType}&entityId=${entityId}`);
    setActivities(await res.json());
  };

  const openDetail = (o: Opportunity) => {
    setShowDetail(o);
    fetchActivities("opportunity", o.id);
  };

  const changeStage = async (id: string, stageName: string) => {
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
  };

  const addNote = async () => {
    if (!showDetail || !newNote) return;
    await fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "note", content: newNote, entityType: "opportunity", entityId: showDetail.id }) });
    setNewNote(""); fetchActivities("opportunity", showDetail.id);
  };

  const addTask = async () => {
    if (!showDetail || !newTask.content) return;
    await fetch("/api/activities", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "task", content: newTask.content, dueDate: newTask.dueDate ? new Date(newTask.dueDate).toISOString() : null, entityType: "opportunity", entityId: showDetail.id }) });
    setNewTask({ content: "", dueDate: "" }); fetchActivities("opportunity", showDetail.id);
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
      <div className="page-header">
        <h1>Сделки</h1>
      </div>

      <div className="search-bar">
        <input placeholder="Поиск по названию..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="">Все стадии</option>
          {stageOrder.map((s) => <option key={s} value={s}>{s}</option>)}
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
          <tr><th>Название</th><th>Компания</th><th>Сумма</th><th>Стадия</th><th>Действия</th></tr>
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
                <td><span className={`badge badge-${o.stage.name}`}>{o.stage.name}</span></td>
                <td>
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

      {showDetail && (
        <div className="modal-overlay" onClick={() => setShowDetail(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 700 }}>
            <h2>{showDetail.name}</h2>
            <div className="detail-grid">
              <div className="detail-item"><label>Компания</label><span>{showDetail.account.name}</span></div>
              <div className="detail-item"><label>Сумма</label><span>{formatMoney(showDetail.amount)}</span></div>
              <div className="detail-item"><label>Стадия</label><span className={`badge badge-${showDetail.stage.name}`}>{showDetail.stage.name}</span></div>
              <div className="detail-item"><label>Закрытие</label><span>{showDetail.closeDate ? new Date(showDetail.closeDate).toLocaleDateString("ru-RU") : "—"}</span></div>
            </div>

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

            <h3 style={{ marginTop: 24, marginBottom: 12 }}>Активности</h3>
            <div style={{ marginBottom: 12 }}>
              <div className="form-group"><label>Добавить заметку</label><div style={{ display: "flex", gap: 8 }}><input value={newNote} onChange={(e) => setNewNote(e.target.value)} placeholder="Текст..." /><button className="btn btn-primary btn-sm" onClick={addNote}>+</button></div></div>
              <div className="form-group"><label>Добавить задачу</label><div style={{ display: "flex", gap: 8 }}><input value={newTask.content} onChange={(e) => setNewTask({ ...newTask, content: e.target.value })} placeholder="Описание..." /><input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} /><button className="btn btn-primary btn-sm" onClick={addTask}>+</button></div></div>
            </div>
            {activities.map((a: Activity) => (
              <div key={a.id} className={`activity-item ${a.type === "task" && !a.done && a.dueDate && new Date(a.dueDate) < new Date() ? "task-overdue" : ""}`}>
                <div className="activity-type">{a.type === "note" ? "Заметка" : "Задача"}</div>
                <div className="activity-content">{a.content}</div>
                <div className="activity-meta">{a.dueDate && `Срок: ${new Date(a.dueDate).toLocaleDateString("ru-RU")} | `}{a.type === "task" && (a.done ? "✓ Выполнено" : "○ В работе")}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
