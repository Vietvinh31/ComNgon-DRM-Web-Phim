import { db } from '../packages/database/client';
import { processVideo } from '../apps/video-worker/src/pipeline';
async function main() {
  const movies = await db.movie.findMany({
    where: { demo: true, deletedAt: null },
    include: { episodes: { include: { asset: true } } },
  });
  for (const movie of movies) {
    await db.movie.update({ where: { id: movie.id }, data: { published: false } });
    await db.episode.updateMany({ where: { movieId: movie.id }, data: { published: false } });
    for (const episode of movie.episodes) {
      if (!episode.asset) continue;
      const job = await db.videoProcessingJob.create({
        data: { assetId: episode.asset.id, status: 'CLAIMED', heartbeatAt: new Date() },
      });
      await processVideo(job.id);
    }
    console.log('Re-encrypted with zero clear lead: ' + movie.slug);
  }
}
main().finally(() => db.$disconnect());
