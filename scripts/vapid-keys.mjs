// Generates a VAPID key pair for Web Push (training reminders).
//   node scripts/vapid-keys.mjs
// Put the public key in wrangler.jsonc → vars.VAPID_PUBLIC_KEY, and the private key
// in .dev.vars (local) and as a secret:  npx wrangler secret put VAPID_PRIVATE_KEY
import { webcrypto as crypto } from "node:crypto";

const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
const pub = Buffer.from(await crypto.subtle.exportKey("raw", pair.publicKey)).toString("base64url");
const { d } = await crypto.subtle.exportKey("jwk", pair.privateKey);
console.log(`VAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${d}`);
