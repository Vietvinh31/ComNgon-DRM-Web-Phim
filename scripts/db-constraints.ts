import { db } from '../packages/database/client';
async function main() {
  await db.$executeRawUnsafe(
    'CREATE UNIQUE INDEX IF NOT EXISTS access_request_pending_unique ON "AccessRequest" ("userId", "movieId") WHERE status = \'PENDING\'',
  );
  console.log('Partial unique index for pending requests installed.');
}
main().finally(() => db.$disconnect());
