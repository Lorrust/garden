function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function generateNoteId(title: string, date = new Date()): string {
  const slug = toSlug(title) || "note";
  return `${formatDate(date)}-${slug}`;
}

export function generateTodayId(date = new Date()): string {
  return `${formatDate(date)}-daily`;
}
