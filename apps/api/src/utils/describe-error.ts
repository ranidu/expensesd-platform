// Name, code and stack only: other fields of a Postgres error can quote row values.
export const describeError = (error: unknown) => {
  if (!(error instanceof Error)) return String(error);
  const code = 'code' in error ? ` (${String(error.code)})` : '';
  return `${error.stack ?? error.name}${code}`;
};
