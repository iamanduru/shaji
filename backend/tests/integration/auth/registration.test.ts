import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ZodError } from "zod";

import { env } from "../../../src/config/env.js";
import { prisma } from "../../../src/lib/prisma.js";
import { Prisma } from "../../../src/generated/prisma/client.js";

import { registerUser } from "../../../src/modules/auth/services/register.service.js";
import { verifyPassword } from "../../../src/modules/auth/security/password-hashing.js";

async function getStoredUser(email: string) {
  return prisma.user.findUniqueOrThrow({
    where: { email },
    select: {
      id: true,
      email: true,
      passwordHash: true,
      status: true,
      emailVerifiedAt: true,
      updatedAt: true
    }
  });
}

async function main(): Promise<void> {
  const runId = randomUUID();

  const email = `registration-${runId}@example.invalid`;
  const concurrentEmail = `concurrent-${runId}@example.invalid`;
  const rejectedEmail = `rejected-${runId}@example.invalid`;

  const testEmails = [
    email,
    concurrentEmail,
    rejectedEmail
  ];

  const password = "Shaji integration test passphrase";
  const alternativePassword = "Different integration test passphrase";

  let cleanupEnabled = false;

  try {
    // RG-01: Verify the database target and runtime privileges.

    const hostname = new URL(env.DATABASE_URL).hostname;

    assert.ok(
      ["localhost", "127.0.0.1", "[::1]"].includes(hostname),
      "Integration tests require a local database."
    );

    const sessions = await prisma.$queryRaw<
      Array<{
        database_name: string;
        database_role: string;
        can_create: boolean;
        can_read_migrations: boolean;
        public_schema_usage: boolean;
      }>
    >`
      SELECT
        current_database()::text AS database_name,
        current_user::text AS database_role,

        has_schema_privilege(
          current_user, 'app', 'CREATE'
        ) AS can_create,

        has_table_privilege(
          current_user, 'app._prisma_migrations', 'SELECT'
        ) AS can_read_migrations,

        has_schema_privilege(
          current_user, 'public', 'USAGE'
        ) AS public_schema_usage
    `;

    const session = sessions[0];

    assert.ok(session);
    assert.equal(session.database_name, "shaji");
    assert.equal(session.database_role, "shaji_app");
    assert.equal(session.can_create, false);
    assert.equal(session.can_read_migrations, false);
    assert.equal(session.public_schema_usage, false);

    assert.equal(
      await prisma.user.count({
        where: {
          email: { in: testEmails }
        }
      }),
      0
    );

    cleanupEnabled = true;

    console.log("PASS: RG-01 - Database identity and least privilege");

    // RG-02: Register a valid account.

    const registration = await registerUser({
      email: `  ${email.toUpperCase()}  `,
      password
    });

    if (registration.outcome !== "created") {
      throw new Error("Valid registration failed.");
    }

    console.log("PASS: RG-02 - Valid registration");

    // RG-03: Verify canonical email.

    assert.equal(registration.user.email, email);

    console.log("PASS: RG-03 - Email normalization");

    // RG-04: Verify secure account defaults.

    assert.equal(
      registration.user.status,
      "PENDING_VERIFICATION"
    );

    assert.equal(registration.user.emailVerifiedAt, null);

    console.log("PASS: RG-04 - Secure account defaults");

    // RG-05: Verify sensitive fields are excluded.

    assert.ok(!("password" in registration.user));
    assert.ok(!("passwordHash" in registration.user));

    console.log("PASS: RG-05 - Sensitive fields excluded");

    // RG-06: Verify actual password storage.

    const storedUser = await getStoredUser(email);

    assert.equal(storedUser.id, registration.user.id);

    assert.ok(storedUser.passwordHash !== password);

    assert.ok(
      storedUser.passwordHash.startsWith("$argon2id$")
    );

    assert.equal(
      await verifyPassword(password, storedUser.passwordHash),
      true
    );

    console.log("PASS: RG-06 - Argon2id password storage");

    // RG-07: Reject duplicate registration internally.

    const duplicate = await registerUser({
      email,
      password: alternativePassword
    });

    assert.deepEqual(duplicate, {
      outcome: "duplicate_email"
    });

    console.log("PASS: RG-07 - Duplicate email handling");

    // RG-08: Verify normalization prevents duplicate bypass.

    const mixedCaseDuplicate = await registerUser({
      email: ` ${email.toUpperCase()} `,
      password: alternativePassword
    });

    assert.deepEqual(mixedCaseDuplicate, {
      outcome: "duplicate_email"
    });

    console.log("PASS: RG-08 - Mixed-case duplicate handling");

    // RG-09: Verify the original account remains unchanged.

    const unchangedUser = await getStoredUser(email);

    assert.equal(unchangedUser.id, storedUser.id);

    assert.ok(
      unchangedUser.passwordHash === storedUser.passwordHash
    );

    assert.equal(unchangedUser.status, storedUser.status);

    assert.equal(
      unchangedUser.updatedAt.getTime(),
      storedUser.updatedAt.getTime()
    );

    assert.equal(
      await prisma.user.count({
        where: { email }
      }),
      1
    );

    console.log("PASS: RG-09 - Existing account preserved");

    // RG-10: Verify concurrent registrations.

    const concurrentResults = await Promise.allSettled([
      registerUser({
        email: concurrentEmail,
        password
      }),
      registerUser({
        email: concurrentEmail.toUpperCase(),
        password: alternativePassword
      })
    ]);

    for (const result of concurrentResults) {
      if (result.status === "rejected") {
        throw result.reason;
      }
    }

    const createdCount = concurrentResults.filter(
      (result) =>
        result.status === "fulfilled" &&
        result.value.outcome === "created"
    ).length;

    const duplicateCount = concurrentResults.filter(
      (result) =>
        result.status === "fulfilled" &&
        result.value.outcome === "duplicate_email"
    ).length;

    assert.equal(createdCount, 1);
    assert.equal(duplicateCount, 1);

    assert.equal(
      await prisma.user.count({
        where: { email: concurrentEmail }
      }),
      1
    );

    console.log("PASS: RG-10 - Concurrent registration safety");

    // RG-11: Reject invalid passwords.

    await assert.rejects(
      () =>
        registerUser({
          email: rejectedEmail,
          password: "short"
        }),
      ZodError
    );

    console.log("PASS: RG-11 - Invalid password rejected");

    // RG-12: Reject unauthorized account attributes.

    await assert.rejects(
      () =>
        registerUser({
          email: rejectedEmail,
          password,
          role: "ADMIN",
          status: "ACTIVE"
        }),
      ZodError
    );

    assert.equal(
      await prisma.user.count({
        where: { email: rejectedEmail }
      }),
      0
    );

    console.log("PASS: RG-12 - Privilege injection rejected");

  } finally {
    try {
      // RG-13: Remove only this test run's generated accounts.

      if (cleanupEnabled) {
        await prisma.user.deleteMany({
          where: {
            email: { in: testEmails }
          }
        });

        const remainingRecords = await prisma.user.count({
          where: {
            email: { in: testEmails }
          }
        });

        assert.equal(remainingRecords, 0);

        console.log("PASS: RG-13 - Test records cleaned up");
      }
    } finally {
      await prisma.$disconnect();
    }
  }

  console.log(
    "\nAll 13 registration integration tests passed."
  );
}

main().catch((error: unknown) => {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(
      "Integration test failed:",
      error.name,
      error.code
    );
  } else {
    console.error(
      "Integration test failed:",
      error instanceof Error ? error.name : "UnknownError"
    );
  }

  process.exitCode = 1;
});