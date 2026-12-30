import { randomInt } from "node:crypto";

const idAlphabet = "abcdefghijklmnopqrstuvwxyz0123456789";

export function randomString(alphabet: string, length: number): string {
  return Array.from({ length }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export function newId(prefix: "acc" | "evt" | "tkt"): string {
  return `${prefix}_${randomString(idAlphabet, 16)}`;
}
