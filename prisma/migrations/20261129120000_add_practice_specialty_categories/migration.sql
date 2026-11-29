-- Platform support for four additional practice types.
-- Additive. Existing ServiceCategory values and stored rows are unchanged.
-- New values are appended. Do not reorder or use them in this migration.
-- PostgreSQL cannot remove an enum value. Rolling the application back is
-- safe only while no row stores one of these values.
-- Do not apply this migration to production from this change.

ALTER TYPE "ServiceCategory" ADD VALUE 'ORAL_SURGERY';
ALTER TYPE "ServiceCategory" ADD VALUE 'PODIATRY';
ALTER TYPE "ServiceCategory" ADD VALUE 'DERMATOLOGY';
ALTER TYPE "ServiceCategory" ADD VALUE 'OPHTHALMOLOGY';
