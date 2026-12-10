var crypto = require("crypto");

export function getClientIpHash(clientIp: string): string {
  //Hash the IP address to protect user privacy
  let hash = crypto.createHash("sha1");
  hash.update(clientIp);
  return hash.digest("hex");
}
