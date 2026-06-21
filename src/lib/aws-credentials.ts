import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";
import type {
  AwsCredentialIdentity,
  AwsCredentialIdentityProvider,
} from "@smithy/types";

let cachedProvider: AwsCredentialIdentityProvider | undefined | null = null;

const CREDENTIAL_TTL_MS = 5 * 60 * 1000;
const STS_RETRY_MAX = 8;

let credentialCache: { value: AwsCredentialIdentity; expiresAt: number } | null =
  null;
let credentialInflight: Promise<AwsCredentialIdentity> | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientStsError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;

  const message = error.message.toLowerCase();
  return (
    message.includes("ebusy") ||
    message.includes("getaddrinfo") ||
    message.includes("enotfound") ||
    message.includes("etimedout") ||
    message.includes("eai_again")
  );
}

async function fetchCredentialsWithRetry(
  base: AwsCredentialIdentityProvider,
): Promise<AwsCredentialIdentity> {
  for (let attempt = 0; attempt < STS_RETRY_MAX; attempt++) {
    try {
      return await base();
    } catch (error) {
      if (!isTransientStsError(error) || attempt === STS_RETRY_MAX - 1) {
        throw error;
      }
      await sleep(100 * 2 ** attempt + Math.floor(Math.random() * 50));
    }
  }

  throw new Error("STS credential fetch failed after retries");
}

function wrapCachedProvider(
  base: AwsCredentialIdentityProvider,
): AwsCredentialIdentityProvider {
  return async () => {
    const now = Date.now();
    if (credentialCache && credentialCache.expiresAt > now) {
      return credentialCache.value;
    }

    if (!credentialInflight) {
      credentialInflight = fetchCredentialsWithRetry(base)
        .then((value) => {
          credentialCache = {
            value,
            expiresAt: Date.now() + CREDENTIAL_TTL_MS,
          };
          credentialInflight = null;
          return value;
        })
        .catch((error) => {
          credentialInflight = null;
          throw error;
        });
    }

    return credentialInflight;
  };
}

/**
 * Production (Vercel): set AWS_ROLE_ARN and use OIDC federation — no long-lived keys.
 * Local dev: omit AWS_ROLE_ARN and use AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY or a profile.
 */
export function resolveAwsCredentialsProvider():
  | AwsCredentialIdentityProvider
  | undefined {
  if (cachedProvider !== null) {
    return cachedProvider;
  }

  const roleArn = process.env.AWS_ROLE_ARN?.trim();
  if (!roleArn) {
    cachedProvider = undefined;
    return undefined;
  }

  const region =
    process.env.AWS_REGION ??
    process.env.AURORA_DSQL_REGION ??
    process.env.VERCEL_REGION;

  const baseProvider = awsCredentialsProvider({
    roleArn,
    ...(region ? { clientConfig: { region } } : {}),
  });

  cachedProvider = wrapCachedProvider(baseProvider);
  return cachedProvider;
}

/** Resolve OIDC credentials once before burst load to avoid STS DNS stampedes. */
export async function prefetchAwsCredentials(): Promise<void> {
  const provider = resolveAwsCredentialsProvider();
  if (provider) {
    await provider();
  }
}
