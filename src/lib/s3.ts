import { S3Client } from "@aws-sdk/client-s3";

let _s3: S3Client | null = null;
let _bucket: string | null = null;

function init() {
  if (_s3) return;
  const required = ["B2_ENDPOINT", "B2_REGION", "B2_ACCESS_KEY", "B2_SECRET_KEY", "B2_BUCKET"] as const;
  for (const k of required) {
    if (!process.env[k]) return;
  }
  _s3 = new S3Client({
    endpoint: process.env.B2_ENDPOINT,
    region: process.env.B2_REGION,
    credentials: {
      accessKeyId: process.env.B2_ACCESS_KEY!,
      secretAccessKey: process.env.B2_SECRET_KEY!,
    },
    forcePathStyle: true,
  });
  _bucket = process.env.B2_BUCKET!;
}

export function getS3() {
  init();
  return _s3;
}

export function getBucket() {
  init();
  return _bucket;
}
