# Registration Disabled - Rollback Instructions

## Overview
Registration has been temporarily disabled across the entire application. This document explains how to quickly re-enable it.

## Files Modified

### 1. `/src/app/register/page.tsx`
**What was changed:** Registration page now redirects to login

**How to rollback:**
1. Remove the redirect function at the top
2. Uncomment the block marked `ORIGINAL_REGISTER_PAGE`
3. Remove the `REGISTRATION_DISABLED_TEMPORARILY` comment block

### 2. `/src/app/api/register/route.ts`
**What was changed:** API endpoint returns 403 Forbidden

**How to rollback:**
1. Comment out or delete the new `POST` function that returns 403
2. Uncomment the block marked `DISABLED_ORIGINAL_REGISTER_API`
3. Rename `POST_DISABLED` back to `POST`
4. Rename `ensureUsersTable_DISABLED` back to `ensureUsersTable`
5. Remove the `REGISTRATION_API_DISABLED_TEMPORARILY` comment block

### 3. `/src/app/login/page.tsx`
**What was changed:** Registration link removed, replaced with disabled message

**How to rollback:**
1. Delete the "Registration is currently disabled" message
2. Uncomment the registration link paragraph marked with `REGISTRATION_LINK_DISABLED_TEMPORARILY`

### 4. `/src/middleware.ts`
**What was changed:** Added comments indicating registration is disabled

**How to rollback:**
1. Remove the inline comments about `REGISTRATION_DISABLED` from `PUBLIC_ROUTES`
2. Remove the note about `/register` being disabled in the middleware logic

## Quick Rollback Checklist

- [ ] Restore `src/app/register/page.tsx`
- [ ] Restore `src/app/api/register/route.ts`
- [ ] Restore registration link in `src/app/login/page.tsx`
- [ ] Clean up comments in `src/middleware.ts`
- [ ] Test registration flow: `/register` → create account → auto-login to dashboard
- [ ] Delete this file (`REGISTRATION_DISABLED.md`)

## Testing After Rollback

1. Navigate to `/register`
2. Create a test account
3. Verify redirect to dashboard
4. Check that points table entry is created
5. Confirm JWT cookie is set correctly
6. Test login with the new account

## Notes

- Registration was disabled for platform maintenance/control
- All user authentication and session logic remains intact
- Existing users can still log in normally
- Database tables (users, points, notifications) are unaffected
