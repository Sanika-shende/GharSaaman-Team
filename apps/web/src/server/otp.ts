import crypto from 'node:crypto';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { config } from './config';
import { db, schema } from './db';
import { HttpError } from './http';
import { sendOtp } from './adapters/sms';

const TTL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_15_MIN = 5;

const hash = (phone: string, code: string) => crypto.createHmac('sha256', config.sessionSecret).update(`${phone}:${code}`).digest('hex');

export const normalisePhone = (p: string) => {
  const digits = p.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) throw new HttpError(422, 'Enter a valid 10-digit Indian mobile number');
  return digits;
};

export async function requestOtp(rawPhone: string) {
  const phone = normalisePhone(rawPhone);
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const recent = await db.select().from(schema.otps).where(and(eq(schema.otps.phone, phone), gt(schema.otps.createdAt, since)));
  if (recent.length >= MAX_SENDS_PER_15_MIN) throw new HttpError(429, 'Too many codes requested. Try again in a few minutes.');
  const code = String(crypto.randomInt(100000, 1000000));
  await db.insert(schema.otps).values({ phone, codeHash: hash(phone, code), expiresAt: new Date(Date.now() + TTL_MS) });
  const r = await sendOtp(phone, code);
  return { phone, devCode: r.devCode };
}

export async function verifyOtp(rawPhone: string, code: string) {
  const phone = normalisePhone(rawPhone);
  const [otp] = await db
    .select()
    .from(schema.otps)
    .where(and(eq(schema.otps.phone, phone), isNull(schema.otps.usedAt), gt(schema.otps.expiresAt, new Date())))
    .orderBy(desc(schema.otps.createdAt))
    .limit(1);
  if (!otp) throw new HttpError(400, 'Code expired. Request a new one.');
  if (otp.attempts >= MAX_ATTEMPTS) throw new HttpError(429, 'Too many wrong attempts. Request a new code.');
  const good = crypto.timingSafeEqual(Buffer.from(otp.codeHash), Buffer.from(hash(phone, code.trim())));
  if (!good) {
    await db.update(schema.otps).set({ attempts: otp.attempts + 1 }).where(eq(schema.otps.id, otp.id));
    throw new HttpError(400, 'Wrong code');
  }
  await db.update(schema.otps).set({ usedAt: new Date() }).where(eq(schema.otps.id, otp.id));
  let user = await db.query.users.findFirst({ where: eq(schema.users.phone, phone) });
  let isNew = false;
  if (!user) {
    [user] = await db.insert(schema.users).values({ phone }).returning();
    isNew = true;
  }
  return { user, isNew };
}
