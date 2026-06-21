import { awsCredentialsProvider } from "@vercel/oidc-aws-credentials-provider";
import type { AwsCredentialIdentityProvider } from "@smithy/types";

/**
 * Production (Vercel): set AWS_ROLE_ARN and use OIDC federation — no long-lived keys.
 * Local dev: omit AWS_ROLE_ARN and use AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY or a profile.
 */
export function resolveAwsCredentialsProvider():
  | AwsCredentialIdentityProvider
  | undefined {
  const roleArn = process.env.AWS_ROLE_ARN?.trim();
  if (!roleArn) {
    return undefined;
  }

  const region =
    process.env.AWS_REGION ??
    process.env.AURORA_DSQL_REGION ??
    process.env.VERCEL_REGION;

  return awsCredentialsProvider({
    roleArn,
    ...(region ? { clientConfig: { region } } : {}),
  });
}
