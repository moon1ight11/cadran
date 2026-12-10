import Database from "@tauri-apps/plugin-sql";
import { migrate } from "./migrations";

let db: Database | null = null;

export async function getDb(): Promise<Database> {
    if (!db) {
        db = await Database.load("sqlite:cadran.db");
        await migrate(db);
    }
    return db;
}
