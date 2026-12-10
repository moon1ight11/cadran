import { useEffect, useState } from "react";
import { CardPreset } from "../types";
import { getPresets, addPreset, deletePreset } from "../lib/db";

interface PresetManagerProps {
    selectedPreset: CardPreset | null;
    onSelect: (preset: CardPreset) => void;
}

export default function PresetManager({ selectedPreset, onSelect }: PresetManagerProps) {
    const [presets, setPresets] = useState<CardPreset[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [newName, setNewName] = useState("");
    const [newWidth, setNewWidth] = useState("45");
    const [newHeight, setNewHeight] = useState("90");

    const loadPresets = async () => {
        const data = await getPresets();
        setPresets(data);
        // Если ничего не выбрано, выбираем первый по умолчанию
        if (!selectedPreset && data.length > 0) {
            onSelect(data[0]);
        }
    };

    const handleDelete = async () => {
        if (!selectedPreset?.id) return;
        if (selectedPreset.name === "Стандарт 45×90") return alert("Нельзя удалить базовый пресет");
        if (confirm("Удалить этот размер?")) {
            await deletePreset(selectedPreset.id);
            await loadPresets();
            // Сбрасываем выбор на первый доступный
            const remaining = await getPresets();
            if (remaining.length > 0) onSelect(remaining[0]);
        }
    };

    useEffect(() => {
        loadPresets();
    }, []);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim() || !newWidth || !newHeight) return;

        const newPreset: CardPreset = {
            name: newName,
            widthMm: parseFloat(newWidth),
            heightMm: parseFloat(newHeight),
        };

        await addPreset(newPreset);
        setShowForm(false);
        setNewName("");
        await loadPresets();
    };

    return (
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", padding: "12px", border: "1px solid var(--border-color)", borderRadius: "var(--radius-sm)", backgroundColor: "var(--bg-surface)" }}>
            <div>
                <label style={{ marginRight: "8px", fontSize: "14px" }}>Размер карточки:</label>
                <select
                    value={selectedPreset?.id || ""}
                    onChange={(e) => {
                        const found = presets.find((p) => p.id === Number(e.target.value));
                        if (found) onSelect(found);
                    }}
                    style={{ padding: "6px", borderRadius: "4px" }}
                >
                    {presets.map((p) => (
                        <option key={p.id} value={p.id}>
                            {p.name} ({p.widthMm}×{p.heightMm} мм)
                        </option>
                    ))}
                </select>
            </div>

            <button onClick={() => setShowForm(!showForm)} style={{ fontSize: "12px", padding: "6px 10px" }}>
                {showForm ? "Отмена" : "+ Добавить свой размер"}
            </button>
            <button onClick={handleDelete} style={{ fontSize: "12px", padding: "6px 10px", color: "var(--accent-danger)" }}>
                Удалить текущий
            </button>

            {showForm && (
                <form onSubmit={handleAdd} style={{ display: "flex", gap: "8px", alignItems: "center", marginTop: "8px", width: "100%" }}>
                    <input
                        type="text"
                        placeholder="Название (напр. Шкатулка 2)"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        required
                        style={{ padding: "6px", flex: 1 }}
                    />
                    <input
                        type="number"
                        placeholder="Ширина (мм)"
                        value={newWidth}
                        onChange={(e) => setNewWidth(e.target.value)}
                        required
                        style={{ padding: "6px", width: "100px" }}
                    />
                    <span>×</span>
                    <input
                        type="number"
                        placeholder="Высота (мм)"
                        value={newHeight}
                        onChange={(e) => setNewHeight(e.target.value)}
                        required
                        style={{ padding: "6px", width: "100px" }}
                    />
                    <button type="submit" style={{ padding: "6px 12px" }}>Сохранить</button>
                </form>
            )}
        </div>
    );
}