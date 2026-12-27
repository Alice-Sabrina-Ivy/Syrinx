// npy.mjs — numpy's .npy files, little-endian floats only, for the tools of this folder.

/** a file's bytes -> { shape, data } */
export function readNpy(b) {
  const long = b[6] > 1, at = long ? 12 : 10, body = at + (long ? b.readUInt32LE(8) : b.readUInt16LE(8)), head = b.toString("latin1", at, body), type = /'descr': '<(f[48])'/.exec(head)?.[1], shape = /'shape': \(([^)]*)\)/.exec(head)?.[1].split(",").filter((s) => s.trim()).map(Number);
  if (b.toString("latin1", 1, 6) !== "NUMPY" || !type || !shape || !head.includes("'fortran_order': False")) return null;
  return { shape, data: new (type === "f4" ? Float32Array : Float64Array)(new Uint8Array(b.subarray(body, body + shape.reduce((n, k) => n * k, Number(type[1])))).buffer) };
}
/** Float32Array or Float64Array -> the bytes of a file with that many columns */
export function writeNpy(data, columns) {
  const head = `{'descr': '<f${data.BYTES_PER_ELEMENT}', 'fortran_order': False, 'shape': (${data.length / columns}, ${columns}), }`, n = Math.ceil((head.length + 11) / 64) * 64, b = Buffer.alloc(n, " ");
  b.write("\x93NUMPY\x01\x00", 0, "latin1"); b.writeUInt16LE(n - 10, 8); b.write(head, 10); b[n - 1] = 10;
  return Buffer.concat([b, Buffer.from(data.buffer, data.byteOffset, data.byteLength)]);
}
