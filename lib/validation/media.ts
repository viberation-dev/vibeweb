import { z } from "zod";

import {
  FOCAL_POINTS,
  MAX_MEDIA_BYTES,
  MEDIA_COLLECTIONS,
  MEDIA_TYPES,
  type FocalPoint,
  type MediaCollection,
  type MediaType,
} from "../media.ts";

const values = <T extends string>(list: readonly { value: T }[]) =>
  list.map((item) => item.value) as [T, ...T[]];

const path = z.string().regex(/^[0-9a-f-]{36}\/[a-z0-9._-]+$/);
const pixels = z.number().int().positive().max(20_000);
const bytes = z.number().int().positive().max(MAX_MEDIA_BYTES);

/** The resized copies made in the browser when a picture is uploaded. */
export const mediaVariant = z.object({
  kind: z.enum(["small", "social"]),
  path,
  width: pixels,
  height: pixels,
  bytes,
});
export type MediaVariant = z.infer<typeof mediaVariant>;
export const mediaVariants = z.array(mediaVariant).max(2);

const inFolder = (id: string, paths: string[]) => paths.every((item) => item.startsWith(`${id}/`));

export const newMedia = z
  .object({
    id: z.uuid(),
    filename: z.string().trim().min(1).max(200),
    path,
    mime_type: z.enum(Object.keys(MEDIA_TYPES) as [MediaType, ...MediaType[]]),
    width: pixels.nullable(),
    height: pixels.nullable(),
    bytes,
    original_bytes: bytes,
    collection: z.enum(values<MediaCollection>(MEDIA_COLLECTIONS)),
    variants: mediaVariants,
  })
  .refine((media) => inFolder(media.id, [media.path, ...media.variants.map((v) => v.path)]), {
    message: "A file must be stored in its own folder.",
  });
export type NewMedia = z.infer<typeof newMedia>;

export const mediaEdit = z.object({
  alt: z.string().trim().max(500, "Keep alt text under 500 characters."),
  collection: z.enum(values<MediaCollection>(MEDIA_COLLECTIONS)),
  focal_point: z.enum(values<FocalPoint>(FOCAL_POINTS)),
});
export type MediaEdit = z.infer<typeof mediaEdit>;

export const mediaVariantsEdit = z
  .object({ id: z.uuid(), variants: mediaVariants })
  .refine(({ id, variants }) => inFolder(id, variants.map((v) => v.path)), {
    message: "A file must be stored in its own folder.",
  });
