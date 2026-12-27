import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const at = (name) => timestamp(name, { withTimezone: true });

// ---------- People and spaces (docs/design/ACCOUNTS.md sections 1-4) ----------
// Every table that holds a couple's data carries `space_id`, and every query on it goes through
// db.forSpace(spaceId) (server/db/space.js). Who did something is a user id; seats (`a`/`b`) only
// where a stable order matters (who moves first, colours). Sign-in, pairing, leaving and
// deletion (phase 2c) live in server/auth/ and server/lib/{invites,spaceLife,account}.js.

/** One row per person. No name or email (ACCOUNTS.md decisions 1 and 2). */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  status: text("status").notNull().default("active"), // active | suspended | deleting | deleted
  // The phone's IANA time zone, which it saves by itself (src/lib/ownZone.js); it sets "your day".
  // Null (not said yet): days go by shared/timeZone.js DEFAULT_TZ, and there are no quiet hours.
  tz: text("tz"),
  // Quiet hours in local time, "HH:MM"; both null means off.
  quietStart: text("quiet_start").default("22:00"),
  quietEnd: text("quiet_end").default("08:00"),
  accountKey: text("account_key"), // the public account key (ENCRYPTION.md section 2), from phase 3
  ageConfirmedAt: at("age_confirmed_at"),
  // Locked notifications (ENCRYPTION.md decision 5): "something new ♡", cards behind Face ID,
  // neutral widgets. Off by default; each person's own, on all their devices.
  lockedNotifications: boolean("locked_notifications").notNull().default(false),
  // Face ID when the app opens (phase 2d's open call). Off by default.
  appLock: boolean("app_lock").notNull().default(false),
  // The terms this person agreed to (lists/100 A6, the legal audit's gap 6): the version of
  // server/content/pages/terms.md when the account was made (server/pages.js termsVersion: its
  // date, then the text's fingerprint), and when. Set once, at sign-up; null for accounts made
  // before lists/100.
  termsVersion: text("terms_version"),
  termsAcceptedAt: at("terms_accepted_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** How a person signs in: Apple's stable `sub`, or a passkey. Several of each are allowed. */
export const userIdentities = pgTable(
  "user_identities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    method: text("method").notNull(), // apple | passkey
    appleSub: text("apple_sub").unique(),
    credentialId: text("credential_id").unique(),
    publicKey: text("public_key"),
    counter: integer("counter"),
    transports: jsonb("transports"),
    createdAt: createdAt(),
    lastUsedAt: at("last_used_at"),
  },
  (t) => [index("user_identities_user").on(t.userId)],
);

/** One row per install that signed in; its id is the MLS device id. At most 5 active per person. */
export const devices = pgTable(
  "devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    platform: text("platform").notNull(), // ios | web
    label: text("label").notNull().default("iPhone"),
    appVersion: text("app_version"),
    osVersion: text("os_version"),
    pushToken: text("push_token"),
    pushEnv: text("push_env"), // production | development
    // iOS 26 WidgetKit push updates (push/widgets.js): the widgets' own token, from the extension.
    widgetPushToken: text("widget_push_token"),
    widgetPushEnv: text("widget_push_env"), // production | development
    // The last push sent to it: when one last arrived, and the last error (cleared on success).
    lastSuccessAt: at("last_success_at"),
    lastError: text("last_error"),
    // Development only (lib/appTestMode.js): until when this device's shortcuts are tried, not sent.
    testUntil: at("test_until"),
    mlsSignatureKey: text("mls_signature_key"),
    mlsCertificate: text("mls_certificate"),
    createdAt: createdAt(),
    lastSeenAt: at("last_seen_at").notNull().defaultNow(),
    revokedAt: at("revoked_at"),
    // Phase 6c (ENCRYPTION.md §12.4): when a member's commit took it out of the space's group for
    // being away (no new leaf for 30 days). Still signed in: it rejoins as itself when it opens, and
    // its next accepted commit clears this. On a signed-out device (lists/110 fix 1): when the
    // commit that removed it was accepted, so its row may go after its 90 days (lib/account.js
    // pruneRecords).
    awayAt: at("away_at"),
  },
  (t) => [index("devices_user").on(t.userId), uniqueIndex("devices_push_token").on(t.pushToken)],
);

