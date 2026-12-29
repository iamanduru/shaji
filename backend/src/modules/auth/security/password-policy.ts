import { Buffer } from "node:buffer";

export const PASSWORD_MIN_LENGTH = 15;
export const PASSWORD_MAX_LENGTH = 128;

export function getPasswordLength(password: string): number {
    return Array.from(password).length;
}

export function isPasswordLengthValid(password: string): boolean {
    const length = getPasswordLength(password);

    return (
        length >= PASSWORD_MIN_LENGTH &&
        length <= PASSWORD_MAX_LENGTH
    );
}

export function isPasswordUnicodeValid(password: string): boolean {
    return Buffer.from(password, "utf8")
        .toString("utf8") === password;
}
