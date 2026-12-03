import crypto from "crypto";

const BASE_URL = (process.env.GATEWAY_BASE_URL || "https://www.dipayuk.com/api").replace(/\/+$/, "");
const API_KEY = process.env.GATEWAY_API_KEY || "";

export async function requestGateway(endpointPath, params = {}) {
  const url = new URL(`${BASE_URL}${endpointPath}`);
  url.searchParams.set("apikey", API_KEY);

  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && String(val) !== "") {
      url.searchParams.set(key, String(val));
    }
  }

  const res = await fetch(url.toString(), {
    method: "GET",
    cache: "no-store",
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }

  if (!res.ok || !json || json.error) {
    return {
      ok: false,
      status: res.status,
      error: json?.error || "Gagal memproses permintaan pembayaran.",
      raw: json,
    };
  }

  return { ok: true, status: res.status, data: json };
}

export function verifyWebhookSignature(rawBodyText, receivedSignature) {
  if (!API_KEY || !rawBodyText || !receivedSignature) return false;

  const expectedHex = crypto
    .createHmac("sha256", API_KEY)
    .update(rawBodyText, "utf8")
    .digest("hex");

  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(String(receivedSignature).trim(), "utf8");

  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
