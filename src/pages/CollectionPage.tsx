import { useEffect, useMemo, useState } from "react";
import WatchForm from "../components/WatchForm";
import EmptyState from "../components/EmptyState";
import { useToast } from "../components/Toast";
import { getAllWatches, deleteWatch } from "../lib/db";
import { getBrandById, getCountryById } from "../lib/dictionaries";
import { Watch, CardPreset } from "../types";
import { printCards } from "../lib/print";
import "./CollectionPage.css"; // <-- импорт стилей

interface CollectionPageProps {
  selectedPreset: CardPreset | null;
}

export default function CollectionPage({ selectedPreset }: CollectionPageProps) {
  const [watches, setWatches] = useState<Watch[]>([]);
  const [editingWatch, setEditingWatch] = useState<Watch | undefined>(undefined);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const toast = useToast();

  const loadWatches = async () => {
    try {
      const data = await getAllWatches();
      setWatches(data);
    } catch (err) {
      console.error("Ошибка при загрузке:", err);
      toast("Не удалось загрузить коллекцию", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadWatches();
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return watches;

    return watches.filter((w) => {
      const haystack = [
        w.model,
        w.year,
        ...w.brandIds.map((id) => getBrandById(id)?.name ?? id),
        ...w.countryIds.map((id) => getCountryById(id)?.name ?? id),
        ...w.specs.flatMap((s) => [s.key, s.value]),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(needle);
    });
  }, [watches, query]);

  const handleDelete = async (id: number) => {
    if (confirm("Вы уверены, что хотите удалить эти часы?")) {
      await deleteWatch(id);
      await loadWatches();
      toast("Часы удалены", "success");
    }
  };

  const openAddModal = () => {
    setEditingWatch(undefined);
    setIsModalOpen(true);
  };

  const openEditModal = (watch: Watch) => {
    setEditingWatch(watch);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingWatch(undefined);
  };

  const handlePrint = (watchesToPrint: Watch[]) => {
    if (!selectedPreset) {
      alert("Выберите размер карточки в Настройках!");
      return;
    }
    printCards(watchesToPrint, selectedPreset);
  };

  return (
    <div className="collection-container">
      <div className="collection-header">
        <div>
          <h2>Коллекция ({watches.length})</h2>
          {query.trim() && (
            <p className="collection-hint">
              Найдено {filtered.length} из {watches.length}
            </p>
          )}
        </div>
        <div className="collection-header-actions">
          <button onClick={() => handlePrint(watches)} disabled={watches.length === 0}>Печать всех</button>
          <button className="btn-primary" onClick={openAddModal}>+ Добавить часы</button>
        </div>
      </div>

      {watches.length > 0 && (
        <input
          type="search"
          className="search-input"
          placeholder="Поиск по модели, бренду, году или характеристике…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}

      {isLoading && (
        <div className="watches-grid" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="watch-item-card skeleton-card" />
          ))}
        </div>
      )}

      {!isLoading && watches.length === 0 && (
        <EmptyState
          icon="⌚"
          title="Коллекция пуста"
          description="Добавьте первые часы — они появятся здесь, а ещё их можно напечатать на карточках для шкатулки."
          actionLabel="+ Добавить часы"
          onAction={openAddModal}
        />
      )}

      {!isLoading && watches.length > 0 && filtered.length === 0 && (
        <EmptyState
          icon="🔍"
          title="Ничего не найдено"
          description={`По запросу «${query.trim()}» совпадений нет.`}
          actionLabel="Сбросить поиск"
          onAction={() => setQuery("")}
        />
      )}

      <div className="watches-grid">
        {filtered.map((w, index) => (
          <div key={w.id} className="watch-item-card" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
            <div className="watch-image-container">
              {w.photoUrl ? (
                <img src={w.photoUrl} alt={w.model} />
              ) : (
                <span className="no-photo">Нет фото</span>
              )}
            </div>

            <div className="watch-info">
              <div className="watch-title">
                {w.brandIds.map(id => getBrandById(id)?.name || id).join(" × ")} — {w.model}
              </div>
              <div className="watch-meta">
                {w.countryIds.map(id => getCountryById(id)?.name || id).join(", ")} • {w.year || "—"} • {w.status === "original" ? "✓ Оригинал" : "✕ Реплика"}
              </div>

              <div
                className="watch-specs"
                style={{ cursor: "pointer" }}
                onClick={() => setExpandedId(expandedId === w.id ? null : w.id!)}
              >
                {expandedId === w.id ? (
                  // Показываем все
                  w.specs.map((s, i) => (
                    <li key={i}><strong>{s.key}:</strong> {s.value}</li>
                  ))
                ) : (
                  // Показываем первые 3
                  <>
                    {w.specs.slice(0, 3).map((s, i) => (
                      <li key={i}><strong>{s.key}:</strong> {s.value}</li>
                    ))}
                    {w.specs.length > 3 && <li className="more-specs">Показать все ({w.specs.length})</li>}
                  </>
                )}
              </div>

              <div className="watch-actions">
                <button className="btn-icon" onClick={() => openEditModal(w)} title="Редактировать">
                  ✎
                </button>
                <button className="btn-icon btn-danger" onClick={() => handleDelete(w.id!)} title="Удалить">
                  ✕
                </button>
                <button className="btn-icon" onClick={() => handlePrint([w])} title="Печать">⎙</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Модальное окно */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>✕</button>
            <WatchForm
              onSaved={() => { closeModal(); loadWatches(); toast("Сохранено", "success"); }}
              initialWatch={editingWatch}
              onCancel={closeModal}
            />
          </div>
        </div>
      )}
    </div>
  );
}
