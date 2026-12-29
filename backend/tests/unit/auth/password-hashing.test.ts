import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import * as argon2 from "argon2";

import {
    hashPassword,
    verifyPassword
} from "../../../src/modules/auth/security/password-hashing.js";

async function runTests(): Promise<void> {
    const password = "  Shaji test passphrase 2026  ";

    const hash1 = await hashPassword(password);
    const hash2 = await hashPassword(password);

    // PH-01: Algorithm and configuration
    assert.match(
        hash1,
        /^\$argon2id\$v=19\$m=65536,t=3,p=4\$/
    );
    console.log("PASS: PH-01 - Argon2id configuration");

    // PH-02: Randomized hashing
    assert.notEqual(hash1, hash2);
    assert.notEqual(
        hash1.split("$")[4],
        hash2.split("$")[4]
    );
    console.log("PASS: PH-02 - Unique random salts");

    // PH-03: Salt and hash lengths
    const salt = hash1.split("$")[4]!;
    const digest = hash1.split("$")[5]!;

    assert.equal(Buffer.from(salt, "base64").length, 16);
    assert.equal(Buffer.from(digest, "base64").length, 32);
    console.log("PASS: PH-03 - Salt and hash lengths");

    // PH-04: Plaintext exclusion
    assert.ok(!hash1.includes(password));
    console.log("PASS: PH-04 - Plaintext not included");

    // PH-05: Correct password
    assert.equal(
        await verifyPassword(password, hash1),
        true
    );
    console.log("PASS: PH-05 - Correct password");

    // PH-06: Incorrect password
    assert.equal(
        await verifyPassword("incorrect password", hash1),
        false
    );
    console.log("PASS: PH-06 - Incorrect password");

    // PH-07: Password preservation
    assert.equal(
        await verifyPassword(password.trim(), hash1),
        false
    );

    assert.equal(
        await verifyPassword(password.toLowerCase(), hash1),
        false
    );
    console.log("PASS: PH-07 - Spaces and case preserved");

    // PH-08: Unicode passwords
    const unicodePassword = "\u{1F512}".repeat(15);
    const unicodeHash = await hashPassword(unicodePassword);

    assert.equal(
        await verifyPassword(unicodePassword, unicodeHash),
        true
    );
    console.log("PASS: PH-08 - Unicode password");

    // PH-09: Valid length boundaries
    await hashPassword("a".repeat(15));
    await hashPassword("a".repeat(128));
    console.log("PASS: PH-09 - Valid length boundaries");

    // PH-10: Invalid length boundaries
    await assert.rejects(
        () => hashPassword("a".repeat(14))
    );

    await assert.rejects(
        () => hashPassword("a".repeat(129))
    );
    console.log("PASS: PH-10 - Invalid length boundaries");

    // PH-11: Malformed Unicode
    const malformedPassword = "a".repeat(15) + "\uD800";
    const replacementPassword = "a".repeat(15) + "\uFFFD";

    await assert.rejects(
        () => hashPassword(malformedPassword),
        /invalid Unicode/
    );

    const replacementHash = await hashPassword(
        replacementPassword
    );

    assert.equal(
        await verifyPassword(malformedPassword, replacementHash),
        false
    );

    console.log("PASS: PH-11 - Malformed Unicode rejected");

    // PH-12: Legacy hash compatibility
    const legacyHash = await argon2.hash("legacy", {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1
    });

    assert.equal(
        await verifyPassword("legacy", legacyHash),
        true
    );
    console.log("PASS: PH-12 - Legacy hash compatibility");

    // PH-13: Unsupported hash format
    await assert.rejects(
        () => verifyPassword(password, "invalid-hash"),
        /Invalid stored password hash format/
    );
    console.log("PASS: PH-13 - Unsupported hash format");

    // PH-14: Malformed Argon2id hash
    await assert.rejects(
        () => verifyPassword(password, "$argon2id$")
    );
    console.log("PASS: PH-14 - Malformed Argon2id hash");

    console.log(
        "\nAll 14 password hashing security tests passed."
    );
}

runTests().catch((error) => {
    console.error("Password hashing tests failed:", error);
    process.exitCode = 1;
});