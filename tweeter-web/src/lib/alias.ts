export function normalizeAlias(alias: string): string {
  return alias.startsWith("@") ? alias.slice(1) : alias;
}

export function formatAlias(alias: string): string {
  return `@${normalizeAlias(alias)}`;
}
