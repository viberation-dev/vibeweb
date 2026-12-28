import { coverCrop, isMediaType, MEDIA_TYPES, type FocalPoint, type MediaType } from "@/lib/media";

/*
 * Picture conversion in the uploader's own browser: no image service to pay
 * for and no server time. Drawing to a canvas also drops EXIF, so a photo's
 * location never reaches Storage.
 */

export type EncodedFile = { blob: Blob; type: MediaType; width: number | null; height: number | null };

const MAX_WIDTH = 1600;
const SMALL_WIDTH = 800;
const SOCIAL = { width: 1200, height: 630 };

type Crop = { x: number; y: number; width: number; height: number };

async function draw(
  bitmap: ImageBitmap,
  crop: Crop,
  width: number,
  height: number,
  type: "image/webp" | "image/jpeg",
): Promise<EncodedFile> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot resize pictures.");
  if (type === "image/jpeg") {
    // JPEG has no transparency; without this it turns black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
  // Safari cannot write WebP and hands back PNG, so trust the blob's own type.
  if (!blob || !isMediaType(blob.type)) throw new Error("This picture could not be converted.");
  return { blob, type: blob.type, width, height };
}

const whole = (bitmap: ImageBitmap): Crop => ({
  x: 0,
  y: 0,
  width: bitmap.width,
  height: bitmap.height,
});

const scaled = (bitmap: ImageBitmap, width: number) =>
  draw(
    bitmap,
    whole(bitmap),
    width,
    Math.max(1, Math.round((bitmap.height * width) / bitmap.width)),
    "image/webp",
  );

/** The smaller copy and the social card, where the picture is big enough for them. */
async function makeCopies(bitmap: ImageBitmap, focal: FocalPoint) {
  const copies: { kind: "small" | "social"; file: EncodedFile }[] = [];
  if (bitmap.width > SMALL_WIDTH) {
    copies.push({ kind: "small", file: await scaled(bitmap, SMALL_WIDTH) });
  }
  if (bitmap.width >= SOCIAL.width && bitmap.height >= SOCIAL.height) {
    const crop = coverCrop(bitmap, SOCIAL, focal);
    copies.push({
      kind: "social",
      file: await draw(bitmap, crop, SOCIAL.width, SOCIAL.height, "image/jpeg"),
    });
  }
  return copies;
}

function videoSize(file: Blob): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve({ width: video.videoWidth, height: video.videoHeight });
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("This video could not be read."));
    };
    video.src = url;
  });
}

/** Everything to store for one picked file. SVG and MP4 go up unchanged. */
export async function encodeMedia(file: File) {
  if (!isMediaType(file.type)) {
    throw new Error("Use a JPG, PNG, WebP, SVG or MP4 file.");
  }
  if (file.type === "image/svg+xml") {
    return { main: { blob: file, type: file.type, width: null, height: null }, copies: [] };
  }
  if (file.type === "video/mp4") {
    return { main: { blob: file, type: file.type, ...(await videoSize(file)) }, copies: [] };
  }
  const bitmap = await createImageBitmap(file);
  try {
    const main = await scaled(bitmap, Math.min(bitmap.width, MAX_WIDTH));
    return { main, copies: await makeCopies(bitmap, "50% 50%") };
  } finally {
    bitmap.close();
  }
}

/** Makes the copies again from the stored picture, for a new focal point. */
export async function recreateCopies(url: string, focal: FocalPoint) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The stored picture could not be loaded.");
  const bitmap = await createImageBitmap(await response.blob());
  try {
    return await makeCopies(bitmap, focal);
  } finally {
    bitmap.close();
  }
}

export const extensionOf = (type: MediaType) => MEDIA_TYPES[type];
