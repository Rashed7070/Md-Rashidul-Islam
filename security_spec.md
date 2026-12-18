# Music World Security Specification

## 1. Data Invariants
1. User profiles (`/users/{userId}`) contain PII and are readable/writable only by the owning verified user or an administrator.
2. Admin access requires either a verified bootstrap admin email (`rashedrrr898@gmail.com` with `email_verified == true`) or a trusted document at `/admins/{uid}`.
3. Public catalog collections (`/products`, `/categories`, `/licenses`) are readable by everyone, contain no private file download URLs, and are writable only by administrators.
4. Orders (`/orders/{orderId}`) created by customers must start with `status == 'pending'`, `userId == request.auth.uid`, and `paymentProvider != 'admin_grant'`. Customers cannot self-mark orders as `'paid'` or `'refunded'`.
5. Order items (`/orders/{orderId}/items/{itemId}`) must reference an existing parent order owned by the authenticated user and an existing product.
6. Library entitlements (`/library/{entryId}`) cannot be created directly by regular customers — only administrators can grant manual library entitlements (live payment fulfillment validates server-side via signed tokens). Customers may only increment `downloadCount` within `maxDownloads`.
7. Download logs (`/downloads/{downloadId}`) are scoped strictly to `userId == request.auth.uid` or admin.
8. Wishlists (`/wishlists/{wishId}`) are strictly private to the owning user.
9. Newsletter subscriptions (`/newsletter/{subId}`) and contact inquiries (`/contacts/{contactId}`) accept validated submissions while restricting all reads/updates/deletes to administrators.
10. Coupons (`/coupons/{couponId}`) allow single-code `get` lookup for checkout validation and admin-only management/listing.
11. All timestamps (`createdAt`, `updatedAt`, `purchasedAt`, `downloadedAt`) must equal `request.time`.
12. All IDs are bounded to `<= 128` chars matching `^[a-zA-Z0-9_\\-]+$`.

## 2. The Dirty Dozen Malicious Payloads
1. **Self-Admin Escalation**: Customer tries `setDoc('/admins/attacker', { uid: 'attacker', email: 'a@b.com', createdAt: now })` -> DENIED.
2. **Email Spoof Without Verification**: User with `email: 'rashedrrr898@gmail.com'` and `email_verified: false` tries to write `/products/hack` -> DENIED.
3. **PII Blanket Read**: Customer B runs `getDoc('/users/customerA')` -> DENIED.
4. **Order Self-Paid Fraud**: Customer creates `/orders/o1` with `status: 'paid'` -> DENIED.
5. **Order Status Jump**: Customer updates own pending order to `status: 'paid'` -> DENIED.
6. **Self-Grant Library Download**: Customer creates `/library/l1` without admin role -> DENIED.
7. **Shadow Field Injection**: User updates `/users/u1` adding `{ isAdmin: true }` -> DENIED.
8. **ID Poisoning**: Creating `/wishlists/<1500-char-id>` -> DENIED.
9. **Cross-User Query Scrape**: Customer runs unfiltered `getDocs(collection(db, 'orders'))` -> DENIED.
10. **Newsletter PII Harvest**: Non-admin runs `getDocs(collection(db, 'newsletter'))` -> DENIED.
11. **Terminal Order Mutation**: Customer modifies an order whose status is already `'cancelled'` -> DENIED.
12. **Client Timestamp Tampering**: Creating a contact inquiry with `createdAt: '2020-01-01'` instead of `request.time` -> DENIED.
