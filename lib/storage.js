import crypto from "crypto";

/* Backblaze B2 (S3-compatible) direct-upload signing — dependency-free AWS
   SigV4 presigner. Videos PUT straight to B2 so app-server body limits never
   see the bytes. All B2_* vars required or b2On is false and video falls
   back to the Supabase signed upload. */
export const b2On = !!(process.env.B2_KEY_ID && process.env.B2_APPLICATION_KEY &&
  process.env.B2_BUCKET && process.env.B2_ENDPOINT && process.env.B2_PUBLIC_BASE);
export const VIDEO_LIMIT_B2 = 200 * 1024 * 1024;

const EP = process.env.B2_ENDPOINT || "";
const REGION = process.env.B2_REGION || EP.match(/s3\.([^.]+)\./)?.[1] || "us-east-005";
const BUCKET = process.env.B2_BUCKET || "";
const PREFIX = (process.env.B2_PREFIX || "").replace(/^\/+|\/+$/g, "");
const PUBLIC_BASE = (process.env.B2_PUBLIC_BASE || "").replace(/\/+$/, "");

const enc = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const hmac = (k, s, out) => crypto.createHmac("sha256", k).update(s).digest(out);
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");

export function b2SignUpload(name, contentType, expires = 7200) {
  if (!b2On) return null;
  const key = (PREFIX ? PREFIX + "/" : "") + name;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${REGION}/s3/aws4_request`;
  const signedHeaders = "content-type;host";
  const params = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256", "X-Amz-Content-Sha256": "UNSIGNED-PAYLOAD",
    "X-Amz-Credential": `${process.env.B2_KEY_ID}/${scope}`, "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(expires), "X-Amz-SignedHeaders": signedHeaders,
  };
  const query = Object.entries(params).map(([k, v]) => `${enc(k)}=${enc(v)}`).sort().join("&");
  const uri = `/${BUCKET}/${key.split("/").map(enc).join("/")}`;
  const headers = `content-type:${contentType}\nhost:${EP}\n`;
  const canonical = ["PUT", uri, query, headers, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha(canonical)].join("\n");
  const kSign = hmac(hmac(hmac(hmac(`AWS4${process.env.B2_APPLICATION_KEY}`, dateStamp), REGION), "s3"), "aws4_request");
  return { signedUrl: `https://${EP}${uri}?${query}&X-Amz-Signature=${hmac(kSign, toSign, "hex")}`, name: key };
}

export function b2PublicUrl(name) {
  return `${PUBLIC_BASE}/${name.split("/").map(enc).join("/")}`;
}
