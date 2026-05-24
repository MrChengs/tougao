export function isDatabaseMode() {
  return process.env.DATA_SOURCE === "database";
}
