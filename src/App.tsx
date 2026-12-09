import { useState } from "react";
import CollectionPage from "./pages/CollectionPage";
import WishlistPage from "./pages/WishlistPage";
import "./App.css";

function App() {
  const [tab, setTab] = useState<"collection" | "wishlist">("collection");

  return (
    <div className="app">
      <header className="app-header">
        <h1>Cadran</h1>
        <nav className="tabs">
          <button
            className={tab === "collection" ? "active" : ""}
            onClick={() => setTab("collection")}
          >
            Коллекция
          </button>
          <button
            className={tab === "wishlist" ? "active" : ""}
            onClick={() => setTab("wishlist")}
          >
            Вишлист
          </button>
        </nav>
      </header>

      <main className="app-main">
        {tab === "collection" ? <CollectionPage /> : <WishlistPage />}
      </main>
    </div>
  );
}

export default App;