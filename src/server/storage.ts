import "server-only";

declare const FixedLengthStream: (new (length: number) => TransformStream<Uint8Array, Uint8Array>) | undefined;

/**
 * R2 `put` needs a body of known length. On Workers a FixedLengthStream lets
 * the file stream straight through (no second copy in memory); in local dev
 * (Node) it falls back to buffering.
 */
export async function sizedBody(stream: ReadableStream<Uint8Array>, size: number, buffer: () => Promise<ArrayBuffer>) {
  if (typeof FixedLengthStream !== "undefined") return stream.pipeThrough(new FixedLengthStream(size));
  return buffer();
}
