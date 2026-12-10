import { getDb } from "./client";
import type { Watch } from "../../types";

export async function getAllWatches(): Promise<Watch[]> {
    const db = await getDb();
    const rows = await db.select<any[]>(`
    SELECT w.id, w.brand_ids, w.country_ids, w.model, w.status, w.year, w.photo_url,
           (SELECT json_group_array(json_object('id', id, 'key', spec_key, 'value', spec_value, 'printOrder', print_order))
            FROM specs WHERE watch_id = w.id) as specs_json
    FROM watches w
    ORDER BY w.created_at DESC, w.id DESC
  `);

    return rows.map((row) => ({
        id: row.id,
        brandIds: row.brand_ids ? JSON.parse(row.brand_ids) : [],
        countryIds: row.country_ids ? JSON.parse(row.country_ids) : [],
        model: row.model,
        status: row.status,
        year: row.year,
        specs: row.specs_json ? JSON.parse(row.specs_json) : [],
        photoUrl: row.photo_url || "",
    }));
}

export async function addWatch(watch: Watch): Promise<number> {
    const db = await getDb();
    const result = await db.execute(
        `INSERT INTO watches (brand_ids, country_ids, model, status, year, photo_url) 
     VALUES (?, ?, ?, ?, ?, ?)`,
        [JSON.stringify(watch.brandIds), JSON.stringify(watch.countryIds), watch.model, watch.status, watch.year, watch.photoUrl || ""]
    );
    const watchId = result.lastInsertId as number;

    for (const spec of watch.specs) {
        if (spec.key.trim() || spec.value.trim()) {
            await db.execute(
                `INSERT INTO specs (watch_id, spec_key, spec_value, print_order) VALUES (?, ?, ?, ?)`,
                [watchId, spec.key, spec.value, spec.printOrder]
            );
        }
    }
    return watchId;
}

export async function updateWatch(id: number, watch: Watch): Promise<void> {
    const db = await getDb();
    await db.execute(
        "UPDATE watches SET brand_ids = ?, country_ids = ?, model = ?, status = ?, year = ?, photo_url = ? WHERE id = ?",
        [JSON.stringify(watch.brandIds), JSON.stringify(watch.countryIds), watch.model, watch.status, watch.year, watch.photoUrl || "", id]
    );

    await db.execute("DELETE FROM specs WHERE watch_id = ?", [id]);
    for (const spec of watch.specs) {
        if (spec.key.trim() || spec.value.trim()) {
            await db.execute(
                "INSERT INTO specs (watch_id, spec_key, spec_value, print_order) VALUES (?, ?, ?, ?)",
                [id, spec.key, spec.value, spec.printOrder]
            );
        }
    }
}

export async function deleteWatch(id: number): Promise<void> {
    const db = await getDb();
    await db.execute("DELETE FROM specs WHERE watch_id = ?", [id]);
    await db.execute("DELETE FROM watches WHERE id = ?", [id]);
}
