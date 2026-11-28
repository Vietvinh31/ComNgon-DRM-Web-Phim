import { Body, Controller, Get, Param, Post, Query, Req, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { db } from '../../../packages/database/client';
import { accessState } from '../../../packages/config/security';
import { authenticate, AuthRequest, optionalAuth, parse } from './context';
const include = {
  genres: { include: { genre: true } },
  episodes: {
    select: {
      id: true,
      title: true,
      number: true,
      seasonId: true,
      published: true,
      asset: { select: { duration: true, status: true } },
    },
  },
  seasons: true,
} as const;
async function viewCounts() {
  const rows = await db.$queryRaw<{ movieId: string; views: bigint }[]>`
    SELECT e."movieId", COUNT(p.id) AS views
    FROM "Episode" e JOIN "PlaybackSession" p ON p."episodeId" = e.id
    WHERE p.preview = false GROUP BY e."movieId"`;
  return new Map(rows.map((r) => [r.movieId, Number(r.views)]));
}
async function decorate(movies: any[], userId?: string) {
  const views = await viewCounts();
  const ids = movies.map((m) => m.id);
  const [rights, requests, favorites] = userId
    ? await Promise.all([
        db.entitlement.findMany({ where: { userId, movieId: { in: ids } } }),
        db.accessRequest.findMany({
          where: { userId, movieId: { in: ids } },
          orderBy: { createdAt: 'desc' },
        }),
        db.favorite.findMany({ where: { userId, movieId: { in: ids } } }),
      ])
    : [[], [], []];
  return movies.map((m) => {
    const e = rights.find((e) => e.movieId === m.id);
    return {
      ...m,
      viewCount: views.get(m.id) || 0,
      genres: m.genres.map((g: any) => g.genre.name),
      episodes: m.episodes.filter((e: any) => e.published),
      access: accessState(e || null, requests.find((r) => r.movieId === m.id)?.status),
      expiresAt: e?.expiresAt,
      favorite: favorites.some((f) => f.movieId === m.id),
    };
  });
}
@Controller()
export class CatalogController {
  @Get('health') async health() {
    await db.$queryRaw`SELECT 1`;
    return { status: 'ok', service: 'ComNgon API' };
  }
  @Get('movies') async movies(@Req() req: AuthRequest, @Query() query: any) {
    const user = await optionalAuth(req);
    const q = parse(
      z.object({
        q: z.string().max(100).optional(),
        genre: z.string().max(80).optional(),
        kind: z.enum(['MOVIE', 'SERIES']).optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(24),
        sort: z.enum(['new', 'title', 'featured', 'popular']).default('featured'),
      }),
      query,
    );
    const where: any = { published: true, deletedAt: null };
    if (q.q)
      where.OR = [
        { title: { contains: q.q, mode: 'insensitive' } },
        { cast: { contains: q.q, mode: 'insensitive' } },
      ];
    if (q.genre) where.genres = { some: { genre: { name: q.genre } } };
    if (q.kind) where.kind = q.kind;
    if (q.sort === 'popular') {
      const views = await viewCounts();
      const candidates = await db.movie.findMany({ where, select: { id: true, createdAt: true } });
      candidates.sort(
        (a, b) =>
          (views.get(b.id) || 0) - (views.get(a.id) || 0) ||
          b.createdAt.getTime() - a.createdAt.getTime(),
      );
      const ids = candidates.slice((q.page - 1) * q.limit, q.page * q.limit).map((m) => m.id);
      const items = await db.movie.findMany({ where: { id: { in: ids } }, include });
      items.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      return {
        items: await decorate(items, user?.id),
        total: candidates.length,
        page: q.page,
        limit: q.limit,
      };
    }
    const [items, total] = await Promise.all([
      db.movie.findMany({
        where,
        include,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        orderBy:
          q.sort === 'title'
            ? { title: 'asc' }
            : q.sort === 'new'
              ? { createdAt: 'desc' }
              : [{ featured: 'desc' }, { createdAt: 'desc' }],
      }),
      db.movie.count({ where }),
    ]);
    return { items: await decorate(items, user?.id), total, page: q.page, limit: q.limit };
  }
  @Get('movies/:id') async detail(@Req() req: AuthRequest, @Param('id') id: string) {
    const user = await optionalAuth(req);
    const movie = await db.movie.findFirst({
      where: { OR: [{ id }, { slug: id }], published: true, deletedAt: null },
      include,
    });
    if (!movie) throw new NotFoundException('Không tìm thấy phim.');
    return (await decorate([movie], user?.id))[0];
  }
  @Get('genres') genres() {
    return db.genre.findMany({ orderBy: { name: 'asc' } });
  }
  @Get('library') async library(@Req() req: AuthRequest) {
    await authenticate(req);
    const movies = await db.movie.findMany({
      where: { published: true, deletedAt: null },
      include,
      orderBy: { createdAt: 'desc' },
    });
    return decorate(movies, req.account!.id);
  }
  @Post('favorites/:id') async favorite(@Req() req: AuthRequest, @Param('id') movieId: string) {
    await authenticate(req);
    if (!(await db.movie.findFirst({ where: { id: movieId, published: true, deletedAt: null } })))
      throw new NotFoundException();
    const key = { userId: req.account!.id, movieId };
    const exists = await db.favorite.findUnique({ where: { userId_movieId: key } });
    if (exists) await db.favorite.delete({ where: { userId_movieId: key } });
    else await db.favorite.create({ data: key });
    return { favorite: !exists };
  }
  @Get('history') async history(@Req() req: AuthRequest) {
    await authenticate(req);
    return db.watchHistory.findMany({
      where: { userId: req.account!.id },
      include: { episode: { include: { movie: true } } },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }
  @Get('notifications') async notifications(@Req() req: AuthRequest) {
    await authenticate(req);
    return db.notification.findMany({
      where: { userId: req.account!.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }
  @Post('notifications/read') async read(@Req() req: AuthRequest, @Body() _body: unknown) {
    await authenticate(req);
    await db.notification.updateMany({
      where: { userId: req.account!.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }
}
