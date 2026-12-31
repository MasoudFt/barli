
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand,
} from "@aws-sdk/client-s3";

export const bucketName = process.env.S3_BUCKET ?? "";

function getStorageConfig() {
  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION;
  const accessKeyId = process.env.S3_ACCESS_KEY;
  const secretAccessKey = process.env.S3_SECRET_KEY;
  const bucket = process.env.S3_BUCKET;

  if (
    !endpoint ||
    !region ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucket
  ) {
    throw new Error("S3 storage environment variables are not configured.");
  }

  return {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
  };
}

function getStorageClient() {
  const config = getStorageConfig();

  return new S3Client({
    endpoint: config.endpoint,
    region: config.region,
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
}

export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string,
) {
  const config = getStorageConfig();
  const client = getStorageClient();

  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );

  const publicUrl = process.env.S3_PUBLIC_URL;

  if (!publicUrl) {
    throw new Error("S3_PUBLIC_URL is not configured.");
  }

  return `${publicUrl.replace(/\/$/, "")}/${config.bucket}/${key}`;
}

export async function deleteFile(key: string) {
  const config = getStorageConfig();
  const client = getStorageClient();

  await client.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key: key,
    }),
  );
}

export async function checkStorageConnection() {
  const config = getStorageConfig();
  const client = getStorageClient();

  await client.send(
    new HeadBucketCommand({
      Bucket: config.bucket,
    }),
  );

  return true;
}
