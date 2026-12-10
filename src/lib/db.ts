import Database from "@tauri-apps/plugin-sql";
import { Watch, WishlistItem, CardPreset } from "../types";
import * as XLSX from "xlsx";

let db: Database | null = null;

async function tableColumns(database: Database, table: string): Promise<string[]> {
  try {
    const rows = await database.select<{ name: string }[]>(`SELECT name FROM pragma_table_info('${table}')`);
    return rows.map((row) => row.name);
  } catch {
    const rows = await database.select<{ name: string }[]>(`PRAGMA table_info('${table}')`);
    return rows.map((row) => row.name);
  }
}

async function tableExists(database: Database, table: string): Promise<boolean> {
  return (await tableColumns(database, table)).length > 0;
}

async function countRows(database: Database, table: string): Promise<number> {
  const rows = await database.select<{ cnt: number }[]>(`SELECT COUNT(*) as cnt FROM ${table}`);
  return rows[0]?.cnt ?? 0;
}

async function addColumnIfMissing(database: Database, table: string, column: string, definition: string) {
  const columns = await tableColumns(database, table);
  if (!columns.includes(column)) {
    await database.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

// Прошлые версии на каждом запуске создавали watches_new и дропали watches.
// Если миграция прервалась, данные могли остаться в осиротевшей таблице.
async function recoverOrphanTable(database: Database) {
  if (!(await tableExists(database, "watches_new"))) return;

  const hasWatches = await tableExists(database, "watches");
  if (!hasWatches || (await countRows(database, "watches")) === 0) {
    if (hasWatches) await database.execute("DROP TABLE watches");
    await database.execute("ALTER TABLE watches_new RENAME TO watches");
  } else {
    await database.execute("DROP TABLE watches_new");
  }
}

async function ensureWatchesTable(database: Database) {
  if (!(await tableExists(database, "watches"))) {
    await database.execute(`
      CREATE TABLE watches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_ids TEXT NOT NULL DEFAULT '[]',
        country_ids TEXT NOT NULL DEFAULT '[]',
        model TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'original',
        year TEXT,
        photo_url TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    return;
  }

  const columns = await tableColumns(database, "watches");
  await addColumnIfMissing(database, "watches", "brand_ids", "TEXT");
  await addColumnIfMissing(database, "watches", "country_ids", "TEXT");
  await addColumnIfMissing(database, "watches", "photo_url", "TEXT");
  await addColumnIfMissing(database, "watches", "created_at", "TEXT");

  // Переносим данные из одиночных колонок старой схемы, ничего не удаляя.
  if (columns.includes("brand_id")) {
    await database.execute("UPDATE watches SET brand_ids = json_array(brand_id) WHERE brand_ids IS NULL AND brand_id IS NOT NULL");
  }
  if (columns.includes("country_id")) {
    await database.execute("UPDATE watches SET country_ids = json_array(country_id) WHERE country_ids IS NULL AND country_id IS NOT NULL");
  }

  await database.execute("UPDATE watches SET brand_ids = '[]' WHERE brand_ids IS NULL OR brand_ids = ''");
  await database.execute("UPDATE watches SET country_ids = '[]' WHERE country_ids IS NULL OR country_ids = ''");
  await database.execute("UPDATE watches SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL");
}

async function ensureWishlistTable(database: Database) {
  if (!(await tableExists(database, "wishlist"))) {
    await database.execute(`
      CREATE TABLE wishlist (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        prices_json TEXT NOT NULL DEFAULT '[]',
        comment TEXT,
        photo_url TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    return;
  }

  const columns = await tableColumns(database, "wishlist");
  await addColumnIfMissing(database, "wishlist", "prices_json", "TEXT");
  await addColumnIfMissing(database, "wishlist", "comment", "TEXT");
  await addColumnIfMissing(database, "wishlist", "photo_url", "TEXT");
  await addColumnIfMissing(database, "wishlist", "created_at", "TEXT");

  // Старое поле "где купить / цена" превращаем в массив вариантов.
  if (columns.includes("where_to_buy") || columns.includes("price")) {
    const whereExpr = columns.includes("where_to_buy") ? "COALESCE(where_to_buy, '')" : "''";
    const priceExpr = columns.includes("price") ? "COALESCE(price, '')" : "''";
    await database.execute(
      `UPDATE wishlist SET prices_json = json_array(json_object('where', ${whereExpr}, 'price', ${priceExpr})) WHERE prices_json IS NULL`
    );
  }

  await database.execute("UPDATE wishlist SET prices_json = '[]' WHERE prices_json IS NULL OR prices_json = ''");
  await database.execute("UPDATE wishlist SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL");
}

async function migrate(database: Database) {
  await recoverOrphanTable(database);
  await ensureWatchesTable(database);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS specs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      watch_id INTEGER NOT NULL,
      spec_key TEXT NOT NULL,
      spec_value TEXT NOT NULL,
      print_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE CASCADE
    );
  `);

  await database.execute(`
    CREATE TABLE IF NOT EXISTS presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      width_mm REAL NOT NULL,
      height_mm REAL NOT NULL
    );
  `);

  await ensureWishlistTable(database);

  const presets = await database.select<{ cnt: number }[]>("SELECT COUNT(*) as cnt FROM presets");
  if (!presets[0] || presets[0].cnt === 0) {
    await database.execute("INSERT INTO presets (name, width_mm, height_mm) VALUES (?, ?, ?)", ["Стандарт 45×90", 45, 90]);
  }
}

export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:cadran.db");
    await migrate(db);
  }
  return db;
}

// --- КОЛЛЕКЦИЯ ---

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

// --- ВИШЛИСТ ---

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

// --- ПРЕСЕТЫ И БЭКАП ---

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

// --- EXCEL ---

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