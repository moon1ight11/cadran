import type Database from "@tauri-apps/plugin-sql";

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
// Если миграция прерывалась, данные могли остаться в осиротевшей таблице.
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

    // Старые поля "где купить" и "цена" превращаем в массив вариантов.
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

export async function migrate(database: Database) {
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
