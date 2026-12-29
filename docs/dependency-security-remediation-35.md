# Dependency Security Remediation Report

- **Project:** Shaji
- **Issue:** #35
- **Date:** 29 December 2026
- **Branch:** fix/dependency-security
- **Status:** Remediation implemented and verified

## 1. Background

A dependency security assessment conducted before introducing
Argon2id password hashing identified 10 reported vulnerabilities
in Shaji's backend dependency tree.

The assessment was expanded to include transitive dependency
analysis, runtime compatibility, installation lifecycle scripts,
package integrity verification and regression testing.

## 2. Initial Vulnerability Assessment

| Severity | Initial findings |
|---|---:|
| Critical | 1 |
| High | 7 |
| Moderate | 2 |
| Total | 10 |

Affected dependencies included both application dependencies
and transitive dependencies introduced through development tooling.

## 3. Remediation Summary

| Dependency | Previous version | Remediated version |
|---|---|---|
| prisma | 7.10.0 | 7.10.1 |
| @prisma/client | 7.10.0 | 7.10.1 |
| @prisma/adapter-pg | 7.10.0 | 7.10.1 |
| cross-spawn | 7.0.6 | 7.1.2 |
| body-parser | 2.3.0 | 2.4.0 |
| deepmerge-ts | 7.1.5 | 8.0.2 |
| mysql2 | 3.15.3 | 3.27.0 |
| effect | 3.20.0 | 3.22.1 |
| fast-uri | 3.1.8 | 3.1.9 |
| qs | 6.16.0 | 6.17.2 |
| zod | 4.6.5 | 4.6.7 |
| @types/node | 26.6.1 | 24.19.5 |

Node.js type definitions were aligned with the Node.js 24 runtime.

No forced upgrades or application framework major-version migrations
were performed.

## 4. Transitive Dependency Management

Prisma 7.10.1 retained vulnerable versions of mysql2 and effect
through exact upstream dependency declarations.

Scoped npm overrides were introduced to resolve these findings
while preserving the Prisma 7 architecture.

The overrides are temporary compatibility measures and should
be reviewed when upstream dependencies are corrected.

## 5. Software Supply-Chain Security

### 5.1 Lifecycle Script Inspection

Package archives were downloaded without executing lifecycle
scripts and inspected before authorization.

| Package | Lifecycle | Decision |
|---|---|---|
| prisma@7.10.1 | preinstall | Approved |
| @prisma/engines@7.10.1 | postinstall | Approved |
| esbuild@0.28.2 | postinstall | Denied |

The Prisma scripts support runtime compatibility validation
and schema engine provisioning.

The esbuild installation script was denied because the
platform-specific executable was already available through
its optional dependency.

### 5.2 Package Integrity Verification

SHA-512 hashes of all three reviewed package archives were
calculated and compared against package-lock.json.

All three integrity comparisons matched successfully.

This verifies artifact consistency with the lockfile, not
the independent trustworthiness of package publishers.

### 5.3 Installation Execution Controls

Version-specific installation script permissions were
established through npm's allowScripts configuration.

A clean installation using strict lifecycle script enforcement
completed successfully.

Approved Prisma scripts executed, while the denied esbuild
script was skipped.

The esbuild executable remained functional.

## 6. Regression Testing

| Verification | Result |
|---|---|
| Clean dependency installation | Passed |
| Full npm audit | 0 reported vulnerabilities |
| Production dependency audit | 0 reported vulnerabilities |
| Prisma Client generation | Passed |
| TypeScript compilation | Passed |
| Type checking | Passed |
| Password validation regression tests | 13/13 passed |
| Prisma schema validation | Passed |
| Database migration status | Up to date |
| Runtime database connectivity | Passed |
| Least-privilege database access | Passed |
| HTTP health endpoint | 200 OK |
| HTTP security headers | Present |
| Request correlation and structured logging | Passed |
| Graceful HTTP server shutdown | Passed |
| Database connection shutdown | Passed |

The runtime database role remained shaji_app.

Access to migration history and application schema creation
privileges remained denied.

No database schema changes were required.

## 7. Residual Risks and Follow-Up

- Dependency overrides must be monitored and removed when
  compatible upstream fixes become available.
- Zero npm audit findings do not guarantee the absence of
  undiscovered vulnerabilities.
- Lifecycle script reviews were targeted inspections, not
  exhaustive audits of all transitive source code.
- Strict lifecycle script enforcement should be incorporated
  into the future CI/CD pipeline.
- Production artifact isolation remains a deployment-stage
  requirement.
- The deprecated npm msvs-version environment configuration
  warning remains a separate, non-blocking maintenance item.

## 8. Conclusion

The remediation reduced reported npm audit findings from
10 to zero while preserving application functionality,
database access restrictions and migration compatibility.

The backend is ready to resume the planned Argon2id password
hashing implementation.