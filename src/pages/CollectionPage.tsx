import { useEffect, useState } from "react";
import WatchForm from "../components/WatchForm";
import WatchListItem from "../components/WatchListItem";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { useToast } from "../components/Toast";
import { useWatchSearch } from "../hooks/useWatchSearch";
import { getAllWatches, deleteWatch } from "../lib/db";
import { printCards } from "../lib/print";
import type { Watch, CardPreset } from "../types";

interface CollectionPageProps {
    selectedPreset: CardPreset | null;
}

export default function CollectionPage({ selectedPreset }: CollectionPageProps) {
    const [watches, setWatches] = useState<Watch[]>([]);
    const [editingWatch, setEditingWatch] = useState<Watch | undefined>(undefined);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const { query, setQuery, filtered, isFiltering } = useWatchSearch(watches);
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

    const handleDelete = async (id?: number) => {
        if (!id) return;
        if (!confirm("Вы уверены, что хотите удалить эти часы?")) return;

        await deleteWatch(id);
        await loadWatches();
        toast("Часы удалены", "success");
    };

    const handlePrint = (watchesToPrint: Watch[]) => {
        if (!selectedPreset) {
            toast("Выберите размер карточки в Настройках", "error");
            return;
        }
        printCards(watchesToPrint, selectedPreset);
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

    return (
        <div className="collection-container">
            <div className="collection-header">
                <div>
                    <h2>Коллекция ({watches.length})</h2>
                    {isFiltering && (
                        <p className="collection-hint">
                            Найдено {filtered.length} из {watches.length}
                        </p>
                    )}
                </div>
                <div className="collection-header-actions">
                    <button onClick={() => handlePrint(watches)} disabled={watches.length === 0}>
                        Печать всех
                    </button>
                    <button className="btn-primary" onClick={openAddModal}>
                        + Добавить часы
                    </button>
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
                    icon="watch"
                    title="Коллекция пуста"
                    description="Добавьте первые часы — они появятся здесь, а ещё их можно напечатать на карточках для шкатулки."
                    actionLabel="+ Добавить часы"
                    onAction={openAddModal}
                />
            )}

            {!isLoading && watches.length > 0 && filtered.length === 0 && (
                <EmptyState
                    icon="search"
                    title="Ничего не найдено"
                    description={`По запросу «${query.trim()}» совпадений нет.`}
                    actionLabel="Сбросить поиск"
                    onAction={() => setQuery("")}
                />
            )}

            <div className="watches-grid">
                {filtered.map((watch, index) => (
                    <WatchListItem
                        key={watch.id}
                        watch={watch}
                        index={index}
                        expanded={expandedId === watch.id}
                        onToggleSpecs={() => setExpandedId(expandedId === watch.id ? null : watch.id ?? null)}
                        onEdit={() => openEditModal(watch)}
                        onDelete={() => handleDelete(watch.id)}
                        onPrint={() => handlePrint([watch])}
                    />
                ))}
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" onClick={closeModal} aria-label="Закрыть">
                            <Icon name="close" />
                        </button>
                        <WatchForm
                            onSaved={() => {
                                closeModal();
                                loadWatches();
                                toast("Сохранено", "success");
                            }}
                            initialWatch={editingWatch}
                            onCancel={closeModal}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