/**
 * Per-device sessions (auth/tokens.js). Only SHA-256 hashes of the tokens are stored. A refresh
 * makes a new row and stamps the old one `rotated_at`; presenting a rotated refresh token again is
 * theft, and revokes the device.
 */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deviceId: uuid("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    accessHash: text("access_hash").notNull().unique(),
    accessExpiresAt: at("access_expires_at").notNull(),
    refreshHash: text("refresh_hash").notNull().unique(),
    refreshExpiresAt: at("refresh_expires_at").notNull(),
    createdAt: createdAt(),
    // Request 559: set once, the first time its access token is accepted or when it's refreshed. A
    // session nobody ever used is one whose answer never reached the phone (auth/tokens.js).
    usedAt: at("used_at"),
    rotatedAt: at("rotated_at"),
    revokedAt: at("revoked_at"),
  },
  (t) => [index("sessions_device").on(t.deviceId)],
);

/**
 * One scoped key per device for the notification extension and widgets (`ilu_…`); never a full
 * session (auth/extension.js lists what it reaches). A new one revokes the device's old one.
 */
export const extensionKeys = pgTable(
  "extension_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    deviceId: uuid("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
    keyHash: text("key_hash").notNull().unique(),
    createdAt: createdAt(),
    lastUsedAt: at("last_used_at"),
    revokedAt: at("revoked_at"),
  },
  (t) => [index("extension_keys_device").on(t.deviceId)],
);

/**
 * Single-use challenges, 5 minutes: the Apple sign-in nonce, passkey registration and login, and
 * the fresh sign-in account deletion asks for. Only a hash of the value is stored.
 */
export const authChallenges = pgTable(
  "auth_challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    purpose: text("purpose").notNull(), // apple | passkey-register | passkey-login | start-over (value: the device id)
    challengeHash: text("challenge_hash").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    // A passkey sign-up's future user id (the passkey's user handle), before the account exists.
    subject: uuid("subject"),
    createdAt: createdAt(),
    expiresAt: at("expires_at").notNull(),
    usedAt: at("used_at"),
  },
  (t) => [index("auth_challenges_expires").on(t.expiresAt)],
);

/** A couple's space: one MLS group (from phase 3). */
export const spaces = pgTable("spaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  status: text("status").notNull().default("active"), // active | closing (read-only, 7 days)
  createdAt: createdAt(),
  closedAt: at("closed_at"),
  deleteAfter: at("delete_after"),
  closedBy: uuid("closed_by").references(() => users.id, { onDelete: "set null" }),
  // Why it closed: "left" (one of them left, lib/spaceLife.js) or "moderation" (ilov3u closed it
  // after a report, lib/moderation.js; nobody can reopen it). Null while active, and for spaces
  // closed before lists/100.
  closedReason: text("closed_reason"),
  // Whoever left asked to reopen it (within the 7 days); the partner accepts or declines.
  reopenRequestedAt: at("reopen_requested_at"),
  mlsGroupId: text("mls_group_id").unique(),
  epoch: integer("epoch").notNull().default(0),
  groupInfo: text("group_info"),
});

