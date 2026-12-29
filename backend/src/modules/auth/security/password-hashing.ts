import * as argon2 from "argon2";

import {
    isPasswordLengthValid,
    isPasswordUnicodeValid
} from "./password-policy.js";

const PASSWORD_HASH_OPTIONS = Object.freeze({
    type: argon2.argon2id,
    version: 0x13,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
    hashLength: 32
});

export async function hashPassword(
    password: string
): Promise<string> {
    if (!isPasswordLengthValid(password)) {
        throw new Error(
            "Password does not meet length requirements."
        );
    }

    if (!isPasswordUnicodeValid(password)) {
        throw new Error(
            "Password contains invalid Unicode."
        );
    }

    return argon2.hash(password, PASSWORD_HASH_OPTIONS);
}

export async function verifyPassword(
    password: string,
    storedHash: string
): Promise<boolean> {
    if (!isPasswordUnicodeValid(password)) {
        return false;
    }

    if (!storedHash.startsWith("$argon2id$")) {
        throw new Error(
            "Invalid stored password hash format."
        );
    }

    return argon2.verify(storedHash, password);
}
