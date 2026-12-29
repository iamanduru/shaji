import { z } from "zod";

import { normalizeEmail } from "../utils/normalize-email.js";

import {
    getPasswordLength,
    isPasswordUnicodeValid,
    PASSWORD_MIN_LENGTH,
    PASSWORD_MAX_LENGTH
} from "../security/password-policy.js";

const normalizedEmailSchema = z
    .string()
    .min(1, "Email is required.")
    .max(320, "Email must not exceed 320 characters.")
    .transform(normalizeEmail)
    .pipe(
        z
            .string()
            .min(1, "Email is required.")
            .max(320, "Email must not exceed 320 characters.")
            .email("Email must be a valid email address.")
    );

const passwordSchema = z
    .string()
    .min(1, "Password is required.")
    .refine(
        (password) =>
            getPasswordLength(password) >= PASSWORD_MIN_LENGTH,
        {
            message: `Password must contain at least ${PASSWORD_MIN_LENGTH} characters.`
        }
    )
    .refine(
        (password) =>
            getPasswordLength(password) <= PASSWORD_MAX_LENGTH,
        {
            message: `Password must not exceed ${PASSWORD_MAX_LENGTH} characters.`
        }
    )
    .refine(isPasswordUnicodeValid, {
        message: "Password contains invalid Unicode."
    });

export const registerSchema = z
    .object({
        email: normalizedEmailSchema,
        password: passwordSchema
    })
    .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
