import { prisma } from "../../../lib/prisma.js";
import type { Prisma } from "../../../generated/prisma/client.js";

import { isDuplicateEmailViolation } from "./user.repository-errors.js";

export interface CreatePendingUserInput {
  email: string;
  passwordHash: string;
}

const pendingUserSelect = {
  id: true,
  email: true,
  status: true,
  emailVerifiedAt: true,
  createdAt: true
} as const satisfies Prisma.UserSelect;

export type PendingUser = Prisma.UserGetPayload<{
  select: typeof pendingUserSelect;
}>;

export type CreatePendingUserResult =
  | {
      outcome: "created";
      user: PendingUser;
    }
  | {
      outcome: "duplicate_email";
    };

export async function createPendingUser(
  input: CreatePendingUserInput
): Promise<CreatePendingUserResult> {
  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: input.passwordHash
      },
      select: pendingUserSelect
    });

    return {
      outcome: "created",
      user
    };
  } catch (error) {
    if (isDuplicateEmailViolation(error)) {
      return {
        outcome: "duplicate_email"
      };
    }

    throw error;
  }
}