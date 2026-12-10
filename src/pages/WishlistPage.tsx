import { useEffect, useState } from "react";
import WishlistForm from "../components/WishlistForm";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import { useToast } from "../components/Toast";
import { getWishlist, deleteWishlistItem } from "../lib/db";
import { WishlistItem } from "../types";

export default function WishlistPage() {
    const [items, setItems] = useState<WishlistItem[]>([]);
    const [editingItem, setEditingItem] = useState<WishlistItem | undefined>(undefined);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const toast = useToast();

    const loadItems = async () => {
        try {
            const data = await getWishlist();
            setItems(data);
        } catch (err) {
            console.error("Ошибка при загрузке:", err);
            toast("Не удалось загрузить вишлист", "error");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadItems();
    }, []);

    const handleDelete = async (id: number) => {
        if (confirm("Удалить из вишлиста?")) {
            await deleteWishlistItem(id);
            await loadItems();
            toast("Удалено из вишлиста", "success");
        }
    };

    const openAddModal = () => {
        setEditingItem(undefined);
        setIsModalOpen(true);
    };

    const openEditModal = (item: WishlistItem) => {
        setEditingItem(item);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingItem(undefined);
    };

    return (
        <div className="collection-container">
            <div className="collection-header">
                <h2>Вишлист ({items.length})</h2>
                <button className="btn-primary" onClick={openAddModal}>+ Добавить желание</button>
            </div>

            {isLoading && (
                <div className="watches-grid" aria-hidden="true">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <div key={index} className="watch-item-card skeleton-card" />
                    ))}
                </div>
            )}

            {!isLoading && items.length === 0 && (
                <EmptyState
                    icon="bookmark"
                    title="Вишлист пуст"
                    description="Сохраняйте часы, которые хотите купить: название, фото, где и за сколько."
                    actionLabel="+ Добавить желание"
                    onAction={openAddModal}
                />
            )}

            <div className="watches-grid">
                {items.map((item, index) => (
                    <div key={item.id} className="watch-item-card" style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}>
                        <div className="watch-image-container">
                            {item.photoUrl ? (
                                <img src={item.photoUrl} alt={item.title} />
                            ) : (
                                <span className="no-photo">Нет фото</span>
                            )}
                        </div>

                        <div className="watch-info">
                            <div className="watch-title">{item.title}</div>
                            <div className="watch-meta" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                                {item.prices.map((p, i) => (
                                    <div key={i} style={{ fontSize: "13px" }}>
                                        {p.where} {p.price && `— ${p.price}`}
                                    </div>
                                ))}
                                {item.comment && <div style={{ fontSize: "12px", color: "#666", fontStyle: "italic", marginTop: "4px" }}>{item.comment}</div>}
                            </div>

                            <div className="watch-actions">
                                <button className="btn-icon" onClick={() => openEditModal(item)} title="Редактировать">
                                    <Icon name="edit" />
                                </button>
                                <button className="btn-icon btn-danger" onClick={() => handleDelete(item.id!)} title="Удалить">
                                    <Icon name="trash" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {isModalOpen && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <button className="modal-close" onClick={closeModal} aria-label="Закрыть">
                            <Icon name="close" />
                        </button>
                        <WishlistForm
                            onSaved={() => { closeModal(); loadItems(); toast("Сохранено", "success"); }}
                            initialItem={editingItem}
                            onCancel={closeModal}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}