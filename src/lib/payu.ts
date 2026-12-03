import crypto from "crypto";
import { safeEqual } from "./security";

export type PayuResponse = {
  txnid: string;
  amount: string;
  status: string;
};

/**
 * Verifies the reverse hash PayU posts to surl/furl (both success and failure callbacks):
 *   sha512(salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
 * and, when convenience fees are enabled, the same string prefixed with "additionalCharges|".
 * Returns the trusted fields, or null if the callback is not authentic.
 */
export function verifyPayuResponse(data: FormData): PayuResponse | null {
  const get = (name: string) => String(data.get(name) ?? "");
  const key = process.env.PAYU_MERCHANT_KEY;
  const salt = process.env.PAYU_MERCHANT_SALT;
  const txnid = get("txnid");
  const amount = get("amount");
  const status = get("status");
  const receivedHash = get("hash");
  if (!key || !salt || !txnid || !receivedHash || !Number.isFinite(Number(amount))) return null;

  const udf = [1, 2, 3, 4, 5].map((n) => get(`udf${n}`));
  const tail = `${salt}|${status}||||||${udf[4]}|${udf[3]}|${udf[2]}|${udf[1]}|${udf[0]}|${get("email")}|${get("firstname")}|${get("productinfo")}|${amount}|${txnid}|${key}`;
  const additionalCharges = get("additionalCharges");
  const candidates = [tail];
  if (additionalCharges) candidates.push(`${additionalCharges}|${tail}`);

  const ok = candidates.some((s) => safeEqual(crypto.createHash("sha512").update(s).digest("hex"), receivedHash.toLowerCase()));
  return ok ? { txnid, amount, status } : null;
}
