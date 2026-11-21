// EAS runs this before npm installs dependencies. Keep the same versions and
// integrity hashes; only translate workspace-only tarball locations.
const fs = require("node:fs");
function portableLockfile(text) {
  const lock = JSON.parse(text);
  for (const item of Object.values(lock.packages || {})) {
    if (typeof item.resolved === "string") {
      item.resolved = item.resolved.replace(
        /^https?:\/\/package-firewall\.replit\.internal\/npm\//,
        "https://registry.npmjs.org/",
      );
    }
  }
  return JSON.stringify(lock, null, 2) + "\n";
}
module.exports = { portableLockfile };
if (require.main === module) {
  const path = "package-lock.json";
  fs.writeFileSync(path, portableLockfile(fs.readFileSync(path, "utf8")));
  console.log("Prepared locked dependency URLs for external installation.");
}