/** Who is in a space, in which seat. Two seats per space; one active space per person. */
export const spaceMembers = pgTable(
  "space_members",
  {
    spaceId: uuid("space_id").notNull().references(() => spaces.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    seat: text("seat").notNull(), // a | b
    joinedAt: at("joined_at").notNull().defaultNow(),
    leftAt: at("left_at"),
  },
  (t) => [
    primaryKey({ columns: [t.spaceId, t.userId] }),
    uniqueIndex("space_members_seat").on(t.spaceId, t.seat),
    uniqueIndex("space_members_one_active").on(t.userId).where(sql`left_at IS NULL`),
  ],
);

/**
 * Pairing invites (ACCOUNTS.md section 3, lib/invites.js). The id is derived from the invite secret
 * in the link (the core's derivation); `card` is the inviter's name and picture sealed with the
 * card key, `offer` the inviter's account key and MAC, `reply` the joiner's (base64). The server
 * can open none of them.
 */
export const invites = pgTable(
  "invites",
  {
    id: text("id").primaryKey(),
    inviterId: uuid("inviter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    card: text("card").notNull(),
    offer: text("offer").notNull(),
    reply: text("reply"),
    createdAt: createdAt(),
    expiresAt: at("expires_at").notNull(),
    acceptedBy: uuid("accepted_by").references(() => users.id, { onDelete: "set null" }),
    acceptedAt: at("accepted_at"),
    spaceId: uuid("space_id").references(() => spaces.id, { onDelete: "set null" }),
    canceledAt: at("canceled_at"),
    // An App Review invite (phase 6b): the owner's ops key gave it 14 days (lib/invites.js).
    review: boolean("review").notNull().default(false),
  },
  (t) => [index("invites_inviter").on(t.inviterId, t.createdAt)],
);

/** Every try at accepting an invite, for the limits (10 an hour per account, 30 per IP). */
export const inviteAttempts = pgTable(
  "invite_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    ipHash: text("ip_hash").notNull(),
    ok: boolean("ok").notNull(),
    at: at("at").notNull().defaultNow(),
  },
  (t) => [index("invite_attempts_user").on(t.userId, t.at), index("invite_attempts_ip").on(t.ipHash, t.at)],
);

/**
 * Linking a new device (ENCRYPTION.md section 2): the short-lived channel the server relays under
 * the QR code's offer id, between two devices of one account. It holds the new device's reply and
 * the old device's sealed keys, neither of which the server can open; 10 minutes, then gone.
 */
export const linkChannels = pgTable("link_channels", {
  id: text("id").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reply: text("reply"),
  sealedKeys: text("sealed_keys"),
  createdAt: createdAt(),
  expiresAt: at("expires_at").notNull(),
});

/**
 * Blocks. They outlive both accounts: each side is kept as a user id (null once deleted) and as a
 * keyed hash of its Apple `sub` (HMAC with BLOCK_SECRET), so a re-made account stays blocked.
 */
export const blocks = pgTable(
  "blocks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    blockerId: uuid("blocker_id").references(() => users.id, { onDelete: "set null" }),
    blockedId: uuid("blocked_id").references(() => users.id, { onDelete: "set null" }),
    blockerSubHashes: jsonb("blocker_sub_hashes").notNull().default([]),
    blockedSubHashes: jsonb("blocked_sub_hashes").notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("blocks_pair").on(t.blockerId, t.blockedId), index("blocks_blocked").on(t.blockedId)],
);

/**
 * Accounts moderation closed (#344 B3, the legal re-check's finding 3): the keyed hash of each Apple
 * `sub` they signed in with (auth/apple.js subHash, as blocks keep), so the same Apple account
 * can't make a new one. No user id, nothing else: kept for as long as ilov3u runs (the privacy
 * policy's section 11). Never for an account its person deleted.
 */
export const closedAppleAccounts = pgTable("closed_apple_accounts", {
  subHash: text("sub_hash").primaryKey(),
  closedAt: at("closed_at").notNull().defaultNow(),
});

/**
 * Reports, sealed to the moderation public key (lib/reports.js, scripts/moderation/). They outlive
 * the people and the space they name, so no foreign keys.
 */
export const reports = pgTable(
  "reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reporterId: uuid("reporter_id").notNull(),
    reportedId: uuid("reported_id").notNull(),
    spaceId: uuid("space_id"),
    reason: text("reason").notNull(),
    // The reported items' ids, so the moderator can find their sealed copies.
    itemIds: jsonb("item_ids").notNull().default([]),
    sealed: text("sealed").notNull(),
    createdAt: createdAt(),
    status: text("status").notNull().default("open"), // open | reviewed | closed
    // When moderation closed it (QC6 F8: scripts/moderation/close.mjs through the ops route). The
    // daily job deletes the report, its files' rows and their stored objects 2 years after this,
    // unless a legal hold still names it.
    closedAt: at("closed_at"),
  },
  (t) => [index("reports_reporter").on(t.reporterId, t.createdAt), index("reports_closed").on(t.closedAt)],
);

