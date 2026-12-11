type DatabaseEnvironment = {
  DATABASE_URL?: string;
  DEO_DATABASE_URL?: string;
};

export function getDatabaseUrl(
  environment?: DatabaseEnvironment
): string | undefined {
  const variables = environment ?? {
    DATABASE_URL: process.env.DATABASE_URL,
    DEO_DATABASE_URL: process.env.DEO_DATABASE_URL,
  };
  return variables.DATABASE_URL || variables.DEO_DATABASE_URL;
}
