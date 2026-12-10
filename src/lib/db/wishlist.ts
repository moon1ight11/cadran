import { getDb } from "./client";
import type { WishlistItem } from "../../types";

export async function getWishlist(): Promise<WishlistItem[]> {
    const db = await getDb();
    const rows = await db.select<any[]>("SELECT * FROM wishlist ORDER BY created_at DESC");
    return rows.map((row) => ({
        id: row.id,
        title: row.title,
        prices: row.prices_json ? JSON.parse(row.prices_json) : [],
        comment: row.comment || "",
        photoUrl: row.photo_url || "",
    }));
}

export async function addWishlistItem(item: WishlistItem): Promise<number> {
    const db = await getDb();
    const result = await db.execute(
        "INSERT INTO wishlist (title, prices_json, comment, photo_url) VALUES (?, ?, ?, ?)",
        [item.title, JSON.stringify(item.prices), item.comment, item.photoUrl]
    );
    return result.lastInsertId as number;
}

export async function updateWishlistItem(id: number, item: WishlistItem): Promise<void> {
    const db = await getDb();
    await db.execute(
        "UPDATE wishlist SET title = ?, prices_json = ?, comment = ?, photo_url = ? WHERE id = ?",
        [item.title, JSON.stringify(item.prices), item.comment, item.photoUrl, id]
    );
}

export async function deleteWishlistItem(id: number): Promise<void> {
    const db = await getDb();
    await db.execute("DELETE FROM wishlist WHERE id = ?", [id]);
}
