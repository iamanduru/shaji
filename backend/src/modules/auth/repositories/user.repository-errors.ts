import { Prisma } from "../../../generated/prisma/client.js";

interface UniqueConstraintMetadata {
  modelName?: string;

  driverAdapterError?: {
    cause?: {
      originalCode?: string;
      kind?: string;
      table?: string;
      constraint?: {
        index?: string;
      };
    };
  };
}

export function isDuplicateEmailViolation(
  error: unknown
): boolean {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false;
  }

  const metadata = error.meta as
    | UniqueConstraintMetadata
    | undefined;

  const cause = metadata?.driverAdapterError?.cause;

  return (
    metadata?.modelName === "User" &&
    cause?.originalCode === "23505" &&
    cause?.kind === "UniqueConstraintViolation" &&
    cause?.table === "users" &&
    cause?.constraint?.index === "users_email_key"
  );
}