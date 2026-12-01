# Sprint Four Acceptance Criteria and Test Cases

## User Story 1: Automatic lost/found matching and notifications

**Story:** As security office staff, I want to request automatic matching for lost and found items so that possible matches are identified and the item owners are notified.

### Acceptance criteria

- **Success:** Given an authenticated security staff member requests matching for an active listing and an open listing of the opposite type scores at least 30, when matching completes, then the match is saved with its score and both listing owners receive a notification describing the possible match.
- **Failure:** Given a user who is not security staff requests matching, when the request is submitted, then the API responds `403`, creates no match or notifications, and leaves listings unchanged.

### Test cases

#### TC1 — Matching listing creates match and notifies both owners

- **Criteria:** Success
- **Preconditions:** Database is migrated; security staff account is authenticated. Community user A owns an active open lost listing: title `Blue backpack`, description `Blue canvas backpack with silver zipper`, category `bag`, color `blue`, brand `Northstar`, location `Library`, event date `2026-11-20`. Community user B owns an active open found listing: title `Found blue backpack`, description `Blue canvas backpack with silver zipper`, category `bag`, color `blue`, brand `Northstar`, location `Library`, event date `2026-11-20`.
- **Steps:**
  1. As security staff, send `POST /api/items/{lostItemId}/match` with a valid bearer token.
  2. Check the response for the matching found listing and a score of at least 30.
  3. As user A and user B, request `GET /api/notifications/mine` with each user's bearer token.
- **Expected result:** The match is persisted with the lost and found item IDs and score. Each owner receives a notification identifying both items and the match score. The API returns a successful response with the match.
- **Actual result:** Not run against a live PostgreSQL database; pending execution.

#### TC2 — Community user cannot request automatic matching

- **Criteria:** Failure
- **Preconditions:** Database is migrated; an authenticated community account owns an active open lost listing and a distinct open found listing is available.
- **Steps:**
  1. As the community user, send `POST /api/items/{lostItemId}/match` with the user's valid bearer token.
  2. Check the match table and both owners' notification lists.
- **Expected result:** The API responds `403 Forbidden`. No match or notifications are created and neither listing is changed.
- **Actual result:** Not run against a live PostgreSQL database; pending execution.

## User Story 2: Community user submits online proof to claim an item

**Story:** As a community user, I want to provide proof of ownership online, such as an image upload or other plausible evidence, so that security staff can review my claim.

### Acceptance criteria

- **Success:** Given an authenticated community user with claiming enabled submits a non-empty ownership explanation and at least one supported proof item for an active open found listing they did not post, when the claim is submitted, then the claim and evidence are saved for staff review and the user receives a successful submission response.
- **Failure:** Given the user submits a file that violates the upload constraints (unsupported file type or larger than 5 MB), when the claim is submitted, then the API rejects the upload with `400`, and no claim or evidence is saved.

### Test cases

#### TC3 — Valid image proof is attached to a claim

- **Criteria:** Success
- **Preconditions:** Database is migrated; community claimant has `can_claim` enabled and did not post the item; the target item is active, open, and found. A valid PNG image smaller than 5 MB is available as `backpack-proof.png`.
- **Steps:**
  1. Sign in as the claimant and open the claim form for the target item.
  2. Enter ownership explanation `The backpack has my initials on the inside tag and matches the zipper damage in my photo.`
  3. Upload `backpack-proof.png` and submit the claim.
  4. Check the response and verify the claim/evidence in My Claims or the staff review list.
- **Expected result:** The API responds `201 Created`; a pending claim with the explanation is stored, and evidence includes a `/uploads/...` path for the uploaded image. Staff can open the evidence.
- **Actual result:** Not run against a live PostgreSQL database; pending execution.

#### TC4 — Oversized image upload is rejected

- **Criteria:** Failure
- **Preconditions:** Database is migrated; claimant and target item meet the same eligibility conditions as TC3. A valid JPEG image of 6 MB is available as `oversized-proof.jpg`.
- **Steps:**
  1. Sign in as the claimant and open the claim form for the target item.
  2. Enter ownership explanation `This is my item.`
  3. Upload `oversized-proof.jpg` and submit the claim.
  4. Check the API response and verify no claim or evidence was stored.
- **Expected result:** The API responds `400 Bad Request` with an upload-size error. No claim or evidence is created.
- **Actual result:** Not run against a live PostgreSQL database; pending execution.
