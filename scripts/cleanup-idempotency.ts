import "dotenv/config";

import { deleteExpiredIdempotencyRecords } from "../src/data/idempotency";
import { db } from "../src/lib/db";

deleteExpiredIdempotencyRecords()
  .then((deletedRecords) => {
    console.log(JSON.stringify({ ok: true, deletedRecords }));
  })
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "La limpieza de idempotencia falló.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
