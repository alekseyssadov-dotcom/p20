"use client";

import { useState, useEffect, useCallback } from "react";
import { useRefresh } from "../../components/RefreshContext";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Pie, Bar } from "react-chartjs-2";

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

/* ── TypeScript contracts for server data ── */

interface LeadsByGroup {
  source: string;
  count: number;
}

interface StatusByGroup {
  status: string;
  count: number;
}

interface StageByGroup {
  name: string;
  count: number;
  totalAmount: number;
}

interface RecentLead {
  id: string;
  name: string;
  companyName: string | null;
  source: string;
  status: string;
  createdAt: string;
}

interface OverdueTask {
  id: string;
  content: string;
  dueDate: string | null;
  entityType: string;
  entityId: string;
}

interface StuckDeal {
  id: string;
  name: string;
  stageName: string;
  accountName: string;
  daysSinceActivity: number;
}

interface DashboardData {
  totalLeads: number;
  openDealsCount: number;
  openDealsSum: number;
  overdueTasksCount: number;
  pipelineValue: number;
  wonLostRatio: number;
  conversionRate: number;
  leadsBySource: LeadsByGroup[];
  leadsByStatus: StatusByGroup[];
  opportunitiesByStage: StageByGroup[];
  recentLeads: RecentLead[];
  overdueTasksList: OverdueTask[];
  stuckDeals: StuckDeal[];
}

/* ── Labels & Colors ── */

const statusLabels: Record<string, string> = {
  new: "Новый", contacted: "Связались", qualified: "Квалифицирован",
  disqualified: "Дисквалифицирован", converted: "Сконвертирован",
};

const sourceLabels: Record<string, string> = {
  site: "Сайт", email: "Email", phone: "Телефон",
  referral: "Рекомендация", manual: "Вручную",
};

const stageLabels: Record<string, string> = {
  prospecting: "Поиск", qualification: "Квалификация", proposal: "Предложение",
  negotiation: "Переговоры", closed_won: "Победа", closed_lost: "Проигрыш",
};

const statusColors: Record<string, string> = {
  new: "#1565c0", contacted: "#e65100", qualified: "#2e7d32",
  disqualified: "#c62828", converted: "#283593",
};

const sourceColors: Record<string, string> = {
  site: "#1565c0", email: "#7b1fa2", phone: "#e65100",
  referral: "#2e7d32", manual: "#546e7a",
};

const stageColors: Record<string, string> = {
  prospecting: "#1565c0", qualification: "#e65100", proposal: "#7b1fa2",
  negotiation: "#f9a825", closed_won: "#2e7d32", closed_lost: "#c62828",
};

/* ── Chart components (receive numbers via props) ── */

function LeadsByStatusChart({ data }: { data: StatusByGroup[] }) {
  const chartData = {
    labels: data.map((d) => statusLabels[d.status] || d.status),
    datasets: [{
      label: "Лиды",
      data: data.map((d) => d.count),
      backgroundColor: data.map((d) => statusColors[d.status] || "#999"),
      borderRadius: 4,
    }],
  };
  return (
    <Bar
      data={chartData}
      options={{
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
      }}
    />
  );
}

function DealsByStageChart({ data }: { data: StageByGroup[] }) {
  const chartData = {
    labels: data.map((d) => stageLabels[d.name] || d.name),
    datasets: [{
      label: "Сделки",
      data: data.map((d) => d.count),
      backgroundColor: data.map((d) => stageColors[d.name] || "#999"),
      borderRadius: 4,
    }],
  };
  return (
    <Bar
      data={chartData}
      options={{
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
      }}
    />
  );
}

function LeadsBySourceChart({ data }: { data: LeadsByGroup[] }) {
  const chartData = {
    labels: data.map((d) => sourceLabels[d.source] || d.source),
    datasets: [{
      data: data.map((d) => d.count),
      backgroundColor: data.map((d) => sourceColors[d.source] || "#999"),
    }],
  };
  return (
    <div style={{ maxWidth: 320, margin: "0 auto" }}>
      <Pie
        data={chartData}
        options={{
          plugins: {
            legend: { position: "bottom", labels: { padding: 16, usePointStyle: true } },
          },
        }}
      />
    </div>
  );
}

/* ── Helpers ── */

const formatMoney = (val: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val);

const formatDate = (d: string) => new Date(d).toLocaleDateString("ru-RU");

