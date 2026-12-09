import { useEffect, useState } from "react";
import WatchForm from "../components/WatchForm";
import { getAllWatches } from "../lib/db";
import { getBrandById, getCountryById } from "../lib/dictionaries";
import { Watch } from "../types";

export default function CollectionPage() {
    const [watches, setWatches] = useState<Watch[]>([]);

    const loadWatches = async () => {
        try {
            const data = await getAllWatches();
            setWatches(data);
        } catch (err) {
            console.error("Ошибка при загрузке:", err);
        }
    };

    useEffect(() => {
        loadWatches();
    }, []);

    return (
        <div style={{ display: "flex", gap: "40px" }}>
            <div style={{ flex: 1 }}>
                <WatchForm onSaved={loadWatches} />
            </div>

            <div style={{ flex: 1 }}>
                <h2>Сохраненные часы ({watches.length})</h2>
                {watches.length === 0 && <p>Пока ничего нет.</p>}
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {watches.map((w) => (
                        <div key={w.id} style={{ border: "1px solid #333", padding: "12px", borderRadius: "8px" }}>
                            <div style={{ fontWeight: "bold", fontSize: "16px" }}>
                                {getBrandById(w.brandId)?.name || w.brandId} - {w.model}
                            </div>
                            <div style={{ color: "#888", fontSize: "13px" }}>
                                {getCountryById(w.countryId)?.name || w.countryId} • {w.year || "год не указан"} • {w.status === "original" ? "✅ Оригинал" : "❌ Реплика"}
                            </div>
                            <ul style={{ marginTop: "8px", paddingLeft: "16px", fontSize: "13px" }}>
                                {w.specs.map((s, i) => (
                                    <li key={i}><strong>{s.key}:</strong> {s.value}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}