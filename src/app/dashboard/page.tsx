"use client";

import { useState, useEffect } from "react";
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

interface DashboardData {
  totalLeads: number;
  leadsBySource: { source: string; count: number }[];
  leadsByStatus: { status: string; count: number }[];
  pipelineValue: number;
  opportunitiesByStage: { name: string; count: number }[];
  wonLostRatio: number;
  conversionRate: number;
  overdueTasks: number;
}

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

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);

  const fetchData = async () => {
    const res = await fetch("/api/dashboard");
    setData(await res.json());
  };

  useEffect(() => { fetchData(); }, []);

  if (!data) return <div className="container"><p>Загрузка...</p></div>;

  const formatMoney = (val: number) =>
    new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(val);

  const sourceChartData = {
    labels: data.leadsBySource.map((d) => d.source),
    datasets: [{ data: data.leadsBySource.map((d) => d.count), backgroundColor: data.leadsBySource.map((d) => sourceColors[d.source] || "#999") }],
  };

  const statusChartData = {
    labels: data.leadsByStatus.map((d) => d.status),
    datasets: [{ data: data.leadsByStatus.map((d) => d.count), backgroundColor: data.leadsByStatus.map((d) => statusColors[d.status] || "#999") }],
  };

  const stageChartData = {
    labels: data.opportunitiesByStage.map((d) => d.name),
    datasets: [{ data: data.opportunitiesByStage.map((d) => d.count), backgroundColor: data.opportunitiesByStage.map((d) => stageColors[d.name] || "#999") }],
  };

  return (
    <div className="container" style={{ paddingTop: 32 }}>
      <div className="page-header">
        <h1>Dashboard</h1>
        <button className="btn btn-secondary" onClick={fetchData}>Обновить</button>
      </div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <div className="kpi-card">
          <div className="kpi-label">Всего лидов</div>
          <div className="kpi-value">{data.totalLeads}</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pipeline Value</div>
          <div className="kpi-value">{formatMoney(data.pipelineValue)}</div>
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
        <div className="kpi-card">
          <div className="kpi-label">Просроченные задачи</div>
          <div className="kpi-value" style={{ color: data.overdueTasks > 0 ? "#ff4757" : "#1a1a2e" }}>
            {data.overdueTasks}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Активных стадий</div>
          <div className="kpi-value">{data.opportunitiesByStage.filter((s) => !["closed_won", "closed_lost"].includes(s.name)).reduce((a, b) => a + b.count, 0)}</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="chart-container">
          <h3>Лиды по источникам</h3>
          <div style={{ maxWidth: 300, margin: "0 auto" }}>
            <Pie data={sourceChartData} options={{ plugins: { legend: { position: "bottom" } } }} />
          </div>
        </div>
        <div className="chart-container">
          <h3>Лиды по статусам</h3>
          <Bar data={statusChartData} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }} />
        </div>
      </div>

      <div className="chart-container">
        <h3>Воронка сделок по стадиям</h3>
        <Bar
          data={stageChartData}
          options={{
            indexAxis: "y",
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
          }}
        />
      </div>
    </div>
  );
}
