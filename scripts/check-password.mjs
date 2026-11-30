import bcrypt from "bcryptjs";

const [password, hash] = process.argv.slice(2);
if (!password || !hash) {
  console.log("Usage: node scripts/check-password.mjs <password> <hash>");
  process.exit(1);
}
console.log((await bcrypt.compare(password, hash)) ? "MATCH" : "NO MATCH");