/* ── Main Dashboard component ── */

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const { refreshKey, registerDashboardRefetch } = useRefresh();

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (res.ok) setData(await res.json());
    } catch { /* ignore */ }
  }, []);

  // Register fetchData so external mutations (lead create/edit) can trigger it
  useEffect(() => {
    registerDashboardRefetch(fetchData);
  }, [fetchData, registerDashboardRefetch]);

  // Also refetch when refreshKey changes (fallback) or on mount
  useEffect(() => { fetchData(); }, [fetchData, refreshKey]);

  if (!data) return <div className="container"><p style={{ padding: 32 }}>Загрузка...</p></div>;

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 80 }}>
      {/* Header */}
      <div className="page-header">
        <h1>Dashboard</h1>
        <button className="btn btn-secondary" onClick={fetchData}>↻ Обновить</button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-label">Всего лидов</div>
          <div className="kpi-value">{data.totalLeads}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Открытых сделок</div>
          <div className="kpi-value">{data.openDealsCount}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Сумма открытых сделок</div>
          <div className="kpi-value">{formatMoney(data.openDealsSum)}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Просроченные задачи</div>
          <div className="kpi-value" style={{ color: data.overdueTasksCount > 0 ? "#ff4757" : "#1a1a2e" }}>
            {data.overdueTasksCount}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Конверсия лидов</div>
          <div className="kpi-value">{data.conversionRate}%</div>
          <div className="kpi-sub">сконвертировано в клиентов</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Win Rate</div>
          <div className="kpi-value">{data.wonLostRatio}%</div>
          <div className="kpi-sub">выигранных сделок</div>
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="chart-container">
          <h3>Сделки по стадиям воронки</h3>
          <DealsByStageChart data={data.opportunitiesByStage} />
        </div>
        <div className="chart-container">
          <h3>Лиды по статусам</h3>
          <LeadsByStatusChart data={data.leadsByStatus} />
        </div>
      </div>

      {/* ── Summary: Lead statuses ── */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="chart-container">
          <h3>Summary: Статусы лидов</h3>
          <table style={{ marginBottom: 0 }}>
            <thead>
              <tr>
                <th>Статус</th>
                <th>Кол-во</th>
                <th>Доля</th>
              </tr>
            </thead>
            <tbody>
              {data.leadsByStatus.map((s) => (
                <tr key={s.status}>
                  <td><span className={`badge badge-${s.status}`}>{statusLabels[s.status]}</span></td>
                  <td>{s.count}</td>
                  <td>{data.totalLeads > 0 ? Math.round((s.count / data.totalLeads) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ── Summary: Lead sources ── */}
        <div className="chart-container">
          <h3>Summary: Источники лидов</h3>
          <table style={{ marginBottom: 0 }}>
            <thead>
              <tr>
                <th>Источник</th>
                <th>Кол-во</th>
                <th>Доля</th>
              </tr>
            </thead>
            <tbody>
              {data.leadsBySource.map((s) => (
                <tr key={s.source}>
                  <td><span className={`badge badge-${s.source}`}>{sourceLabels[s.source]}</span></td>
                  <td>{s.count}</td>
                  <td>{data.totalLeads > 0 ? Math.round((s.count / data.totalLeads) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 16 }}>
            <LeadsBySourceChart data={data.leadsBySource} />
          </div>
        </div>
      </div>

      {/* ── Working Lists ── */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* Recent Leads */}
        <div className="chart-container">
          <h3>Recent Leads (последние)</h3>
          {data.recentLeads.length === 0 ? (
            <div className="empty-state">Нет лидов</div>
          ) : (
            <table style={{ marginBottom: 0 }}>
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Компания</th>
                  <th>Источник</th>
                  <th>Статус</th>
                  <th>Дата</th>
                </tr>
              </thead>
              <tbody>
                {data.recentLeads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.name}</td>
                    <td>{lead.companyName || "—"}</td>
                    <td><span className={`badge badge-${lead.source}`}>{lead.source}</span></td>
                    <td><span className={`badge badge-${lead.status}`}>{statusLabels[lead.status] || lead.status}</span></td>
                    <td>{formatDate(lead.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Overdue Tasks */}
        <div className="chart-container">
          <h3 style={{ color: data.overdueTasksList.length > 0 ? "#ff4757" : undefined }}>
            Overdue Tasks (просроченные)
          </h3>
          {data.overdueTasksList.length === 0 ? (
            <div className="empty-state">Нет просроченных задач 🎉</div>
          ) : (
            <div>
              {data.overdueTasksList.map((task) => (
                <div key={task.id} className="activity-item task-overdue" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 14 }}>{task.content}</div>
                    <div style={{ fontSize: 12, color: "#999", marginTop: 2 }}>
                      {task.entityType === "opportunity" ? "Сделка" : task.entityType === "lead" ? "Лид" : task.entityType} · Срок: {task.dueDate ? formatDate(task.dueDate) : "—"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Stuck Deals (optional) ── */}
      {data.stuckDeals.length > 0 && (
        <div className="chart-container" style={{ marginBottom: 24 }}>
          <h3 style={{ color: "#e65100" }}>⚠ Stuck Deals (без активности {'>'}14 дней)</h3>
          <table style={{ marginBottom: 0 }}>
            <thead>
              <tr>
                <th>Сделка</th>
                <th>Компания</th>
                <th>Стадия</th>
                <th>Дней без активности</th>
              </tr>
            </thead>
            <tbody>
              {data.stuckDeals.map((deal) => (
                <tr key={deal.id}>
                  <td>{deal.name}</td>
                  <td>{deal.accountName}</td>
                  <td><span className={`badge badge-${deal.stageName}`}>{stageLabels[deal.stageName] || deal.stageName}</span></td>
                  <td style={{ color: "#e65100", fontWeight: 600 }}>{deal.daysSinceActivity} дн.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}