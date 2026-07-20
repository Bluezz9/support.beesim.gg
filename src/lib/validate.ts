/** Strips control characters and trims. React escapes HTML on render. */
export function sanitizeText(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim();
}

export function validateTicketInput(fields: {
  in_game_name: string;
  category: string;
  subject: string;
  description: string;
}): string | null {
  const { in_game_name, category, subject, description } = fields;
  if (!in_game_name || in_game_name.length > 32)
    return "In-game name is required (max 32 characters).";
  if (!["bug", "staff_report", "general", "store_issues"].includes(category))
    return "Please choose a valid category.";
  if (!subject || subject.length > 100)
    return "Subject is required (max 100 characters).";
  if (!description || description.length < 20 || description.length > 2000)
    return "Description must be between 20 and 2000 characters.";
  return null;
}
