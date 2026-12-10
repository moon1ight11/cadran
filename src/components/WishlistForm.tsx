import { useState, useEffect } from "react";
import { addWishlistItem, updateWishlistItem } from "../lib/db";
import { WishlistItem, WishlistPrice } from "../types";
import ImageUploader from "./ImageUploader";
import Icon from "./Icon";
import { useToast } from "./Toast";

export default function WishlistForm({ onSaved, initialItem, onCancel }: any) {
    const [title, setTitle] = useState("");
    const [prices, setPrices] = useState<WishlistPrice[]>([{ where: "", price: "" }]);
    const [comment, setComment] = useState("");
    const [photoBase64, setPhotoBase64] = useState("");
    const toast = useToast();

    useEffect(() => {
        if (initialItem) {
            setTitle(initialItem.title);
            setPrices(initialItem.prices.length > 0 ? initialItem.prices : [{ where: "", price: "" }]);
            setComment(initialItem.comment);
            setPhotoBase64(initialItem.photoUrl);
        } else {
            setTitle("");
            setPrices([{ where: "", price: "" }]);
            setComment("");
            setPhotoBase64("");
        }
    }, [initialItem]);

    const handleAddPrice = () => setPrices([...prices, { where: "", price: "" }]);
    const handlePriceChange = (index: number, field: "where" | "price", val: string) => {
        const newPrices = [...prices];
        newPrices[index][field] = val;
        setPrices(newPrices);
    };
    const handleRemovePrice = (index: number) => setPrices(prices.filter((_, i) => i !== index));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return toast("Введите название", "error");

        const itemData: WishlistItem = { title, prices, comment, photoUrl: photoBase64 };
        try {
            if (initialItem?.id) await updateWishlistItem(initialItem.id, itemData);
            else await addWishlistItem(itemData);
            onSaved();
        } catch (err) {
            toast("Ошибка: " + err, "error");
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px" }}>{initialItem ? "Редактировать" : "Добавить в вишлист"}</h2>

            <label>Название: <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required /></label>

            <div>
                <div style={{ fontWeight: "500", marginBottom: "8px", fontSize: "14px" }}>Фото:</div>
                <ImageUploader value={photoBase64} onChange={setPhotoBase64} aspect={1} />
            </div>

            <div>
                <div style={{ fontWeight: "500", marginBottom: "8px", fontSize: "14px" }}>Варианты покупки:</div>
                {prices.map((p, i) => (
                    <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
                        <input type="text" placeholder="Где купить" value={p.where} onChange={(e) => handlePriceChange(i, "where", e.target.value)} style={{ flex: 2 }} />
                        <input type="text" placeholder="Цена" value={p.price} onChange={(e) => handlePriceChange(i, "price", e.target.value)} style={{ flex: 1 }} />
                        <button type="button" onClick={() => handleRemovePrice(i)} style={{ padding: "8px 12px" }} aria-label="Удалить вариант">
                            <Icon name="close" />
                        </button>
                    </div>
                ))}
                <button type="button" onClick={handleAddPrice} style={{ fontSize: "13px", padding: "6px 12px" }}>+ Добавить вариант</button>
            </div>

            <label>Комментарий: <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} /></label>

            <div style={{ display: "flex", gap: "12px", marginTop: "16px" }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>{initialItem ? "Сохранить" : "Добавить"}</button>
                {onCancel && <button type="button" onClick={onCancel} style={{ flex: 1 }}>Отмена</button>}
            </div>
        </form>
    );
}