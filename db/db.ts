import { Pool } from "pg";

export const db = new Pool({
  host: "localhost",
  port: 5432,
  user: "cloud",
  password: "cloud123",
  database: "cloud_db",
});
