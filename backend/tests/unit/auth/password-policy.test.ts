import assert from "node:assert/strict";

import { registerSchema } from "../../../src/modules/auth/schemas/register.schema.js";

const email = "test@example.com";

function testPassword(
    id: string,
    name: string,
    password: unknown,
    expected: boolean
): void {
    const result = registerSchema.safeParse({
        email,
        password
    });

    assert.equal(
        result.success,
        expected,
        `${id} failed: ${name}`
    );

    if (result.success) {
        assert.equal(
            result.data.password,
            password,
            "Password was unexpectedly modified"
        );
    }

    console.log(`PASS: ${id} - ${name}`);
}

testPassword("PW-01", "Empty password", "", false);

testPassword("PW-02", "14 characters", "a".repeat(14), false);

testPassword("PW-03", "15 characters", "a".repeat(15), true);

testPassword("PW-04", "128 characters", "a".repeat(128), true);

testPassword("PW-05", "129 characters", "a".repeat(129), false);

testPassword(
    "PW-06",
    "Lowercase passphrase",
    "riverlanternmeadoworbit",
    true
);

testPassword(
    "PW-07",
    "Spaces within password",
    "river lantern meadow orbit",
    true
);

testPassword(
    "PW-08",
    "Surrounding spaces preserved",
    "  My secure passphrase  ",
    true
);

testPassword(
    "PW-09",
    "15 Unicode emoji code points",
    "\u{1F512}".repeat(15),
    true
);

testPassword(
    "PW-10",
    "14 Unicode emoji code points",
    "\u{1F512}".repeat(14),
    false
);

testPassword("PW-11", "Numeric password", 123456789, false);

testPassword("PW-12", "Missing password", undefined, false);

const injectionResult = registerSchema.safeParse({
    email,
    password: "river lantern meadow orbit",
    role: "ADMIN"
});

assert.equal(injectionResult.success, false);

console.log("PASS: PW-13 - Unauthorized role injection");

testPassword(
    "PW-14",
    "Unpaired high surrogate",
    "a".repeat(15) + "\uD800",
    false
);

testPassword(
    "PW-15",
    "Unpaired low surrogate",
    "a".repeat(15) + "\uDC00",
    false
);

testPassword(
    "PW-16",
    "Valid Unicode replacement character",
    "a".repeat(15) + "\uFFFD",
    true
);

console.log("\nAll 16 password validation tests passed.");
