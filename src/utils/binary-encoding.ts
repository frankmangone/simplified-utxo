import { Transaction, TransactionInput, TransactionOutput } from '../types';

/**
 * Encode a transaction to binary format for space-efficient storage
 * @param {Transaction} transaction - The transaction to encode
 * @returns {Buffer} The binary representation
 */
export function encodeTransaction(transaction: Transaction): Buffer {
  // BONUS CHALLENGE: Implement binary encoding for transactions
  // This should create a compact binary representation instead of JSON

  // Suggested approach:
  // 1. Use fixed-size fields where possible (e.g., 8 bytes for amounts, timestamps)
  // 2. Use length-prefixed strings for variable-length data (id, signatures, public keys)
  // 3. Use compact representations for counts (e.g., 1 byte for number of inputs/outputs if < 256)

  // throw new Error('Binary encoding not implemented - this is a bonus challenge!');

  // Writes the string to the buffer
  function writeString(str: string): Buffer {
    const strBuf = Buffer.from(str, 'ascii');
    if (strBuf.length > 255) throw new Error("String too long");
    return Buffer.concat([Buffer.from([strBuf.length]), strBuf]);
  }

  // Writes the u8 to the buffer
  function writeUint8(num: number): Buffer {
    if (transaction.inputs.length > 255) throw new Error("Number too large");
    return Buffer.from([num]);
  }

  // Writes the u64 to the buffer
  function writeUint64(num: number): Buffer {
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(num));
    return buf;
  }

  // Writing to the buffer int order of the type

  const buffers: Buffer[] = [];

  buffers.push(writeString(transaction.id));

  if (transaction.inputs.length > 255) throw new Error("Too many inputs");
  buffers.push(writeUint8(transaction.inputs.length));

  for (const input of transaction.inputs) {
    buffers.push(writeString(input.utxoId.txId));

    if (input.utxoId.outputIndex > 255) throw new Error("outputIndex too large");
    buffers.push(writeUint8(input.utxoId.outputIndex));

    buffers.push(writeString(input.owner));

    buffers.push(writeString(input.signature));
  }

  if (transaction.outputs.length > 255) throw new Error("Too many outputs");
  buffers.push(writeUint8(transaction.outputs.length));

  for (const output of transaction.outputs) {
    buffers.push(writeUint64(output.amount));

    buffers.push(writeString(output.recipient));
  }

  buffers.push(writeUint64(transaction.timestamp));

  return Buffer.concat(buffers);
}

/**
 * Decode a transaction from binary format
 * @param {Buffer} buffer - The binary data to decode
 * @returns {Transaction} The reconstructed transaction object
 */
export function decodeTransaction(buffer: Buffer): Transaction {
  // BONUS CHALLENGE: Implement binary decoding for transactions
  // This should reconstruct a Transaction object from the binary representation

  // throw new Error('Binary decoding not implemented - this is a bonus challenge!');
  let offset = 0;

  // reads a u8 fromt the buffer
  function readUint8(): number {
    const value = buffer.readUInt8(offset);
    offset += 1;
    return value;
  }

  // reads a u64 fromt the buffer
  function readUint64(): number {
    const value = Number(buffer.readBigUInt64BE(offset));
    offset += 8;
    return value;
  }

  // Reads the string to the buffer
  function readString(): string {
    const length = buffer.readUInt8(offset);
    offset += 1;
    const value = buffer.toString('ascii', offset, offset + length);
    offset += length;
    return value;
  }

  // Reads in the order of the type

  const id = readString();

  const inputCount = readUint8();
  const inputs: TransactionInput[] = [];

  for (let i = 0; i < inputCount; i++) {
    const txId = readString();
    const outputIndex = readUint8();
    const owner = readString();
    const signature = readString();

    inputs.push({
      utxoId: { txId, outputIndex },
      owner,
      signature
    });
  }

  const outputCount = readUint8();
  const outputs: TransactionOutput[] = [];

  for (let i = 0; i < outputCount; i++) {
    const amount = readUint64();
    const recipient = readString();

    outputs.push({ amount, recipient });
  }

  const timestamp = readUint64();

  return {
    id,
    timestamp,
    inputs,
    outputs
  };
}

/**
 * Compare encoding efficiency between JSON and binary representations
 * @param {Transaction} transaction - The transaction to analyze
 * @returns {object} Size comparison and savings information
 */
export function getEncodingEfficiency(transaction: Transaction): {
  jsonSize: number;
  binarySize: number;
  savings: string;
} {
  const jsonSize = Buffer.from(JSON.stringify(transaction)).length;
  try {
    const binarySize = encodeTransaction(transaction).length;
    const savingsPercent = (((jsonSize - binarySize) / jsonSize) * 100).toFixed(1);
    return {
      jsonSize,
      binarySize,
      savings: `${savingsPercent}%`
    };
  } catch {
    return {
      jsonSize,
      binarySize: -1,
      savings: 'Not implemented'
    };
  }
}
