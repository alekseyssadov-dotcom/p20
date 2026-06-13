"use client";

import { useState } from "react";
import { RefreshProvider } from "../components/RefreshContext";
import MainScreen from "./main-screen";
import DashboardPage from "./dashboard/page";

export default function Home() {
  const [screen, setScreen] = useState<"main" | "dashboard">("main");

  return (
    <RefreshProvider>
      <div style={{ position: "relative", minHeight: "100vh" }}>
        {screen === "main" ? <MainScreen /> : <DashboardPage />}
        <button
          className="floating-nav-btn"
          onClick={() => setScreen(screen === "main" ? "dashboard" : "main")}
        >
          {screen === "main" ? "к Dashboard" : "На главный экран"}
        </button>
      </div>
    </RefreshProvider>
  );
}
