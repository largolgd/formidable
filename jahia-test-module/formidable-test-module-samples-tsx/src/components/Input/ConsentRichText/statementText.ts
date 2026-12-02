const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const decodeEntity = (match: string, entity: string): string => {
  if (entity.startsWith("#")) {
    const code = entity[1] === "x" || entity[1] === "X"
      ? Number.parseInt(entity.slice(2), 16)
      : Number.parseInt(entity.slice(1), 10);
    return Number.isNaN(code) ? match : String.fromCodePoint(code);
  }
  return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
};

/**
 * The text of a rich text value, as submitted by the consent checkbox: tags dropped (a block or a
 * line break leaving a space), entities decoded, whitespace collapsed. Rendered on the server, where
 * there is no DOM to parse it.
 */
export const statementText = (html: string | undefined): string =>
  (html ?? "")
    .replace(/<br\s*\/?>|<\/(?:p|div|li|h[1-6])>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, decodeEntity)
    .replace(/\s+/g, " ")
    .trim();
