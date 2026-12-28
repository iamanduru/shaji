import assert from "node:assert/strict";

import { registerSchema } from "../../../src/modules/auth/schemas/register.schema.js";

const email = "test@example.com";

const cases = [
  {
    id: "PW-01",
    name: "Empty password",
    password: "",
    expected: false
  },
  {
    id: "PW-02",
    name: "14 characters",
    password: "a".repeat(14),
    expected: false
  },
  {
    id: "PW-03",
    name: "15 characters",
    password: "a".repeat(15),
    expected: true
  },
  {
    id: "PW-04",
    name: "128 characters",
    password: "a".repeat(128),
    expected: true
  },
  {
    id: "PW-05",
    name: "129 characters",
    password: "a".repeat(129),
    expected: false
  },
  {
    id: "PW-06",
    name: "Lowercase passphrase",
    password: "riverlanternmeadoworbit",
    expected: true
  },
  {
    id: "PW-07",
    name: "Spaces within password",
    password: "river lantern meadow orbit",
    expected: true
  },
  {
    id: "PW-08",
    name: "Surrounding spaces preserved",
    password: "  My secure passphrase  ",
    expected: true
  },
  {
    id: "PW-09",
    name: "15 Unicode emoji code points",
    password: "\u{1F512}".repeat(15),
    expected: true
  },
  {
    id: "PW-10",
    name: "14 Unicode emoji code points",
    password: "\u{1F512}".repeat(14),
    expected: false
  },
  {
    id: "PW-11",
    name: "Numeric password",
    password: 123456789,
    expected: false
  },
  {
    id: "PW-12",
    name: "Missing password",
    password: undefined,
    expected: false
  }
];

for (const testCase of cases) {
  const result = registerSchema.safeParse({
    email,
    password: testCase.password
  });

  assert.equal(
    result.success,
    testCase.expected,
    `${testCase.id} failed: ${testCase.name}`
  );

  if (result.success) {
    assert.equal(
      result.data.password,
      testCase.password,
      "Password was unexpectedly modified"
    );
  }

  console.log(`PASS: ${testCase.id} - ${testCase.name}`);
}

const injectionResult = registerSchema.safeParse({
  email,
  password: "river lantern meadow orbit",
  role: "ADMIN"
});

assert.equal(injectionResult.success, false);

console.log("PASS: PW-13 - Unauthorized role injection");

console.log("\nAll 13 password validation tests passed.");