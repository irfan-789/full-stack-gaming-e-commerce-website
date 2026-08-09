require("dotenv").config({ path: ".env.local" });

const { Pool } = require("pg");

const connectionUrl = new URL(process.env.DATABASE_URL);
const database = connectionUrl.pathname.slice(1);

if (!database) {
  throw new Error("DATABASE_URL must include a database name");
}

connectionUrl.pathname = "/postgres";
const pool = new Pool({ connectionString: connectionUrl.toString() });

async function main() {
  const result = await pool.query("SELECT 1 FROM pg_database WHERE datname = $1", [database]);
  if (!result.rowCount) {
    await pool.query(`CREATE DATABASE "${database.replaceAll('"', '""')}"`);
    console.log(`Created database ${database}`);
  } else {
    console.log(`Database ${database} already exists`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
