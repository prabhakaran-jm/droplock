import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";
import type { AwsCredentialIdentityProvider } from "@smithy/types";

let cachedProvider: AwsCredentialIdentityProvider | undefined | null = null;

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

  cachedProvider = awsCredentialsProvider({
    roleArn,
    ...(region ? { clientConfig: { region } } : {}),
  });

  return cachedProvider;
}

/** Resolve OIDC credentials once before burst load to avoid STS DNS stampedes. */
export async function prefetchAwsCredentials(): Promise<void> {
  const provider = resolveAwsCredentialsProvider();
  if (provider) {
    await provider();
  }
}
