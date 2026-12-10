import { getDb } from "./client";
import { getAllWatches } from "./watches";
import { getWishlist } from "./wishlist";

export async function exportAllData() {
    const watches = await getAllWatches();
    const wishlist = await getWishlist();
    return { version: 1, exportedAt: new Date().toISOString(), watches, wishlist };
}

export async function importAllData(data: any) {
    const db = await getDb();
    await db.execute("DELETE FROM specs");
    await db.execute("DELETE FROM watches");
    await db.execute("DELETE FROM wishlist");
    await db.execute("DELETE FROM sqlite_sequence WHERE name IN ('watches', 'specs', 'wishlist')");

    if (data.watches && Array.isArray(data.watches)) {
        for (const w of data.watches) {
            const result = await db.execute(
                `INSERT INTO watches (brand_ids, country_ids, model, status, year, photo_url) VALUES (?, ?, ?, ?, ?, ?)`,
                [JSON.stringify(w.brandIds), JSON.stringify(w.countryIds), w.model, w.status, w.year, w.photoUrl || ""]
            );
            const newId = result.lastInsertId as number;
            if (w.specs && Array.isArray(w.specs)) {
                for (const s of w.specs) {
                    await db.execute(`INSERT INTO specs (watch_id, spec_key, spec_value, print_order) VALUES (?, ?, ?, ?)`, [newId, s.key, s.value, s.printOrder]);
                }
            }
        }
    }

    if (data.wishlist && Array.isArray(data.wishlist)) {
        for (const item of data.wishlist) {
            await db.execute(
                "INSERT INTO wishlist (title, prices_json, comment, photo_url) VALUES (?, ?, ?, ?)",
                [item.title, JSON.stringify(item.prices || []), item.comment || "", item.photoUrl]
            );
        }
    }
}
