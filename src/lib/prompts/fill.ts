/** Подставляет {{name}} и {{name | 'default'}}. Неизвестные плейсхолдеры остаются как есть. */
export function fillTemplate(
  template: string,
  vars: Record<string, string | undefined>,
): string {
  return template.replace(
    /\{\{\s*([a-zA-Z0-9_]+)(?:\s*\|\s*'([^']*)')?\s*\}\}/g,
    (match, name: string, fallback: string | undefined) => {
      const value = vars[name];
      if (value && value.length > 0) return value;
      if (fallback !== undefined) return fallback;
      return match;
    },
  );
}
