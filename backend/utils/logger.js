export function logInfo(label, data) {
  console.log(`[SafeWalk] ${label}`, data ?? "");
}

export function logError(label, error) {
  console.error(`[SafeWalk] ${label}`, error instanceof Error ? error.message : error);
}
