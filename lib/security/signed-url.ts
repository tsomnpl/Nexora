import crypto from "node:crypto";
import { getPrisma } from "@/lib/db/prisma";

const SETTING_KEY = "document_signing_secret";

async function getOrCreateSigningSecret(): Promise<string> {
  const prisma = await getPrisma();
  const existing = await prisma.systemSetting.findUnique({
    where: { key: SETTING_KEY },
  });
  if (existing?.value) {
    return existing.value;
  }

  const generated = crypto.randomBytes(32).toString("hex");
  const saved = await prisma.systemSetting.upsert({
    where: { key: SETTING_KEY },
    create: { key: SETTING_KEY, value: generated },
    update: {},
  });
  return saved.value;
}

export async function createSignedDownloadToken(
  documentId: string,
  userId: string,
  ttlSeconds = 300,
): Promise<{ token: string; exp: number }> {
  const secret = await getOrCreateSigningSecret();
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${documentId}:${userId}:${exp}`;
  const token = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");
  return { token, exp };
}

export async function verifySignedDownloadToken(
  documentId: string,
  userId: string,
  exp: number,
  token: string,
): Promise<boolean> {
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const secret = await getOrCreateSigningSecret();
  const payload = `${documentId}:${userId}:${exp}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const tokenBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);
  if (tokenBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(tokenBuf, expectedBuf);
}
