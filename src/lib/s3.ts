import { S3Client } from "@aws-sdk/client-s3";

const required = ["B2_ENDPOINT", "B2_REGION", "B2_ACCESS_KEY", "B2_SECRET_KEY", "B2_BUCKET"] as const;
for (const k of required) {
  if (!process.env[k]) throw new Error(`Missing ${k} in .env.local`);
}

export const s3 = new S3Client({
  endpoint: process.env.B2_ENDPOINT,
  region: process.env.B2_REGION,
  credentials: {
    accessKeyId: process.env.B2_ACCESS_KEY!,
    secretAccessKey: process.env.B2_SECRET_KEY!,
  },
  forcePathStyle: true,
});

export const B2_BUCKET = process.env.B2_BUCKET!;
