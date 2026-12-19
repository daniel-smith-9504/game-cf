(function initializeOfflineFramePacking(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createOfflineFramePackingApi() {
  "use strict";

  const MAX_FRAME_BYTES = 1080 * 8192 * 4;
  const RUN_TAG = 0x80000000;
  const COUNT_MASK = 0x7fffffff;
  const SHORT_BLOCK_PIXELS = 64;
  const endianProbe = new Uint32Array([0x01020304]);
  const LITTLE_ENDIAN = new Uint8Array(endianProbe.buffer)[0] === 4;

  function validateFrameBytes(byteLength) {
    if (!Number.isSafeInteger(byteLength) || byteLength <= 0 ||
        byteLength % 4 !== 0 || byteLength > MAX_FRAME_BYTES) {
      throw new Error("Invalid offline RGBA frame size");
    }
  }

  function validateBuffer(bytes) {
    if (!(bytes instanceof ArrayBuffer)) {
      throw new Error("Offline frame bytes must be an ArrayBuffer");
    }
  }

  // Each block has a little-endian uint32 header. Its high bit tags a repeated
  // pixel; the remaining bits count pixels. RGBA payload bytes are never changed.
  function packOfflineFrame(bytes) {
    return packFrame(bytes, null);
  }

  // Keep this closure with one render job. Encoded results own independent
  // buffers; only the bounded, unexposed scratch storage is reused.
  function createOfflineFramePacker() {
    const workspace = { scratch: null };
    return (bytes) => packFrame(bytes, workspace);
  }

  function packFrame(bytes, workspace) {
    validateBuffer(bytes);
    validateFrameBytes(bytes.byteLength);
    const pixels = new Uint32Array(bytes);
    let scratch = null;
    let scratchView = null;
    let outputWords = 0;
    let literalStart = 0;
    let cursor = 0;

    const writeHeader = (value) => {
      if (LITTLE_ENDIAN) scratch[outputWords] = value;
      else scratchView.setUint32(outputWords * 4, value, true);
      outputWords += 1;
    };
    const writeLiteral = (end) => {
      const count = end - literalStart;
      if (count === 0) return;
      writeHeader(count);
      // Most edge/text literals are tiny. Avoid creating a typed-array view and
      // entering a native bulk copy for each of those blocks.
      if (count < SHORT_BLOCK_PIXELS) {
        for (let index = 0; index < count; index += 1) {
          scratch[outputWords + index] = pixels[literalStart + index];
        }
      } else {
        scratch.set(pixels.subarray(literalStart, end), outputWords);
      }
      outputWords += count;
    };

    while (cursor + 2 < pixels.length) {
      const pixel = pixels[cursor];
      if (pixel !== pixels[cursor + 1] || pixel !== pixels[cursor + 2]) {
        cursor += 1;
        continue;
      }
      let end = cursor + 3;
      while (end + 7 < pixels.length && pixels[end] === pixel && pixels[end + 1] === pixel &&
          pixels[end + 2] === pixel && pixels[end + 3] === pixel && pixels[end + 4] === pixel &&
          pixels[end + 5] === pixel && pixels[end + 6] === pixel && pixels[end + 7] === pixel) end += 8;
      while (end < pixels.length && pixels[end] === pixel) end += 1;
      if (!scratch) {
        // A run saves at least one word, covering each extra literal header.
        // Consequently the whole encoding needs at most raw length + one word.
        if (workspace) {
          if (!workspace.scratch || workspace.scratch.length < pixels.length + 1) {
            workspace.scratch = new Uint32Array(pixels.length + 1);
          }
          scratch = workspace.scratch;
        } else {
          scratch = new Uint32Array(pixels.length + 1);
        }
        if (!LITTLE_ENDIAN) scratchView = new DataView(scratch.buffer);
      }
      writeLiteral(cursor);
      writeHeader(RUN_TAG | (end - cursor));
      scratch[outputWords++] = pixel;
      cursor = end;
      literalStart = end;
    }

    if (!scratch) return { encoding: "rgba", bytes };
    writeLiteral(pixels.length);
    const packedBytes = outputWords * 4;
    // Avoid extra IPC/decode work unless compression saves at least one eighth.
    if (packedBytes * 8 > bytes.byteLength * 7) return { encoding: "rgba", bytes };
    return { encoding: "rgba-rle-v1", bytes: scratch.buffer.slice(0, packedBytes) };
  }

  function unpackOfflineFrame(input, expectedBytes) {
    validateFrameBytes(expectedBytes);
    return unpackFrame(input, expectedBytes, null);
  }

  // This decoder owns one reusable RLE output buffer. Finish consuming it (in
  // particular, await the FFmpeg pipe write) BEFORE the next decode call, which
  // may overwrite it even if that call throws. Raw frames return their original
  // buffer without touching the workspace. Do not share a decoder between jobs.
  function createOfflineFrameDecoder(expectedBytes) {
    validateFrameBytes(expectedBytes);
    const workspace = { output: null };
    return (input) => unpackFrame(input, expectedBytes, workspace);
  }

  function unpackFrame(input, expectedBytes, workspace) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new Error("Invalid packed offline frame");
    }
    const { encoding, bytes } = input;
    validateBuffer(bytes);
    if (encoding === "rgba") {
      if (bytes.byteLength !== expectedBytes) throw new Error("Offline RGBA frame size mismatch");
      return bytes;
    }
    if (encoding !== "rgba-rle-v1") throw new Error("Unknown offline frame encoding");
    if (bytes.byteLength === 0 || bytes.byteLength % 4 !== 0 || bytes.byteLength > expectedBytes) {
      throw new Error("Invalid offline RLE payload size");
    }

    const words = new Uint32Array(bytes);
    const view = LITTLE_ENDIAN ? null : new DataView(bytes);
    const output = workspace
      ? (workspace.output || (workspace.output = new Uint32Array(expectedBytes / 4)))
      : new Uint32Array(expectedBytes / 4);
    let source = 0;
    let destination = 0;
    while (source < words.length) {
      const header = LITTLE_ENDIAN ? words[source] : view.getUint32(source * 4, true);
      source += 1;
      const count = header & COUNT_MASK;
      if (count === 0 || count > output.length - destination) {
        throw new Error("Invalid offline RLE block length");
      }
      if (header & RUN_TAG) {
        if (source >= words.length) throw new Error("Truncated offline RLE run");
        const pixel = words[source++];
        if (count < SHORT_BLOCK_PIXELS) {
          for (let index = 0; index < count; index += 1) {
            output[destination + index] = pixel;
          }
        } else {
          output.fill(pixel, destination, destination + count);
        }
      } else {
        if (count > words.length - source) throw new Error("Truncated offline RLE literal");
        if (count < SHORT_BLOCK_PIXELS) {
          for (let index = 0; index < count; index += 1) {
            output[destination + index] = words[source + index];
          }
        } else {
          output.set(words.subarray(source, source + count), destination);
        }
        source += count;
      }
      destination += count;
    }
    if (destination !== output.length) throw new Error("Incomplete offline RLE frame");
    return output.buffer;
  }

  return { packOfflineFrame, unpackOfflineFrame, createOfflineFramePacker, createOfflineFrameDecoder };
});
