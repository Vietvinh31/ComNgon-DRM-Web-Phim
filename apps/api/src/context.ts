import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { User, UserSession, Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../../../packages/database/client';
import { hash } from '../../../packages/config/security';
export interface AuthRequest extends Request {
  account?: User;
  loginSession?: UserSession;
}
export function sessionCookie(req: AuthRequest) {
  const portal = req.headers['x-comngon-portal'];
  return portal === 'admin' ||
    (!portal && req.headers.origin === (process.env.ADMIN_ORIGIN || 'http://localhost:3001'))
    ? 'cn_admin_session'
    : 'cn_session';
}
export async function authenticate(req: AuthRequest, admin = false) {
  const token = req.cookies?.[sessionCookie(req)];
  if (!token) throw new UnauthorizedException('Vui lòng đăng nhập.');
  const session = await db.userSession.findUnique({
    where: { tokenHash: hash(token) },
    include: { user: true, device: true },
  });
  if (
    !session ||
    session.revokedAt ||
    session.expiresAt <= new Date() ||
    session.user.blocked ||
    session.device?.revokedAt
  )
    throw new UnauthorizedException('Phiên đăng nhập không còn hiệu lực.');
  if (admin && (session.user.roleName !== 'ADMIN' || !session.mfaVerified))
    throw new ForbiddenException('Cần tài khoản quản trị đã xác thực MFA.');
  if (
    !session.mfaVerified &&
    ![
      '/api/v1/auth/mfa',
      '/api/v1/auth/mfa/setup',
      '/api/v1/auth/me',
      '/api/v1/auth/logout',
    ].includes(req.originalUrl.split('?')[0])
  )
    throw new ForbiddenException('Vui lòng xác thực MFA trước.');
  req.account = session.user;
  req.loginSession = session;
  return session.user;
}
export async function optionalAuth(req: AuthRequest) {
  if (req.cookies?.[sessionCookie(req)]) return authenticate(req);
  return null;
}
export function parse<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success)
    throw new BadRequestException(
      result.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; '),
    );
  return result.data;
}
export const idSchema = z.string().uuid();
export const daysSchema = z.coerce.number().int().min(1).max(365);
export const safeUser = (u: User) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.roleName,
  mfaEnabled: !!u.totpSecret,
  blocked: u.blocked,
  createdAt: u.createdAt,
});
export async function audit(
  actorId: string | null,
  action: string,
  targetId?: string,
  detail?: string,
) {
  await db.auditLog.create({ data: { actorId, action, targetId, detail } });
}
export async function serial<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let i = 0; i < 4; i++) {
    try {
      return await db.$transaction(fn, { isolationLevel: 'Serializable', timeout: 15000 });
    } catch (e: any) {
      if (e.code !== 'P2034' || i === 3) throw e;
    }
  }
  throw new Error('Transaction retry exhausted');
}
