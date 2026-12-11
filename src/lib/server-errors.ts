import 'server-only';

const SECRET_ENV_PATTERN =
  /(?:DATABASE_URL|POSTGRES.*URL|PASSWORD|_PASS$|_SECRET$|_TOKEN$|_KEY$|_SALT$)/i;

function redactSecrets(message: string): string {
  let redacted = message.replace(/postgres(?:ql)?:\/\/[^\s"'<>]+/gi, '[REDACTED_DATABASE_URL]');

  for (const [name, value] of Object.entries(process.env)) {
    if (value && SECRET_ENV_PATTERN.test(name)) {
      redacted = redacted.split(value).join('[REDACTED]');
    }
  }

  return redacted;
}

function errorDetails(error: Error, depth = 0): Record<string, unknown> {
  const code =
    'code' in error && (typeof error.code === 'string' || typeof error.code === 'number')
      ? error.code
      : undefined;
  const cause = error.cause;

  return {
    name: error.name,
    message: redactSecrets(error.message),
    ...(code !== undefined ? { code } : {}),
    ...(depth < 3 && cause instanceof Error
      ? { cause: errorDetails(cause, depth + 1) }
      : {}),
  };
}

export function logServerError(context: string, error: unknown): void {
  if (!(error instanceof Error)) {
    console.error(context, { name: 'UnknownError', message: 'A non-Error value was thrown.' });
    return;
  }

  console.error(context, errorDetails(error));
}
