import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { authenticator } from 'otplib';
import { db } from '../packages/database/client';
import { seal } from '../packages/config/security';
import { Client, adminClient } from './helpers';
const results: { name: string; passed: boolean }[] = [];
async function check(name: string, run: () => Promise<void>) {
  await run();
  results.push({ name, passed: true });
  console.log('PASS ' + name);
}
async function main() {
  const admin = await adminClient();
  const user = new Client();
  await check('Local user1 and admin aliases accept the requested password', async () => {
    assert.equal(
      (await user.ok('/auth/login', { email: 'user1', password: '123456' })).user.role,
      'USER',
    );
    const pending = new Client('http://localhost:3001');
    const login = await pending.ok('/auth/login', { email: 'admin', password: '123456' });
    assert.equal(login.mfaRequired, true);
    assert.equal((await pending.request('/admin/dashboard')).status, 403);
    assert.equal((await pending.request('/auth/mfa/setup')).status, 400);
    await pending.ok('/auth/logout', {});
  });
  await check('Public registration still rejects six-character passwords', async () => {
    assert.equal(
      (
        await new Client().request('/auth/register', {
          email: randomUUID() + '@example.test',
          name: 'Short password',
          password: '123456',
        })
      ).status,
      400,
    );
  });
  const secret = authenticator.generateSecret();
  const fixture = await db.user.create({
    data: {
      email: randomUUID() + '@example.test',
      name: 'MFA setup test',
      roleName: 'ADMIN',
      passwordHash: await bcrypt.hash('Fixture-password-2026', 12),
      totpPendingSecret: seal(secret),
    },
  });
  await check(
    'QR requires a password session; pending admin remains denied until OTP confirmation',
    async () => {
      assert.equal(
        (await new Client('http://localhost:3001').request('/auth/mfa/setup')).status,
        401,
      );
      const pending = new Client('http://localhost:3001');
      const login = await pending.ok('/auth/login', {
        email: fixture.email,
        password: 'Fixture-password-2026',
      });
      assert.equal(login.mfaEnrollmentRequired, true);
      const qr = await pending.ok('/auth/mfa/setup');
      assert.match(qr.qr, /^data:image\/png;base64,/);
      assert.equal(JSON.stringify(qr).includes(secret), false);
      assert.equal((await pending.request('/admin/dashboard')).status, 403);
      assert.equal((await pending.request('/auth/mfa', { code: 'nototp' })).status, 400);
      await pending.ok('/auth/mfa', { code: authenticator.generate(secret) });
      assert.equal((await pending.request('/admin/dashboard')).status, 200);
      assert.equal((await pending.request('/auth/mfa/setup')).status, 400);
      assert.equal(
        (await pending.request('/auth/mfa', { code: authenticator.generate(secret) })).status,
        401,
      );
      await pending.ok('/auth/logout', {});
    },
  );
  const movies = await admin.ok('/admin/movies');
  const movie = movies.find((m: any) => m.slug === 'chuyen-tau-cuoi');
  const other = movies.find((m: any) => m.slug === 'hen-ngay-nang');
  await check('Three new single-episode movies are locked and playback is denied', async () => {
    for (const slug of ['chuyen-tau-cuoi', 'hen-ngay-nang', 'bi-mat-duoi-bien']) {
      const m = movies.find((x: any) => x.slug === slug);
      assert.equal(m.kind, 'MOVIE');
      assert.equal(m.episodes.length, 1);
      assert.equal((await user.ok('/movies/' + m.id)).access, 'LOCKED');
      assert.equal((await user.request('/playback', { episodeId: m.episodes[0].id })).status, 403);
    }
  });
  await check(
    'DRM proof runs no-key, wrong-key, correct-key checks without disclosing keys',
    async () => {
      assert.equal(
        (await user.request('/admin/drm/proof', { episodeId: movie.episodes[0].id })).status,
        403,
      );
      const proof = await admin.ok('/admin/drm/proof', { episodeId: movie.episodes[0].id });
      assert.equal(proof.passed, true);
      assert.equal(proof.noKeyRejected, true);
      assert.equal(proof.wrongKeyRejected, true);
      assert.equal(proof.correctKeyDecoded, true);
      assert.equal('key' in proof, false);
      assert.equal('encryptedKey' in proof, false);
    },
  );
  await check(
    'Wrong-film code does not consume a redemption; correct scope can redeem it',
    async () => {
      const client = new Client();
      const email = randomUUID() + '@example.test',
        password = 'Fixture-password-2026';
      await client.ok('/auth/register', { email, password, name: 'Scoped code test' });
      await client.ok('/auth/login', { email, password });
      const code = await admin.ok('/admin/activation-codes', { movieId: movie.id });
      assert.equal(
        (await client.request('/activation-codes/redeem', { code: code.code, movieId: other.id }))
          .status,
        400,
      );
      assert.equal((await db.activationCode.findUniqueOrThrow({ where: { id: code.id } })).uses, 0);
      await client.ok('/activation-codes/redeem', { code: code.code, movieId: movie.id });
      assert.equal((await client.ok('/movies/' + movie.id)).access, 'ACTIVE');
    },
  );
  await mkdir('docs/evidence', { recursive: true });
  await writeFile(
    'docs/evidence/demo-usability.json',
    JSON.stringify({ executedAt: new Date(), results }, null, 2),
  );
  await db.user.update({ where: { id: fixture.id }, data: { blocked: true } });
}
main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
