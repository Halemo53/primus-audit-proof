const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Safely extract a scalar value from a parsed JSON object using a strict dot-separated
 * JSONPath expression (e.g. "$.audit.status" or "$.audit.findings.critical").
 * Disallows prototype traversal, wildcards, and dynamic evaluation.
 */
export function extractByJsonPath(
  source: unknown,
  parsePath: string
): { found: boolean; value: string | number | boolean | null } {
  const trimmed = parsePath.trim();
  if (!trimmed.startsWith('$.')) {
    return { found: false, value: null };
  }

  const segments = trimmed.slice(2).split('.');
  if (segments.length === 0 || segments.length > 8) {
    return { found: false, value: null };
  }

  let current: unknown = source;

  for (const segment of segments) {
    if (!segment || !/^[a-zA-Z0-9_]+$/.test(segment) || FORBIDDEN_KEYS.has(segment)) {
      return { found: false, value: null };
    }
    if (current === null || typeof current !== 'object' || Array.isArray(current)) {
      return { found: false, value: null };
    }
    const record = current as Record<string, unknown>;
    if (!Object.prototype.hasOwnProperty.call(record, segment)) {
      return { found: false, value: null };
    }
    current = record[segment];
  }

  if (
    current === null ||
    typeof current === 'string' ||
    typeof current === 'number' ||
    typeof current === 'boolean'
  ) {
    return { found: true, value: current };
  }

  return { found: false, value: null };
}

export function isSafeJsonPath(parsePath: string): boolean {
  return /^\$\.[a-zA-Z0-9_]+(\.[a-zA-Z0-9_]+){0,7}$/.test(parsePath.trim());
}
