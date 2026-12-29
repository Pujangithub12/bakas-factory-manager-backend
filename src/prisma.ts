import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

// A small pool is enough for one factory: a sync pull runs a few dozen reads at once, so allow that many.
// A call that cannot get a connection fails after 10 seconds instead of hanging, and idle ones are closed.
const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX) || 15,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export const prisma = new PrismaClient({ adapter });

/**
 * The database could not be reached or had no free connection (it is restarting, the pooler is full during a deploy,
 * the network blipped). That is not a bad request: the caller should wait a moment and try again, and nothing sent
 * should be thrown away.
 */
export function dbUnavailable(e: unknown): boolean {
  const code = (e as { code?: unknown } | null)?.code;
  if (typeof code === "string" && ["P1001", "P1002", "P1008", "P1017", "P2024", "P2037", "ECONNRESET", "ECONNREFUSED", "ETIMEDOUT", "57P01", "53300"].includes(code)) return true;
  const msg = String((e as { message?: unknown } | null)?.message ?? "");
  return /timeout exceeded when trying to connect|connection terminated|too many (clients|connections)|max ?clients|max client connections|remaining connection slots|ECONNRESET|ECONNREFUSED|ETIMEDOUT|server closed the connection|can't reach database|connection refused|not currently accepting connections/i.test(msg);
}
