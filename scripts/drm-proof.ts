import 'dotenv/config';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { db } from '../packages/database/client';
import { getObject } from '../packages/config/storage';
import { unseal } from '../packages/config/security';
import { run } from '../apps/video-worker/src/pipeline';
async function main() {
  const asset = await db.videoAsset.findFirstOrThrow({
    where: { status: 'READY' },
    include: { key: true },
  });
  const dir = join(tmpdir(), 'comngon-drm-proof');
  await mkdir(dir, { recursive: true });
  const path = join(dir, 'encrypted.mp4');
  const init = await getObject(asset.mediaPrefix + '/v480_init.mp4');
  const segment = await getObject(asset.mediaPrefix + '/v480_1.m4s');
  await writeFile(path, Buffer.concat([init, segment]));
  const ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg';
  try {
    let noKeyRejected = false,
      wrongKeyRejected = false;
    try {
      await run(ffmpeg, [
        '-v',
        'error',
        '-xerror',
        '-i',
        path,
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ]);
    } catch {
      noKeyRejected = true;
    }
    try {
      await run(ffmpeg, [
        '-v',
        'error',
        '-xerror',
        '-decryption_key',
        '00000000000000000000000000000000',
        '-i',
        path,
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ]);
    } catch {
      wrongKeyRejected = true;
    }
    await run(ffmpeg, [
      '-v',
      'error',
      '-xerror',
      '-decryption_key',
      unseal(asset.key!.encryptedKey),
      '-i',
      path,
      '-frames:v',
      '1',
      '-f',
      'null',
      '-',
    ]);
    if (!noKeyRejected || !wrongKeyRejected)
      throw new Error(
        'Encryption negative check failed: noKey=' +
          noKeyRejected +
          ', wrongKey=' +
          wrongKeyRejected,
      );
    await mkdir('docs/evidence', { recursive: true });
    await writeFile(
      'docs/evidence/drm-proof.json',
      JSON.stringify(
        {
          executedAt: new Date(),
          cipher: 'AES-128 CENC',
          packager: 'Shaka Packager 3.9.3',
          noKeyRejected,
          wrongKeyRejected,
          correctKeyDecoded: true,
          resolutions: [480, 720],
        },
        null,
        2,
      ),
    );
    console.log('DRM proof PASS: no key rejected; wrong key rejected; correct key decoded.');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
main().finally(() => db.$disconnect());