/**
 * A reported item's file, sealed again by the reporter's phone under a key of its own, which travels
 * only inside the sealed report (phase 6a; ACCOUNTS.md section 6). Stored at `reports/<id>` in the
 * media store; scripts/moderation/ fetches and opens it. Like its report it outlives the people and
 * the space, so its only foreign key is its report's. An upload no report names within a day goes
 * (lib/reports.js sweepReportUploads).
 */
export const reportFiles = pgTable(
  "report_files",
  {
    id: text("id").primaryKey(),
    reportId: uuid("report_id").references(() => reports.id, { onDelete: "cascade" }),
    uploaderId: uuid("uploader_id").notNull(),
    // The sealed size the uploader declared (the upload may not be bigger).
    size: bigint("size", { mode: "number" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("report_files_report").on(t.reportId), index("report_files_uploader").on(t.uploaderId, t.createdAt)],
);

/**
 * Legal holds (phase 6b, ACCOUNTS.md section 6; lib/holds.js): placed by moderation only (the ops
 * key), on a space or an account. While one is active, the space's day-7 deletion and the account's
 * last deletion step wait. The reported items it names are copied into `held_items` (and their
 * stored files under `holds/<id>/`) and kept for a year from when it was placed (US 18 U.S.C. 2258A),
 * however the space or the account ends. Neither id is a foreign key: a hold outlives both.
 */
export const legalHolds = pgTable(
  "legal_holds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spaceId: uuid("space_id"),
    userId: uuid("user_id"),
    reportId: uuid("report_id").references(() => reports.id, { onDelete: "set null" }),
    // ncmec | law_enforcement | other
    reason: text("reason").notNull(),
    placedAt: at("placed_at").notNull().defaultNow(),
    // A year after it was placed: the copies go then.
    keepUntil: at("keep_until").notNull(),
    // Moderation lifted it: deletions go on, the copies stay until keep_until.
    releasedAt: at("released_at"),
    // The copies were deleted (keep_until passed).
    purgedAt: at("purged_at"),
  },
  (t) => [index("legal_holds_space").on(t.spaceId), index("legal_holds_user").on(t.userId), check("legal_holds_target", sql`${t.spaceId} is not null or ${t.userId} is not null`)],
);

/** A held item's sealed copy, as it was when the hold was placed (still unreadable to the server). */
export const heldItems = pgTable(
  "held_items",
  {
    holdId: uuid("hold_id").notNull().references(() => legalHolds.id, { onDelete: "cascade" }),
    spaceId: uuid("space_id").notNull(),
    id: uuid("id").notNull(),
    version: integer("version").notNull(),
    authorUserId: uuid("author_user_id").notNull(),
    authorDeviceId: uuid("author_device_id").notNull(),
    createdAt: at("created_at").notNull(),
    updatedAt: at("updated_at").notNull(),
    paddedSize: integer("padded_size"),
    ciphertext: text("ciphertext").notNull(),
    commitment: text("commitment"),
    visibleAt: at("visible_at"),
    viewOnce: boolean("view_once").notNull().default(false),
    // Its stored files, copied: [{ object, path }] (path under holds/<hold id>/).
    files: jsonb("files").notNull().default([]),
    heldAt: at("held_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.holdId, t.spaceId, t.id] })],
);

/**
 * What moderation did (lists/100 A3-A5, the legal audit's gaps 1, 3 and 9; lib/moderation.js),
 * each with its time and the report it answers: remove | warn | suspend | unsuspend | close_space |
 * close_account | notice_update | notice_breach | notice_info. Like reports, it outlives the
 * people and the space it names, so no foreign keys; kept 2 years (longer while a hold names the
 * report).
 */
export const moderationActions = pgTable(
  "moderation_actions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    action: text("action").notNull(),
    reportId: uuid("report_id"),
    userId: uuid("user_id"),
    spaceId: uuid("space_id"),
    // The items removed (remove only).
    itemIds: jsonb("item_ids").notNull().default([]),
    createdAt: createdAt(),
  },
  (t) => [index("moderation_actions_report").on(t.reportId), index("moderation_actions_created").on(t.createdAt)],
);

/**
 * "a message from ilov3u" (lists/100 A4 and gap 9; lib/moderation.js): one notice for one person,
 * shown once in the app: a warning, a suspension (read at sign-in), a change to the policy or the
 * terms, a breach. Goes with the account; a seen one goes after a year.
 */
export const accountNotices = pgTable(
  "account_notices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // warning | suspension | update | breach | info
    text: text("text").notNull(),
    createdAt: createdAt(),
    seenAt: at("seen_at"),
  },
  (t) => [index("account_notices_user").on(t.userId, t.seenAt)],
);

/** Account deletion (ACCOUNTS.md section 7): one row per person, each step stamped as it's done. */
export const deletionRequests = pgTable("deletion_requests", {
  userId: uuid("user_id").primaryKey(),
  requestedAt: at("requested_at").notNull().defaultNow(),
  runAfter: at("run_after").notNull(),
  doneAt: at("done_at"),
  appleRevokedAt: at("apple_revoked_at"),
  steps: jsonb("steps").notNull().default({}),
});

// ---------- plus (lists/83, ACCOUNTS.md section 9) ----------

// One row per person who has ever had plus: what RevenueCat says about their "plus" entitlement,
// re-fetched from RevenueCat on every webhook (never the payload alone). A space is plus while any of
// its members' rows is active (shared/plus.js spacePlus). Ending plus never deletes anything.
export const entitlements = pgTable("entitlements", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  product: text("product"),
  store: text("store"),
  sandbox: boolean("sandbox").notNull().default(false),
  periodType: text("period_type"), // trial | intro | normal
  expiresAt: at("expires_at"),
  graceUntil: at("grace_until"),
  willRenew: boolean("will_renew").notNull().default(false),
  billingIssueAt: at("billing_issue_at"),
  originalTransactionId: text("original_transaction_id"),
  trialRemindedAt: at("trial_reminded_at"),
  updatedAt: at("updated_at").notNull().defaultNow(),
});

