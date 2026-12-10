import { useRef, useState } from "react";
import { exportToExcel, importFromExcel } from "../lib/db";
import BackupManager from "../components/BackupManager";
import PresetManager from "../components/PresetManager";
import UpdateChecker from "../components/UpdateChecker";
import { CardPreset } from "../types";
import { PRINT_OPTIONS, loadPrintSettings, savePrintSettings } from "../lib/print";

interface SettingsPageProps {
    selectedPreset: CardPreset | null;
    onSelectPreset: (preset: CardPreset) => void;
    onDataRestored: () => void;
}

export default function SettingsPage({ selectedPreset, onSelectPreset, onDataRestored }: SettingsPageProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [printSettings, setPrintSettings] = useState(loadPrintSettings);

    const handlePerSheetChange = (perSheet: number) => {
        const next = { ...printSettings, perSheet };
        setPrintSettings(next);
        savePrintSettings(next);
    };

    const handleExcelExport = async () => {
        try {
            await exportToExcel();
        } catch (err) {
            alert("Ошибка экспорта в Excel: " + err);
        }
    };

    const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!confirm("Это перезапишет текущие данные. Продолжить?")) {
            if (fileInputRef.current) fileInputRef.current.value = "";
            return;
        }

        try {
            await importFromExcel(file);
            alert("Импорт из Excel завершен!");
            onDataRestored();
        } catch (err) {
            alert("Ошибка импорта: " + err);
        } finally {
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    return (
        <div style={{ maxWidth: "800px", display: "flex", flexDirection: "column", gap: "40px" }}>
            <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>Размеры карточек</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                    Выберите размер, который подходит под вашу шкатулку. Вы можете добавить свои размеры в миллиметрах.
                </p>
                <PresetManager selectedPreset={selectedPreset} onSelect={onSelectPreset} />
            </div>

            <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>Печать на A4</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                    Сколько карточек размещать на одном листе A4. Карточки центрируются по листу, поля — 8 мм.
                </p>
                <label style={{ maxWidth: "260px" }}>
                    Карточек на лист
                    <select
                        value={printSettings.perSheet}
                        onChange={(e) => handlePerSheetChange(Number(e.target.value))}
                    >
                        {PRINT_OPTIONS.map((option) => (
                            <option key={option} value={option}>
                                {option}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>Обновления</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                    Проверка новых версий через релизы GitHub. Установка — вручную, приложение только подскажет.
                </p>
                <UpdateChecker />
            </div>

            <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>Бэкап данных (JSON)</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                    Полный бэкап, включая фотографии (в base64).
                </p>
                <BackupManager onRestored={onDataRestored} />
            </div>

            <div>
                <h2 style={{ fontFamily: "var(--font-display)", fontSize: "20px", marginBottom: "8px" }}>Обмен с Excel</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
                    Выгрузите коллекцию и вишлист в таблицу для печати или анализа. (Фото в Excel не выгружаются).
                </p>
                <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={handleExcelExport} style={{ padding: "8px 16px" }}>
                        Экспорт в Excel
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} style={{ padding: "8px 16px" }}>
                        Импорт из Excel
                    </button>
                    <input type="file" accept=".xlsx" ref={fileInputRef} onChange={handleExcelImport} style={{ display: "none" }} />
                </div>
            </div>
        </div>
    );
}