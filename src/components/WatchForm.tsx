import { useState } from "react";
import { brands, countries } from "../lib/dictionaries";
import { addWatch } from "../lib/db";
import { Watch, Spec } from "../types";

interface WatchFormProps {
    onSaved: () => void;
}

export default function WatchForm({ onSaved }: WatchFormProps) {
    const [brandId, setBrandId] = useState("");
    const [countryId, setCountryId] = useState("");
    const [model, setModel] = useState("");
    const [status, setStatus] = useState<"original" | "replica">("original");
    const [year, setYear] = useState("");
    const [specs, setSpecs] = useState<Spec[]>([
        { key: "Циферблат", value: "", printOrder: 0 },
        { key: "Механизм", value: "", printOrder: 1 },
    ]);

    const handleAddSpec = () => {
        setSpecs([...specs, { key: "", value: "", printOrder: specs.length }]);
    };

    const handleSpecChange = (index: number, field: "key" | "value", val: string) => {
        const newSpecs = [...specs];
        newSpecs[index][field] = val;
        setSpecs(newSpecs);
    };

    const handleRemoveSpec = (index: number) => {
        setSpecs(specs.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!brandId || !countryId || !model.trim()) {
            alert("Заполните бренд, страну и модель");
            return;
        }

        const newWatch: Watch = {
            brandId,
            countryId,
            model,
            status,
            year,
            specs,
        };

        try {
            await addWatch(newWatch);
            alert("Часы успешно добавлены!");
            setBrandId("");
            setCountryId("");
            setModel("");
            setStatus("original");
            setYear("");
            setSpecs([
                { key: "Циферблат", value: "", printOrder: 0 },
                { key: "Механизм", value: "", printOrder: 1 },
            ]);
            onSaved();
        } catch (err) {
            console.error(err);
            alert("Ошибка при сохранении: " + err);
        }
    };

    return (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px", maxWidth: "500px" }}>
            <h2>Добавить часы в коллекцию</h2>

            <label>
                Бренд:
                <select value={brandId} onChange={(e) => setBrandId(e.target.value)} required>
                    <option value="">Выберите бренд</option>
                    {brands.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                </select>
            </label>

            <label>
                Страна:
                <select value={countryId} onChange={(e) => setCountryId(e.target.value)} required>
                    <option value="">Выберите страну</option>
                    {countries.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                </select>
            </label>

            <label>
                Модель:
                <input type="text" value={model} onChange={(e) => setModel(e.target.value)} required />
            </label>

            <label>
                Статус:
                <select value={status} onChange={(e) => setStatus(e.target.value as "original" | "replica")}>
                    <option value="original">Оригинал</option>
                    <option value="replica">Реплика</option>
                </select>
            </label>

            <label>
                Год:
                <input type="text" value={year} onChange={(e) => setYear(e.target.value)} placeholder="например, 1980" />
            </label>

            <div>
                <h3>Характеристики</h3>
                {specs.map((spec, index) => (
                    <div key={index} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
                        <input
                            type="text"
                            placeholder="Ключ (например, Циферблат)"
                            value={spec.key}
                            onChange={(e) => handleSpecChange(index, "key", e.target.value)}
                        />
                        <input
                            type="text"
                            placeholder="Значение (например, аналоговый)"
                            value={spec.value}
                            onChange={(e) => handleSpecChange(index, "value", e.target.value)}
                        />
                        <button type="button" onClick={() => handleRemoveSpec(index)}>Удалить</button>
                    </div>
                ))}
                <button type="button" onClick={handleAddSpec}>+ Добавить характеристику</button>
            </div>

            <button type="submit" style={{ marginTop: "12px", padding: "8px" }}>Сохранить в коллекцию</button>
        </form>
    );
}