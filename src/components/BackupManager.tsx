import { useRef } from "react";
import { exportAllData, importAllData } from "../lib/db";

interface BackupManagerProps {
    onRestored: () => void;
}

export default function BackupManager({ onRestored }: BackupManagerProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleExport = async () => {
        try {
            const data = await exportAllData();
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);

            const a = document.createElement("a");
            a.href = url;
            a.download = `cadran_backup_${new Date().toISOString().split('T')[0]}.json`;
            a.click();

            URL.revokeObjectURL(url);
        } catch (err) {
            alert("Ошибка экспорта: " + err);
        }
    };

    const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!confirm("ВНИМАНИЕ! Это перезапишет текущую коллекцию и вишлист. Вы уверены?")) {
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        try {
            const text = await file.text();
            const data = JSON.parse(text);

            if (!data.version || (!data.watches && !data.wishlist)) {
                throw new Error("Неверный формат файла");
            }

            await importAllData(data);
            alert("Данные успешно восстановлены!");
            onRestored();
        } catch (err) {
            alert("Ошибка импорта: " + err);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    return (
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button onClick={handleExport} style={{ padding: "6px 12px", cursor: "pointer" }}>
                Скачать бэкап
            </button>

            <button onClick={() => fileInputRef.current?.click()} style={{ padding: "6px 12px", cursor: "pointer" }}>
                Загрузить бэкап
            </button>

            <input
                type="file"
                accept=".json"
                ref={fileInputRef}
                onChange={handleImport}
                style={{ display: "none" }}
            />
        </div>
    );
}