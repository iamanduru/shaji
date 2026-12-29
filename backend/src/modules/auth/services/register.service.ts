import { registerSchema } from "../schemas/register.schema.js";
import { hashPassword } from "../security/password-hashing.js";
import { createPendingUser } from "../repositories/user.repository.js";

export async function registerUser(input: unknown) {
    const validatedInput = registerSchema.parse(input);

    const passwordHash = await hashPassword(
        validatedInput.password
    );

    return createPendingUser({
        email: validatedInput.email,
        passwordHash
    });
}