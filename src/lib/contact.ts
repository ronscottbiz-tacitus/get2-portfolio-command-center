// Shared by the panel and POST /api/contact, so both check a message the same way.
export const LIMITS = { name: 100, email: 200, message: 5000 } as const;
export type Fields = { name: string; email: string; message: string };
export type Errors = Partial<Record<keyof Fields, string>>;

export function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.name) e.name = 'Add your name.';
  else if (f.name.length > LIMITS.name) e.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!f.email) e.email = 'Add your email so Ron can reply.';
  else if (f.email.length > LIMITS.email || !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:".]{2,}$/.test(f.email)) e.email = 'Check this email address. It should look like name@company.com.';
  if (!f.message) e.message = 'Write a message.';
  else if (f.message.length > LIMITS.message) e.message = `Keep your message under ${LIMITS.message} characters.`;
  return e;
}
