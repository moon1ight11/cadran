import { getDb } from "./client";
import type { CardPreset } from "../../types";

export async function getPresets(): Promise<CardPreset[]> {
    const db = await getDb();
    const rows = await db.select<any[]>("SELECT * FROM presets ORDER BY id ASC");
    return rows.map((row) => ({ id: row.id, name: row.name, widthMm: row.width_mm, heightMm: row.height_mm }));
}

export async function addPreset(preset: CardPreset): Promise<number> {
    const db = await getDb();
    const result = await db.execute(
        "INSERT INTO presets (name, width_mm, height_mm) VALUES (?, ?, ?)",
        [preset.name, preset.widthMm, preset.heightMm]
    );
    return result.lastInsertId as number;
}

export async function deletePreset(id: number): Promise<void> {
    const db = await getDb();
    await db.execute("DELETE FROM presets WHERE id = ?", [id]);
}
