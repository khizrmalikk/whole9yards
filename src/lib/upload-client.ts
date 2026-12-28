"use client";

import { upload } from "@vercel/blob/client";
import imageCompression from "browser-image-compression";

/**
 * Shrinks an image in the browser, then uploads it straight to Vercel Blob.
 * `onProgress` receives 0–100 across both steps. `folder` groups the blob by
 * area (e.g. "projects" or "gallery"). `maxWidthOrHeight` caps the longest
 * side: the default suits full-bleed site photos; certificate photos only ever
 * print small, so they pass a smaller cap to keep the PDF light.
 */
export async function uploadImage(
  file: File,
  onProgress?: (percent: number) => void,
  folder = "projects",
  maxWidthOrHeight = 2560,
) {
  let prepared: File = file;
  try {
    prepared = await imageCompression(file, {
      // Large enough for full-bleed images on big screens.
      maxWidthOrHeight,
      maxSizeMB: 2,
      initialQuality: 0.86,
      fileType: "image/jpeg",
      useWebWorker: true,
      onProgress: (percent) => onProgress?.(Math.round(percent * 0.3)),
    });
  } catch {
    // If compression fails, upload the original.
  }

  const name = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const blob = await upload(name, prepared, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: prepared.type || "image/jpeg",
    onUploadProgress: ({ percentage }) => onProgress?.(30 + Math.round(percentage * 0.7)),
  });
  return blob.url;
}

/** Runs async jobs a few at a time, so twenty photos don't all upload at once. */
export async function inBatches<T>(items: T[], size: number, job: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(size, queue.length) }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (item !== undefined) await job(item);
      }
    }),
  );
}
