import { Client } from "pg";
import { readFile } from "node:fs/promises";
const db=new Client({connectionString:process.env.SUPABASE_DATABASE_URL,connectionTimeoutMillis:10000});
async function main() {
try {
  await db.connect();
  await db.query(await readFile("migrations/customer-deletion.sql","utf8"));
  console.log("Customer deletion storage ready. No customer records were deleted.");
} catch {
  console.error("Could not prepare customer deletion storage.");
  process.exitCode=1;
} finally {await db.end();}
}
void main();
