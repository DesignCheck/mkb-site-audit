// JSON output — gewoon stringify, niets specials.
export function renderJson(report) {
  return JSON.stringify(report, null, 2);
}
