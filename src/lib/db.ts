import Database from "@tauri-apps/plugin-sql";
import { Watch } from "../types";

let db: Database | null = null;

export async function getDb(): Promise<Database> {
  if (!db) {
    db = await Database.load("sqlite:cadran.db");

    await db.execute(`
      CREATE TABLE IF NOT EXISTS watches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_id TEXT NOT NULL,
        country_id TEXT NOT NULL,
        model TEXT NOT NULL,
        status TEXT NOT NULL,       -- 'original' | 'replica'
        year TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS specs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        watch_id INTEGER NOT NULL,
        spec_key TEXT NOT NULL,
        spec_value TEXT NOT NULL,
        print_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (watch_id) REFERENCES watches(id) ON DELETE CASCADE
      );
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS presets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        width_mm REAL NOT NULL,
        height_mm REAL NOT NULL
      );
    `);

    const presets = await db.select<{ cnt: number }[]>("SELECT COUNT(*) as cnt FROM presets");
    if (presets[0].cnt === 0) {
      await db.execute(
        "INSERT INTO presets (name, width_mm, height_mm) VALUES (?, ?, ?)",
        ["Стандарт 45×90", 45, 90]
      );
    }
  }
  return db;
}

// 1. Получить все часы из коллекции
export async function getAllWatches(): Promise<Watch[]> {
  const db = await getDb();
  const rows = await db.select<any[]>(`
    SELECT w.*, 
           (SELECT json_group_array(json_object('id', id, 'key', spec_key, 'value', spec_value, 'printOrder', print_order)) 
            FROM specs WHERE watch_id = w.id) as specs_json
    FROM watches w
    ORDER BY w.created_at DESC
  `);

  return rows.map((row) => ({
    id: row.id,
    brandId: row.brand_id,
    countryId: row.country_id,
    model: row.model,
    status: row.status,
    year: row.year,
    specs: row.specs_json ? JSON.parse(row.specs_json) : [],
  }));
}

// 2. Добавить новые часы в коллекцию
export async function addWatch(watch: Watch): Promise<number> {
  const db = await getDb();

  // Вставляем основные данные
  const result = await db.execute(
    `INSERT INTO watches (brand_id, country_id, model, status, year) 
     VALUES (?, ?, ?, ?, ?)`,
    [watch.brandId, watch.countryId, watch.model, watch.status, watch.year]
  );

  const watchId = result.lastInsertId as number;

  // Вставляем характеристики
  for (const spec of watch.specs) {
    if (spec.key.trim() && spec.value.trim()) {
      await db.execute(
        `INSERT INTO specs (watch_id, spec_key, spec_value, print_order) 
         VALUES (?, ?, ?, ?)`,
        [watchId, spec.key, spec.value, spec.printOrder]
      );
    }
  }

  return watchId;
}