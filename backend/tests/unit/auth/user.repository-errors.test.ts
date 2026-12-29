import assert from "node:assert/strict";

import { Prisma } from "../../../src/generated/prisma/client.js";

import {
  isDuplicateEmailViolation
} from "../../../src/modules/auth/repositories/user.repository-errors.js";

function createMetadata({
  modelName = "User",
  databaseCode = "23505",
  kind = "UniqueConstraintViolation",
  table = "users",
  index = "users_email_key"
} = {}) {
  return {
    modelName,
    driverAdapterError: {
      cause: {
        originalCode: databaseCode,
        kind,
        table,
        constraint: {
          index
        }
      }
    }
  };
}

function createPrismaError(
  code: string,
  meta?: Record<string, unknown>
) {
  return new Prisma.PrismaClientKnownRequestError(
    "Synthetic database error for testing",
    {
      code,
      clientVersion: Prisma.prismaVersion.client,
      ...(meta === undefined ? {} : { meta })
    }
  );
}

const cases = [
  {
    id: "DB-01",
    name: "Correct email unique constraint violation",
    error: createPrismaError("P2002", createMetadata()),
    expected: true
  },
  {
    id: "DB-02",
    name: "Primary key collision",
    error: createPrismaError(
      "P2002",
      createMetadata({ index: "users_pkey" })
    ),
    expected: false
  },
  {
    id: "DB-03",
    name: "Unrelated unique index",
    error: createPrismaError(
      "P2002",
      createMetadata({ index: "users_username_key" })
    ),
    expected: false
  },
  {
    id: "DB-04",
    name: "Unrelated Prisma model",
    error: createPrismaError(
      "P2002",
      createMetadata({ modelName: "Session" })
    ),
    expected: false
  },
  {
    id: "DB-05",
    name: "Unrelated database table",
    error: createPrismaError(
      "P2002",
      createMetadata({ table: "sessions" })
    ),
    expected: false
  },
  {
    id: "DB-06",
    name: "Different Prisma error code",
    error: createPrismaError("P2039", createMetadata()),
    expected: false
  },
  {
    id: "DB-07",
    name: "Different PostgreSQL error code",
    error: createPrismaError(
      "P2002",
      createMetadata({ databaseCode: "42501" })
    ),
    expected: false
  },
  {
    id: "DB-08",
    name: "Unexpected violation type",
    error: createPrismaError(
      "P2002",
      createMetadata({ kind: "ForeignKeyConstraintViolation" })
    ),
    expected: false
  },
  {
    id: "DB-09",
    name: "Missing error metadata",
    error: createPrismaError("P2002"),
    expected: false
  },
  {
    id: "DB-10",
    name: "Unsupported legacy metadata format",
    error: createPrismaError("P2002", {
      modelName: "User",
      target: ["email"]
    }),
    expected: false
  },
  {
    id: "DB-11",
    name: "Missing constraint metadata",
    error: createPrismaError("P2002", {
      modelName: "User",
      driverAdapterError: {
        cause: {
          originalCode: "23505",
          kind: "UniqueConstraintViolation",
          table: "users"
        }
      }
    }),
    expected: false
  },
  {
    id: "DB-12",
    name: "Plain object imitating Prisma error",
    error: {
      code: "P2002",
      meta: createMetadata()
    },
    expected: false
  },
  {
    id: "DB-13",
    name: "General application error",
    error: new Error("Unexpected application failure"),
    expected: false
  },
  {
    id: "DB-14",
    name: "Null error value",
    error: null,
    expected: false
  },
  {
    id: "DB-15",
    name: "Undefined error value",
    error: undefined,
    expected: false
  }
];

for (const testCase of cases) {
  assert.equal(
    isDuplicateEmailViolation(testCase.error),
    testCase.expected,
    `${testCase.id} failed: ${testCase.name}`
  );

  console.log(`PASS: ${testCase.id} - ${testCase.name}`);
}

console.log(
  `\nAll ${cases.length} database error classification tests passed.`
);