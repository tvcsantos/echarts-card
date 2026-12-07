// The unit tests are TypeScript files run by Node itself, which strips their types by default since 22.18 and 23.6
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18) || (major === 23 && minor < 6)) {
  const version = process.versions.node;
  console.error(`The unit tests need Node.js 22.18 or later (23.6 or later in 23.x), this is ${version}.`);
  process.exit(1);
}
