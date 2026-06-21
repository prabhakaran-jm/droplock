/** Run async workers in settled batches to avoid serverless STS/DNS stampedes under OIDC. */

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function resolveBurstConcurrency(): number {
  const raw = process.env.AURORA_DSQL_BURST_CONCURRENCY;
  if (raw) {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }

  // Vercel OIDC: many parallel connects each hit STS for DSQL tokens.
  if (process.env.AWS_ROLE_ARN) {
    return 15;
  }

  return 500;
}

export async function runSettledInBatches<T>(
  count: number,
  batchSize: number,
  worker: (index: number) => Promise<T>,
): Promise<PromiseSettledResult<T>[]> {
  const size = Math.max(1, batchSize);
  const results: PromiseSettledResult<T>[] = [];

  for (let start = 0; start < count; start += size) {
    const end = Math.min(start + size, count);
    const batch = await Promise.allSettled(
      Array.from({ length: end - start }, (_, offset) => worker(start + offset)),
    );
    results.push(...batch);

    if (end < count) {
      await sleep(30);
    }
  }

  return results;
}
