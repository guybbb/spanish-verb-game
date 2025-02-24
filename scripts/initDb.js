import { sql } from "@vercel/postgres";
import dotenv from 'dotenv'
dotenv.config({ path: `.env.local`, override: true });

async function initDatabase() {
  try {
    console.log("🔄 Checking database schema...");

    // Ensure the `progress` table exists
    await sql`
      CREATE TABLE IF NOT EXISTS progress (
        user_id TEXT NOT NULL,
        verb TEXT NOT NULL,
        tense TEXT NOT NULL,
        person TEXT NOT NULL,
        attempts INT DEFAULT 0,
        successes INT DEFAULT 0,
        PRIMARY KEY (user_id, verb, tense, person)
      );
    `;

    // Check existing columns
    const columns = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = 'progress';`;
    const existingColumns = columns.rows.map((row) => row.column_name);

    // Add a last_updated column if missing
    if (!existingColumns.includes("last_updated")) {
      await sql`
        ALTER TABLE progress ADD COLUMN last_updated TIMESTAMP DEFAULT NOW();
      `;
      console.log("✅ Added 'last_updated' column.");
    }

    console.log("✅ Database schema is up to date.");
  } catch (error) {
    console.error("❌ Database initialization error:", error);
    process.exit(1); // Exit with an error code
  }
}


initDatabase().then(() => process.exit(0)); // Exit successfully
