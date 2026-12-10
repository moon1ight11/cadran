import { useState } from "react";
import CollectionPage from "./pages/CollectionPage";
import WishlistPage from "./pages/WishlistPage";
import SettingsPage from "./pages/SettingsPage";
import { CardPreset } from "./types";
import "./App.css";

function App() {
  const [tab, setTab] = useState<"collection" | "wishlist" | "settings">("collection");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedPreset, setSelectedPreset] = useState<CardPreset | null>(null);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Cadran</h1>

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
  );
}

export default App;