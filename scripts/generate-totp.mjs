#!/usr/bin/env node
// Generate a TOTP secret for the portfolio manager's two-factor login.
//
//   node scripts/generate-totp.mjs
//
// It prints a base32 secret and an otpauth:// URI. Add the secret to your
// environment as PORTFOLIO_MANAGER_TOTP_SECRET (locally in .env.local, and in
// Vercel), then enter the same secret into your authenticator app — most apps
// let you "enter a setup key" manually. Nothing is sent anywhere: the secret
// only ever lives in your environment and your phone.

import { randomBytes } from "crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

function base32Encode(buffer) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

const secret = base32Encode(randomBytes(20));
const issuer = encodeURIComponent("The Whole 9 Yards");
const account = encodeURIComponent("studio@thew9y.com");
const uri = `otpauth://totp/${issuer}:${account}?secret=${secret}&issuer=${issuer}&digits=6&period=30`;

console.log("\nTwo-factor secret for the portfolio manager\n");
console.log("  PORTFOLIO_MANAGER_TOTP_SECRET=" + secret);
console.log("\notpauth URI (paste into an authenticator that accepts a link):\n");
console.log("  " + uri);
console.log(
  "\nNext steps:\n" +
    "  1. Add the PORTFOLIO_MANAGER_TOTP_SECRET line to .env.local and to Vercel.\n" +
    "  2. In your authenticator app, add an account using the secret above\n" +
    "     (choose 'enter a setup key' / manual entry), or the otpauth URI.\n" +
    "  3. Restart the dev server. The login page will now ask for the code.\n",
);