// Each RevenueCat webhook event once (idempotent by its id); the event's type and when it came.
export const revenuecatEvents = pgTable(
  "revenuecat_events",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id"),
    type: text("type").notNull(),
    receivedAt: at("received_at").notNull().defaultNow(),
  },
  (t) => [index("revenuecat_events_user").on(t.userId)],
);

// ---------- A space's data ----------
const spaceId = () => uuid("space_id").notNull().references(() => spaces.id, { onDelete: "cascade" });
const userId = (name) => uuid(name).references(() => users.id, { onDelete: "cascade" });


// Small key/value settings of a space: the shared look, notification preferences, the
// date the two count from…
export const settings = pgTable(
  "settings",
  {
    spaceId: spaceId(),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.key] })],
);

// Each person's check-ins (moods), status and preferences are sealed `mood` and `status` items since
// phase 5c (ENCRYPTION.md section 3): the plain person_state and moods tables are gone (migration
// 0004). Their time zone, which sets "your day", is users.tz.

// The app-written bundle for one person's own local day (decision M9, phase 5c): greetings and the
// drawer's sticker, the same for everyone on that day; a row per person because each person's day
// is their own (their zone). Kept 7 days (lib/sweeps.js), with no time of day (phase 5d, QC F5:
// `generated_at` went in migration 0005).
export const days = pgTable(
  "days",
  {
    spaceId: spaceId(),
    userId: userId("user_id").notNull(),
    day: date("day").notNull(),
    bundle: jsonb("bundle").notNull(),
    writer: text("writer").notNull(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.userId, t.day] })],
);

