import { useState } from "react";
import CollectionPage from "./pages/CollectionPage";
import WishlistPage from "./pages/WishlistPage";
import SettingsPage from "./pages/SettingsPage";
import { ToastProvider } from "./components/Toast";
import { CardPreset } from "./types";
import "./styles/index.css";

function App() {
  const [tab, setTab] = useState<"collection" | "wishlist" | "settings">("collection");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedPreset, setSelectedPreset] = useState<CardPreset | null>(null);

  return (
    <ToastProvider>
      <div className="app">
        <header className="app-header">
          <div className="app-brand">
            <img src="/logo.svg" alt="" className="app-logo" />
            <h1>Cadran</h1>
          </div>

          <nav className="tabs">
            <button className={tab === "collection" ? "active" : ""} onClick={() => setTab("collection")}>
              Коллекция
            </button>
            <button className={tab === "wishlist" ? "active" : ""} onClick={() => setTab("wishlist")}>
              Вишлист
            </button>
            <button className={tab === "settings" ? "active" : ""} onClick={() => setTab("settings")}>
              Настройки
            </button>
          </nav>
        </header>

        <main className="app-main" key={refreshKey}>
          {tab === "collection" && <CollectionPage selectedPreset={selectedPreset} />}
          {tab === "wishlist" && <WishlistPage />}
          {tab === "settings" && (
            <SettingsPage
              selectedPreset={selectedPreset}
              onSelectPreset={setSelectedPreset}
              onDataRestored={() => setRefreshKey((k) => k + 1)}
            />
          )}
        </main>
      </div>
    </ToastProvider>
  );
}

export default App;