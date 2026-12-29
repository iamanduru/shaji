# Password Hashing Architecture

## 1. Overview

Shaji implements Argon2id for secure password storage and
verification using node-argon2 version 0.45.3.

Plaintext passwords are not intended for persistent storage.

## 2. Algorithm Configuration

| Parameter | Selected value |
|---|---|
| Algorithm | Argon2id |
| Version | 1.3 |
| Memory cost | 65536 KiB (64 MiB) |
| Time cost | 3 |
| Parallelism | 4 |
| Salt length | 16 bytes |
| Hash length | 32 bytes |

The selected configuration follows the second recommended
option in RFC 9106.

## 3. Local Benchmark Results

| Configuration | Memory | Iterations | Lanes | Hash | Verify |
|---|---:|---:|---:|---:|---:|
| A | 19 MiB | 2 | 1 | 33 ms | 32 ms |
| B | 32 MiB | 3 | 1 | 78 ms | 84 ms |
| C | 64 MiB | 3 | 1 | 159 ms | 158 ms |
| D | 64 MiB | 3 | 4 | 72 ms | 72 ms |

Results represent median durations across five sequential
operations following a warm-up on the development machine.

Configuration D was selected for its memory cost, alignment
with RFC 9106 and measured local performance.

## 4. Security Design Decisions

- Automatically generated cryptographically random salts.
- Centralized hashing parameters.
- Shared password length and Unicode validation.
- Preservation of valid passwords without trimming.
- Rejection of malformed Unicode sequences.
- Verification of existing Argon2id hashes without enforcing
  new password creation length requirements.
- Separation of validation and cryptographic responsibilities.
- No password or hash logging by the hashing utility.

## 5. Dependency Security

- Argon2 pinned to version 0.45.3.
- Package integrity verified using SHA-512.
- Native Windows x64 binary tested successfully.
- Argon2 installation lifecycle script explicitly denied.
- Strict dependency installation controls preserved.
- Zero reported npm audit vulnerabilities.

## 6. Regression Testing

| Test suite | Result |
|---|---|
| Password policy | 16/16 passed |
| Password hashing | 14/14 passed |
| Total | 30/30 passed |
| TypeScript compilation | Passed |
| Type checking | Passed |

## 7. Remaining Production Considerations

- Benchmark hashing under concurrent production workloads.
- Implement authentication rate limiting and resource controls.
- Implement controlled password rehashing when parameters change.
- Verify native binary compatibility on deployment infrastructure.
- Ensure authentication errors do not disclose credential details.

The hashing utility is implemented and tested. Registration
persistence and authentication endpoints are not yet integrated.

## 8. References

- RFC 9106: https://www.rfc-editor.org/rfc/rfc9106.html
- OWASP Password Storage Cheat Sheet:
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- node-argon2: https://github.com/ranisalt/node-argon2