// Each person's own drawer of the day: opened that day, and what was in it. Kept 7 days
// (lib/sweeps.js), with no time of day (phase 5d, QC F5: `opened_at` went in migration 0005).
export const drawers = pgTable(
  "drawers",
  {
    spaceId: spaceId(),
    userId: userId("user_id").notNull(),
    day: date("day").notNull(),
    reward: jsonb("reward").notNull(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.userId, t.day] })],
);

// Songs are sealed `song` items since phase 5b (the shrine's music, MIGRATION-MAP section 5): the
// plain songs table and its uploads are gone (migration 0003).

// A person's web push subscriptions. Per person, not per space: a person's devices outlive a space.
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  endpoint: text("endpoint").notNull().unique(),
  keys: jsonb("keys").notNull(),
  userId: userId("user_id").notNull(),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  lastSuccessAt: timestamp("last_success_at", { withTimezone: true }),
  lastError: text("last_error"),
});

export const plannedPushes = pgTable(
  "planned_pushes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spaceId: spaceId(),
    userId: userId("user_id").notNull(), // who it goes to
    day: date("day").notNull(),
    slot: smallint("slot").notNull(),
    kind: text("kind").notNull(), // surprise | special | test
    sendAt: timestamp("send_at", { withTimezone: true }).notNull(),
    status: text("status").notNull().default("planned"), // planned | sending | sent | failed | skipped
    payload: jsonb("payload"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    detail: text("detail"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("planned_pushes_day_slot").on(t.spaceId, t.userId, t.day, t.slot), index("planned_pushes_status_send_at").on(t.status, t.sendAt)],
);

// The doodle gallery is sealed items since phase 5b: each drawing a `pin` item (type "drawing"),
// the partner's notes `comment` items and their reaction a reaction item. The artworks and
// artwork_notes tables are gone (migration 0003).

// Small bits of per-feature state of a space (quiz streaks, collected stickers…).
export const kv = pgTable(
  "kv",
  {
    spaceId: spaceId(),
    key: text("key").notNull(),
    value: jsonb("value").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.key] })],
);

// App-wide, not any space's: the signing Mac's signatures for the app's web-bundle updates
// (server/routes/appBundle.js). Public and the same for everyone.
export const appBundleSignatures = pgTable("app_bundle_signatures", {
  version: text("version").primaryKey(),
  record: jsonb("record").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------- Chat ----------
// The chat is sealed items since phase 5a (sealed_items; ENCRYPTION.md section 3): messages,
// reactions, read receipts, memories and signals all travel inside MLS-keyed items, and the old
// plain tables (chat_messages, chat_reactions, chat_reads, chat_stickers, memories) are gone
// (migration 0002). The look is each person's own sealed `look` item since phase 5b, and the
// chat_prefs table went with it (migration 0003).

// Play together: two-player games for the two of them. One row per match; the
// game's own rules (shared/duo/<game>.js) own `state`, which may hold secrets (a hidden word, ships)
// that only each player's view reveals. At most one match per game is live at a time in a space.
// `version` counts moves, so a move made against an old view is turned away instead of overwriting.
// Players are seats (`a`/`b`): who moves first and the colours need a stable order.
export const duoMatches = pgTable(
  "duo_matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spaceId: spaceId(),
    game: text("game").notNull(),
    status: text("status").notNull().default("active"), // active | done
    startedBy: userId("started_by").notNull(),
    first: text("first").notNull(), // the seat that moved first (the next match starts with the other one)
    state: jsonb("state").notNull(),
    turn: text("turn"), // whose move it is: a | b | both | null
    version: integer("version").notNull().default(0),
    result: jsonb("result"), // { winner: a | b | draw | null, coop, score, scores, ended, line }
    lastBy: text("last_by"), // the seat that made the latest move (or started it)
    nudgedAt: timestamp("nudged_at", { withTimezone: true }),
    // Phase 7a (MIGRATION-MAP decision 8): a match with no move for 7 days expires (the start or the
    // latest move + 7 days, moved forward by every move); `reminded_at`: the day-3 "your move" for
    // this quiet stretch went out (a move clears it).
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    remindedAt: timestamp("reminded_at", { withTimezone: true }),
    notified: jsonb("notified").notNull().default({}), // { a, b }: when each last got a push about it
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [
    index("duo_matches_game_created").on(t.spaceId, t.game, t.createdAt),
    uniqueIndex("duo_matches_one_live").on(t.spaceId, t.game).where(sql`status = 'active'`),
  ],
);

/**
 * Each person's progress in a game (phase 7a; replaces the `games-luck:*` and `play:played:*` kv
 * rows): `data` is what the server keeps for that game: how many were finished, the best (kept per
 * space only, inside the range shared/games/catalogue.js gives it), the values a reward counts, the
 * rewards already given, and the game's own state (the luck shelf's charms and fortunes, the
 * secret words set for this person). `rev` guards every write (compare and swap).
 */
export const gameProgress = pgTable(
  "game_progress",
  {
    spaceId: spaceId(),
    userId: userId("user_id").notNull(),
    game: text("game").notNull(),
    data: jsonb("data").notNull().default({}),
    rev: integer("rev").notNull().default(0),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.userId, t.game] })],
);

