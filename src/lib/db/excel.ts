import * as XLSX from "xlsx";
import { getDb } from "./client";
import { getAllWatches } from "./watches";
import { getWishlist } from "./wishlist";

export async function exportToExcel() {
    const watches = await getAllWatches();
    const wishlist = await getWishlist();

    const watchesData = watches.map(w => ({
        "ID": w.id,
        "Бренды": w.brandIds.join(", "),
        "Страны": w.countryIds.join(", "),
        "Модель": w.model,
        "Статус": w.status === "original" ? "Оригинал" : "Реплика",
        "Год": w.year,
        "Характеристики": w.specs.map(s => `${s.key}: ${s.value}`).join("; "),
        "Фото": w.photoUrl ? "Есть" : ""
    }));

    const wishlistData = wishlist.map(w => ({
        "ID": w.id,
        "Название": w.title,
        "Варианты покупки": w.prices.map(p => `${p.where} - ${p.price}`).join("; "),
        "Комментарий": w.comment,
        "Фото": w.photoUrl ? "Есть" : ""
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(watchesData), "Коллекция");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(wishlistData), "Вишлист");

    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cadran_export_${new Date().toISOString().split('T')[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
}

export async function importFromExcel(file: File) {
    return new Promise<void>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const wb = XLSX.read(data, { type: "array" });
                const db = await getDb();
                await db.execute("DELETE FROM specs");
                await db.execute("DELETE FROM watches");
                await db.execute("DELETE FROM wishlist");
                await db.execute("DELETE FROM sqlite_sequence WHERE name IN ('watches', 'specs', 'wishlist')");

                const wsWatches = wb.Sheets["Коллекция"];
                if (wsWatches) {
                    const rows = XLSX.utils.sheet_to_json<any>(wsWatches);
                    for (const row of rows) {
                        const brandIds = (row["Бренды"] || "").split(",").map((s: string) => s.trim()).filter(Boolean);
                        const countryIds = (row["Страны"] || "").split(",").map((s: string) => s.trim()).filter(Boolean);
                        const status = row["Статус"] === "Оригинал" ? "original" : "replica";

                        const result = await db.execute(
                            `INSERT INTO watches (brand_ids, country_ids, model, status, year, photo_url) VALUES (?, ?, ?, ?, ?, ?)`,
                            [JSON.stringify(brandIds), JSON.stringify(countryIds), row["Модель"] || "", status, row["Год"] || "", ""]
                        );
                        const watchId = result.lastInsertId as number;

                        const specsStr = row["Характеристики"] || "";
                        if (specsStr) {
                            const specsList = specsStr.split(";").map((s: string) => s.trim()).filter(Boolean);
                            for (let i = 0; i < specsList.length; i++) {
                                const [key, ...valueParts] = specsList[i].split(":");
                                await db.execute(
                                    `INSERT INTO specs (watch_id, spec_key, spec_value, print_order) VALUES (?, ?, ?, ?)`,
                                    [watchId, key.trim(), valueParts.join(":").trim(), i]
                                );
                            }
                        }
                    }
                }

                const wsWishlist = wb.Sheets["Вишлист"];
                if (wsWishlist) {
                    const rows = XLSX.utils.sheet_to_json<any>(wsWishlist);
                    for (const row of rows) {
                        const pricesStr = row["Варианты покупки"] || "";
                        const prices = pricesStr.split(";").map((p: string) => {
                            const [where, ...priceParts] = p.split("-");
                            return { where: (where || "").trim(), price: priceParts.join("-").trim() };
                        }).filter((p: any) => p.where || p.price);

                        await db.execute(
                            "INSERT INTO wishlist (title, prices_json, comment, photo_url) VALUES (?, ?, ?, ?)",
                            [row["Название"] || "", JSON.stringify(prices), row["Комментарий"] || "", ""]
                        );
                    }
                }
                resolve();
            } catch (err) {
                reject(err);
            }
        };
        reader.readAsArrayBuffer(file);
    });
}
