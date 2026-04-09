<!--
SYNC IMPACT REPORT
==================
Version change: (none) → 1.0.0 (initial ratification)

Modified principles: N/A (first version)

Added sections:
  - I. Code Quality
  - II. Testing Standards
  - III. User Experience Consistency
  - IV. Performance Requirements
  - V. Security Rules
  - VI. Database Integrity
  - Quality Gates
  - Governance

Removed sections: N/A

Templates reviewed:
  - .specify/templates/plan-template.md       ✅ aligned (Constitution Check gate present; service layer + TypeScript references apply)
  - .specify/templates/spec-template.md       ✅ aligned (edge cases, FR-xxx requirements, acceptance scenarios cover all six principles)
  - .specify/templates/tasks-template.md      ✅ aligned (security hardening, tests, service tasks all represented in sample phases)

Follow-up TODOs:
  - TODO(RATIFICATION_DATE): Confirm exact project kick-off date if different from 2026-04-06.
-->

# E-Commerce Web Application Constitution

## Core Principles

### I. Code Quality

TypeScript strict mode MUST be enabled (`"strict": true`) in all `tsconfig.json` files across the
project. Usage of the `any` type is PROHIBITED — use `unknown`, proper generics, or explicit type
narrowing instead. All business logic MUST reside in dedicated service layer modules; controllers,
route handlers, and UI components MUST NOT contain business logic directly. Code MUST be written
in reusable, modular units: a function or component that is used in more than one place MUST be
extracted into a shared module. Single-use inline logic is acceptable only at leaf boundaries
(e.g., a one-off event handler) and MUST NOT encapsulate domain rules.

**Rationale**: Strict types eliminate a class of runtime errors that are costly to debug in
production. Service layer separation makes logic independently testable and swap-safe. Modularity
prevents code duplication and drift between similar implementations.

### II. Testing Standards

Every critical business logic path MUST have unit tests covering the happy path, known error
paths, and boundary conditions. All API routes MUST have integration tests that exercise the full
request/response cycle (including middleware). Edge cases MUST be tested explicitly — this
includes but is not limited to: stock limit boundaries (0, 1, max), invalid or malformed input,
and authentication/authorization failures. Test files MUST be co-located or mirrored by feature
and MUST NOT be skipped or commented out in CI.

**Rationale**: Edge cases in e-commerce (overselling, unauthorized access, malformed orders) have
direct financial and legal consequences. Automated coverage at the API boundary prevents
regressions when dependencies change.

### III. User Experience Consistency

All UI components MUST be sourced from or conform to the project's design system. Ad-hoc inline
styles that diverge from the design system are PROHIBITED. Every asynchronous user action MUST
render a loading state while pending and an error state if it fails — "fire and forget" UI is
PROHIBITED. All user-facing forms MUST display inline validation feedback before or on
submission; silent failures are PROHIBITED.

**Rationale**: Inconsistent UI erodes user trust, which directly impacts conversion rates.
Loading and error states prevent users from submitting duplicate orders or interpreting failures
as successes.

### IV. Performance Requirements

React (or equivalent) component renders MUST be scoped to minimize unnecessary re-renders;
`React.memo`, `useMemo`, and `useCallback` MUST be applied where profiling demonstrates a
measurable benefit — they MUST NOT be applied speculatively. Caching MUST be used for data
that is expensive to compute or fetch and changes infrequently (e.g., product catalog, category
trees). API responses MUST return only the fields the client requires; over-fetching via wildcard
selects or unfiltered collections is PROHIBITED.

**Rationale**: Page performance is a direct conversion signal. Unnecessary data in API responses
increases bandwidth cost and exposes schema details unnecessarily.

### V. Security Rules

Every API endpoint MUST validate its input against an explicit schema (e.g., Zod, Joi, or
equivalent) before any business logic executes. All non-public routes MUST enforce authentication
and, where applicable, authorization checks at the middleware or route level — no endpoint MAY
assume the caller is authenticated without verifying it. API responses MUST NOT include sensitive
fields (passwords, hashed credentials, payment tokens, internal IDs used for privilege escalation,
PII beyond what the client legitimately needs). Secrets MUST NOT be committed to version control
and MUST be injected via environment variables.

**Rationale**: Input validation prevents injection and data-corruption attacks. Leaking sensitive
fields in responses is a common OWASP Top 10 vulnerability with regulatory consequences in
e-commerce.

### VI. Database Integrity

Direct database access (raw queries, ORM calls, connection handles) MUST NOT appear outside of
the service layer. All entity relationships MUST be declared with proper foreign key constraints
and validated at the schema level — orphaned records are PROHIBITED. Any operation that modifies
more than one table or that must be atomic MUST be wrapped in a database transaction; partial
writes without rollback capability are PROHIBITED.

**Rationale**: Centralizing DB access in the service layer keeps queries auditable and
replaceable. Transactions prevent inventory corruption (e.g., payment succeeds but order row
fails to insert) which is catastrophic in e-commerce.

## Quality Gates

Every pull request MUST pass the following gates before merge:

- **TypeScript**: `tsc --noEmit` exits with zero errors under strict mode.
- **Linting**: ESLint (or equivalent) exits with zero violations.
- **Unit tests**: All unit tests pass; no test is skipped without a documented reason.
- **Integration tests**: All API integration tests pass against a real (non-mocked) database.
- **Schema validation present**: Any new or modified endpoint MUST include input schema
  validation; reviewer MUST confirm this in the PR checklist.
- **No `any`**: Automated lint rule (`@typescript-eslint/no-explicit-any: error`) enforced in CI.
- **No direct DB access outside service layer**: Reviewers MUST flag any ORM/query code found
  outside `src/services/` (or equivalent service directory).

Complexity violations (justified exceptions) MUST be documented in the `Complexity Tracking`
section of the relevant `plan.md` before merge.

## Governance

This constitution supersedes all prior verbal agreements, inline comments, or ad-hoc conventions
regarding engineering standards for this project. It applies to all contributors, including
contractors and AI-assisted tooling.

**Amendment procedure**: Amendments MUST be proposed as a pull request modifying this file.
The PR description MUST state: (a) which principle is affected, (b) the motivation, and (c) a
migration plan for existing code that would be non-compliant under the new rule. Amendments
require approval from at least one senior maintainer.

**Versioning policy**:
- MAJOR bump: A principle is removed, fundamentally redefined, or a non-negotiable rule is
  relaxed.
- MINOR bump: A new principle or section is added, or existing guidance is materially expanded.
- PATCH bump: Clarifications, typo fixes, or non-semantic wording refinements.

**Compliance review**: Constitution compliance MUST be verified at every pull request review.
Reviewers are responsible for checking the Quality Gates checklist. A quarterly review of this
document is RECOMMENDED to assess whether principles remain appropriate as the project evolves.

**Version**: 1.0.0 | **Ratified**: 2026-04-06 | **Last Amended**: 2026-04-06