/**
 * How often each game is played, across every space, by week (phase 7a, MIGRATION-MAP decision 7).
 * App-wide on purpose: no space id, no person, only the game, the week's Monday and a count.
 */
export const gameStats = pgTable(
  "game_stats",
  {
    game: text("game").notNull(),
    week: date("week").notNull(),
    plays: integer("plays").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.game, t.week] })],
);

// ---------- The delivery service (ENCRYPTION.md sections 2-4; phase 3c) ----------
// Sealed envelopes only: MLS messages, key packages, GroupInfo, item ciphertexts, key backup records
// and vaults, all base64 text the server can't open. Devices are the `devices` rows (the MLS device
// id); a request names its device in x-ilov3u-device (server/lib/delivery.js requireDevice).

/** A device's key packages: one-time ones, handed out once, and one last-resort one, never deleted. */
export const keyPackages = pgTable(
  "key_packages",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    deviceId: uuid("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
    keyPackage: text("key_package").notNull(),
    lastResort: boolean("last_resort").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("key_packages_device").on(t.deviceId, t.lastResort), uniqueIndex("key_packages_one_last_resort").on(t.deviceId).where(sql`last_resort`)],
);

/**
 * One commit per epoch: `epoch` is the epoch the commit was made in (it starts epoch + 1), and the
 * primary key turns every later one away. The GroupInfo it starts is kept with it.
 */
export const mlsCommits = pgTable(
  "mls_commits",
  {
    spaceId: spaceId(),
    epoch: integer("epoch").notNull(),
    deviceId: uuid("device_id").notNull(),
    commit: text("commit").notNull(),
    groupInfo: text("group_info").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.epoch] })],
);

/** Each device's inbox, in order (`seq`); a row goes when the device acks it, or after 30 days. */
export const mlsInbox = pgTable(
  "mls_inbox",
  {
    seq: bigserial("seq", { mode: "number" }).primaryKey(),
    spaceId: spaceId(),
    deviceId: uuid("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // commit | welcome | message
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("mls_inbox_device").on(t.spaceId, t.deviceId, t.seq), index("mls_inbox_created").on(t.createdAt)],
);

/**
 * Sealed items (ENCRYPTION.md section 3): the latest version only. A delete leaves a tombstone (no
 * ciphertext, `deleted_at` set); "viewed" drops a view-once item's ciphertext or blob. `visible_at`
 * holds the item back from the partner's devices until then. `seq` orders changes for sync.
 */
export const sealedItems = pgTable(
  "sealed_items",
  {
    spaceId: spaceId(),
    id: uuid("id").notNull(),
    version: integer("version").notNull(),
    authorUserId: userId("author_user_id").notNull(),
    authorDeviceId: uuid("author_device_id").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    paddedSize: integer("padded_size"),
    ciphertext: text("ciphertext"),
    commitment: text("commitment"),
    visibleAt: at("visible_at"),
    viewOnce: boolean("view_once").notNull().default(false),
    viewedAt: at("viewed_at"),
    deletedAt: at("deleted_at"),
    // Its content push (push/content.js, push/held.js): null until its key message goes out, then
    // `waiting` (held until visible_at) or `sent`.
    pushState: text("push_state"),
    seq: bigserial("seq", { mode: "number" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.id] }), index("sealed_items_seq").on(t.spaceId, t.seq), index("sealed_items_push").on(t.spaceId, t.pushState, t.visibleAt)],
);

/** Each person's key backup: one record per item (its latest version), wrapped with their backup key. */
export const keyBackups = pgTable(
  "key_backups",
  {
    spaceId: spaceId(),
    userId: userId("user_id").notNull(),
    itemId: uuid("item_id").notNull(),
    version: integer("version").notNull(),
    record: text("record").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.userId, t.itemId] })],
);

/**
 * Sealed files (phase 4b; ENCRYPTION.md section 3, "Media"): each one stored at
 * `spaces/<space id>/<id>` through the storage adapter (lib/storage.js), uploaded and fetched through
 * short signed links. The server never sees a file's key (it's inside the item that names it), only
 * its sealed size. `item_id` is set when an item names the file (PUT /items), so it goes with the
 * item; an upload no item claims within a day is swept away.
 */
export const mediaObjects = pgTable(
  "media_objects",
  {
    spaceId: spaceId(),
    id: text("id").notNull(),
    uploaderId: userId("uploader_id").notNull(),
    // The sealed size the uploader declared (the upload may not be bigger).
    size: bigint("size", { mode: "number" }).notNull(),
    itemId: uuid("item_id"),
    createdAt: createdAt(),
    attachedAt: at("attached_at"),
    // Set when its item let go of it (deleted, viewed, edited away): the stored bytes are being
    // removed. The row stays until the adapter confirms; the daily job retries (lib/mediaObjects.js).
    removingAt: at("removing_at"),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.id] }), index("media_objects_item").on(t.spaceId, t.itemId)],
);

/** Each person's vault, locked with their recovery key (ENCRYPTION.md section 4). Not a space's data. */
export const vaults = pgTable("vaults", {
  userId: userId("user_id").primaryKey(),
  sealed: text("sealed").notNull(),
  updatedAt: updatedAt(),
});

/** Locations: the latest sealed one per device, deleted after 24 hours. */
export const locations = pgTable(
  "locations",
  {
    spaceId: spaceId(),
    deviceId: uuid("device_id").notNull().references(() => devices.id, { onDelete: "cascade" }),
    userId: userId("user_id").notNull(),
    ciphertext: text("ciphertext").notNull(),
    commitment: text("commitment").notNull(),
    paddedSize: integer("padded_size").notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.deviceId] })],
);

// ---------- The jar (phase 4; MIGRATION-MAP.md section 2) ----------
// One jar per person, filled by their partner; its notes are sealed items (`jar` inside the
// ciphertext). The server keeps only what its pushes need.

/** Each person's jar: when its owner last heard of new notes, and of notes still undrawn. */
export const jars = pgTable(
  "jars",
  {
    spaceId: spaceId(),
    ownerId: userId("owner_id").notNull(),
    announcedAt: at("announced_at"),
    remindedAt: at("reminded_at"),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.ownerId] })],
);

/**
 * The jar's notes (one row per note, bounded: it goes with the item): `item_id` is a sealed item
 * written by the jar owner's partner; `pulled_at` is null until its owner first draws it. Every
 * other pull, and "seen", stays on the owner's phone.
 */
export const jarPulls = pgTable(
  "jar_pulls",
  {
    spaceId: spaceId(),
    itemId: uuid("item_id").notNull(),
    pulledAt: at("pulled_at"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.spaceId, t.itemId] })],
);
