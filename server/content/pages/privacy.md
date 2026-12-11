# ilov3u Privacy Policy (DRAFT)

> **Draft status.** Draft for ilov3u.love/privacy, written 10 Dec 2026 from the design docs and the
> owner's decisions. The operator is an individual developer in the US, and data is stored in the
> US. Lines starting with "Draft note" are for the owner and builder. Delete them before
> publishing. Placeholders: `<Owner legal name>`, `<postal address>`, `<app contact email>`,
> `<effective date>`.
>
> Draft note, where ilov3u is offered: at launch, **not** in the EU/EEA or the UK (owner decision,
> until representatives exist), nor in the other countries in `countries.md`. The parts that name
> the EEA, the UK or Switzerland (sections 8, 10 and 12) are kept on purpose. They're true for
> anyone travelling, other laws (Brazil's LGPD, for one) ask for the same things, and they're ready
> for when the EU and UK are added. The UK age-check paragraph in section 14 is for later only.

**Effective date:** `<effective date>`

---

## The short version

ilov3u is a private space for two people. We built it so that **we can't read what you share**.

- Everything you and your partner create is locked ("sealed") on your phone before it leaves it.
  Only your phones and your partner's phones hold the keys. That covers your messages, photos,
  videos, notes, letters, jar notes, your shrine, moods, songs, stats and your location.
- Our servers hold only locked boxes, plus the small amount of plain information they need to run
  the app: your account, who you're paired with, your devices, and when things are sent.
- We don't show ads. We don't track you across other apps or websites. We don't use analytics
  tools. We don't sell or share your information for advertising.
- You can delete anything you sent, leave a space, export your data and delete your account, all
  inside the app.
- ilov3u is for adults: you must be 18 or older.

The rest of this policy explains the details.

---

## 1. Who we are

ilov3u is made and run by `<Owner legal name>`, an independent developer based in the United
States, `<postal address>` ("ilov3u", "we", "us"). We are the "controller" of the personal
information described here, which means we decide how it's used.

Questions, requests or complaints: use the help section in the app, or write to
**`<app contact email>`** (also listed on ilov3u.love).

> Draft note, for later: when the EU/EEA and the UK are added, GDPR Article 27 and UK GDPR
> Article 27 call for named representatives there. Add their details here then. Not needed while
> ilov3u isn't offered in those places.

---

## 2. What we can't see

When you create something in ilov3u, your phone locks it with its own key before sending it. The
keys travel only between your devices and your partner's devices, inside an end-to-end encrypted
group (we use the open MLS standard). Our servers, our hosting providers and Apple's notification
service only ever pass along and store the locked version.

**Locked on your phone, unreadable to us:**

- chat messages, signals, reactions and read receipts;
- notes, letters and jar notes;
- photos, videos and voice notes (your phone also removes hidden location data from photos before
  locking them);
- your shrine (your couple's page);
- chat looks, songs you share, moods, your status and check-ins;
- your name, picture and birthday (kept inside your locked profile);
- your stats (counted on your phone only);
- your approximate location, if you turn on distance (see section 5);
- your notification preferences.

We also can't tell what *kind* of thing you sent. To our server, a love letter and a chat message
both look like "an item" of a rough size.

**What this means for you:**

- We can't read, scan, search or hand over the contents of your space, even if we're asked to.
- If you lose your phone *and* your recovery key, we can't restore your history for you. Your
  partner's phone may be able to (see section 6).
- The exception is **reports**: if you report something, your phone sends us the content you chose,
  so that we can act on it (section 7).

**Honest limits.** Encryption protects your things on the way and on our servers. It can't stop
your partner from taking a screenshot, and anyone holding your unlocked phone can see what's on it.
You can add a Face ID lock to the app; Face ID stays on your phone and we never receive it.

---

## 3. What our servers can see

To run the app, our servers keep some information in plain form. Here's all of it.

| What | Why we need it |
|---|---|
| **Your account:** an account ID, and how you sign in: Apple's identifier for your account with our app (if you use Sign in with Apple), or your passkey's public key. **We don't keep your email address**, your name or your phone number | To create your account and sign you in |
| **The date your age was confirmed.** We use the age range Apple can share, or ask your birth year, but store neither | To show we checked that you're 18 or older |
| **Your pairing:** who you're paired with, when the pairing started, and if and when it ended | To connect your space and close it when you leave |
| **Your devices** (up to 5): push notification tokens, app and iOS versions, the most recent IP address and "last seen" time for each device, and when it joined or left | To deliver notifications, keep the app working on your devices, let you remove a lost phone, and protect accounts |
| **Activity timing:** when each item is sent, by which account and device, and its padded size (padded so the exact size stays hidden); edits and deletes; schedules for items set to open later | To deliver things in order, release scheduled letters and jar notes on time, and apply storage limits |
| **A "view once" flag** on photos and videos | To delete them after they're opened, or after 14 days unopened |
| **The day you opened the daily surprise drawer** (the day only) | So the drawer knows you've opened today's. Kept for 7 days |
| **Daily surprises** written by us, the same for everyone | We create these; they contain nothing about you |
| **Your time zone and quiet hours** | So "your day" and quiet notifications work |
| **Reports and blocks** (see section 7) | To keep people safe |
| **Rate-limit counters** | To stop spam and abuse |
| **Locked material we can't open:** your encrypted items and files, your encrypted key backup, your encrypted vault, and the public keys your devices use | So your space works across your devices, and so you can recover your history with your recovery key |

**Server logs.** Our server keeps short technical logs (for example, which request was made and
when) to keep ilov3u running and fix problems. They're deleted after 14 days.

> Draft note: time zone and quiet hours come from ACCOUNTS.md (stored in the `users` table). The
> latest facts list didn't mention them. Builder to confirm.

**Live updates.** When you're in the app, a live connection (run by Ably) tells your phone that
something new has arrived, and shows your partner when you're typing. It carries only IDs and
timing, never content.

> Draft note: ACCOUNTS.md section 11 routes typing through `POST /space/typing`. Builder to
> confirm typing events aren't stored.

---

## 4. Your recovery key and backups

Your **recovery key** lets a new phone get your whole history back. By default your phone saves it
in your iCloud Keychain, which Apple protects with end-to-end encryption. You can choose to keep it
yourself instead.

Your phone keeps an **encrypted backup** of the keys to your items on our server, locked with that
recovery key. We can't open it. Without your recovery key, the backup is unreadable to everyone,
us included.

Things that are never backed up: view-once photos and videos, and locations.

---

## 5. Features that work a bit differently

### Distance between you
- **Off by default.** Each of you decides for yourself whether to turn it on. You'll only see a
  distance when **both** of you have it on.
- **Approximate only.** We ask iOS for your approximate location, not your exact location, and
  only **while you're using the app**, never in the background.
- **Locked.** Your phone seals the location before sending it. We can't read it.
- **Short-lived.** Our server keeps only the latest locked location for each of your devices and
  deletes it within about 25 hours. It's never backed up.
- **Shown as a distance**, like "about 120 km". There's no map.
- **Turning it off** deletes your locations everywhere.

> Draft note: builder to confirm whether a phone sends its location while only one partner has
> opted in, and adjust the first bullet if needed.

### Notifications
- The notification we send through Apple says only **"something new ♡"**. Your phone opens the
  locked message itself and shows you what it is.
- If you'd rather not see any details, turn on **locked notifications** in the app. Your phone
  will then show only "something new ♡" until you open the app, and widgets show neutral states.
  You can also hide previews in iOS Settings.
- Apple's push service sees that a notification was sent to your device, when, and how big it was.

### GIFs
GIFs come from **Klipy**, a GIF library, and work a little differently from everything else in
ilov3u:
- When you search for a GIF, **your phone asks Klipy directly**. Klipy receives your search words
  and your phone's IP address, and sees which GIFs load. **Our server never sees your search.**
- When you send a GIF, the locked message to your partner holds **a link to the GIF** (its Klipy
  address, size and title), locked like everything else. Your partner's phone then loads that GIF
  **from Klipy**, so Klipy sees your partner's phone's IP
  address and which GIF it loaded.
- We don't send Klipy your account, your name, or any ID from ilov3u, and Klipy's ads are switched
  off in ilov3u.
- Klipy handles this information under its own privacy policy (klipy.com/support/privacy-policy).
- If you'd rather not, simply don't use GIFs. Everything else stays between your phones.

> Draft note: this is the default "direct mode", which follows Klipy's integration rules (no
> proxying, no stored copies). Klipy's privacy policy says it may use search terms for ad targeting.
> The application asks Klipy to confirm it won't for ilov3u's traffic (`klipy-application.md`). If
> Klipy approves the private mode in writing (server search proxy plus a sealed copy), rewrite this
> section: Klipy then gets search words from our server, not your phone, and your partner's phone
> never contacts Klipy.

### Songs
- When you share an Apple Music, Spotify or YouTube link, **your phone** looks up the song's
  details from Apple, Spotify or YouTube. Those services see your phone's IP address and the link
  being looked up. **Our server never learns the song.** The song card itself is sent locked.
- 30-second previews stream from Apple.
- If you use Apple Music search or full playback inside ilov3u, that uses your Apple Music account
  through Apple's MusicKit, and Apple's privacy policy applies.

### Your shrine
Your shrine is part of your locked space. Nobody outside your space can see it.

### Photos, videos and voice notes
Before a photo is locked, your phone removes hidden details such as the location where it was
taken. Voice notes are locked like photos. Photos marked "view once" are deleted from your
partner's phone and our server once viewed, and expire after 14 days if unopened.

**Blurring.** If you've turned on Sensitive Content Warnings in iOS, ilov3u asks iOS to check
photos and videos you receive and blurs any that may contain nudity, with the choice to view them.
This check happens entirely on your phone; nothing is sent to us or to Apple.

### Coming later
We plan to add **games**, **subscriptions** and, with our website, a way to **publish a shrine
item publicly** if you choose to. Before any of these launches we'll update this policy to explain
exactly what changes. For example:
- some board games may need our server to see the moves so it can referee turns;
- subscriptions will involve Apple and a payments partner;
- a published shrine item would be a plain public copy that anyone with the link can see, until
  you unpublish it.

> Draft note: E11 (games: server sees board-game moves; typed words and drawings stay locked;
> anonymous play counts), phase 8 (RevenueCat), phase 11 (public shrine publishing with the
> website, ENCRYPTION.md decision 10). Update this section, the third-party table and the privacy
> label when they ship.

---

## 6. Deleting, leaving and getting your data

**Deleting something you sent.** You can delete anything you sent, at any time. It's removed from
both of your phones and from our server. We can't undo a screenshot, and the app reminds you of
that.

**Leaving a space (a break-up).**
- You can leave from Me → Account → Space. The space closes for both of you straight away, and nothing new can
  be sent.
- For **7 days** the space stays read-only, so each of you can save anything not yet on your phone.
  Within those 7 days, the person who left can ask to reopen it, if the other person agrees.
- After 7 days, **our server deletes the space**: all items, photos and videos, both people's
  backups for that space, and the pairing.
- Each of you keeps what's already on your own phone until you delete it.
- You can also **block** the other person, which stops invites, pairing and notifications between
  you.

**Deleting your account.** Go to Me → Account → Delete account. After you confirm:
- if you're paired, your space closes as described above;
- we immediately delete your sign-in methods and passkeys, devices, push tokens, sessions, your
  encrypted vault, your encrypted backups and your device keys;
- we revoke our Sign in with Apple link to your Apple ID;
- your account record is deleted last.

If you stop using Sign in with Apple for ilov3u in your Apple ID settings, we sign you out; if
Apple tells us your Apple account was deleted, we start deleting your ilov3u account.

**Getting a copy of your data.**
- **From your phone:** a zip file of everything your phone has opened (messages, letters,
  photos and more), made on your phone, any time.
- **From our server:** a file (JSON) with the records we keep about your account, under
  Me → Account → Your data.

**Backups at our hosting providers.** Our database host keeps backups for a short time under its
standard settings. They contain only locked content and account records, and they expire on their
own after `<backup retention period>`.

> Draft note: the host's default backup period is UNCONFIRMED (Supabase's depends on the plan);
> fill it in once checked. No own `pg_dump` at launch.

---

## 7. Reports, safety and the law

**Reporting.** If your partner sends you something abusive or illegal, you can report it, with or
without leaving the space. You pick the messages, photos or letters, choose a reason and can add a
note. **Your phone then sends us the opened content you picked**, locked so that only our
moderation tool can read it. That tool runs on a computer we control, not on our servers.

**What we do with reports.** A member of our team reads the report, checks that the content
matches what was actually sent, and decides what to do: warn the account, close the space, or
suspend the account. We aim to act within 24 hours.

**Child safety.** We have zero tolerance for child sexual abuse material and the exploitation of
minors. If a report contains it, we will report it to the US National Center for Missing &
Exploited Children (NCMEC), or to the authority required where you live, as the law requires, and
we'll keep the report as the law requires.

**Requests from authorities.** We can only give out the plain information in section 3, plus the
contents of any report you or your partner sent us. We can't open anything else, because we don't
have the keys. We'll only disclose information when the law requires it.

**How long we keep reports and blocks.** We keep blocks for as long as either account exists. We
keep reports for 2 years after we close the case, or longer when the law requires.

**When the law requires us to keep evidence.** If a report involves child sexual abuse material,
or a threat to someone's life or safety, we place a legal hold on the reported space. That pauses
the usual deletion after 7 days, and we keep the reported items, the report, and the related
account and device records for at least 1 year (in the US, after we report it to NCMEC).

> Draft note: the coordinator set these defaults (the owner can change them). UK NCA report
> reference numbers are kept 5 years (moderation-process.md).

---

## 8. Why we use your information (legal bases)

Some privacy laws (for example in Brazil, Switzerland, the European Economic Area and the UK) ask us
to tell you the legal basis for each use.

| Use | Legal basis |
|---|---|
| Creating your account, pairing, delivering and storing your locked items, notifications, recovery, exports and deletion | **Contract:** we need it to provide ilov3u to you |
| Short server logs | **Legitimate interests:** keeping ilov3u running and fixing problems |
| Security, preventing spam and abuse, rate limits, handling reports and blocks | **Legitimate interests:** keeping ilov3u and its users safe |
| Confirming you're 18+ | **Legitimate interests** and **legal obligation**, depending on where you live |
| Reporting child sexual abuse material, answering lawful requests, keeping records the law requires | **Legal obligation** |
| Optional features such as distance | **Your choice (consent)**, which you can withdraw any time by turning the feature off |

We don't use your information for advertising, profiling or automated decisions that affect you.

---

## 9. Who helps us run ilov3u

We use these service providers. They only get what's listed, and only to run ilov3u for us.

| Provider | What it does | What it gets |
|---|---|---|
| **Railway** | Runs our server and our website, ilov3u.love | Everything in section 3 passes through it, plus website visitors' IP addresses and requests; locked items stay locked |
| **Supabase** | Our database and file storage | Section 3 records; locked items and files (ciphertext only) |
| **Ably** | Live updates in the app | Device IDs and timing only |
| **Apple** | Push notifications, Sign in with Apple, iCloud Keychain, MusicKit, song lookups and previews | Push tokens and timing; your Apple sign-in; your recovery key (encrypted by Apple); music requests from your phone |
| **Klipy** | GIF search and GIFs | Your search words and IP address, from your phone; the IP address of your partner's phone when it loads a GIF you sent (section 5) |
| **Spotify, YouTube (Google)** | Song details for links you share | The link and your phone's IP address, from your phone |

> Draft note, phase 8: add **RevenueCat** (subscriptions: our account ID, purchase and
> subscription status from Apple).
>
> Draft note: link each provider's privacy policy on the website version. Vendor data processing
> agreements (DPAs) to be signed or accepted for Railway, Supabase and Ably before launch. Vercel
> isn't used at launch; add it back if the website moves there.

We don't sell your personal information, and we don't share it for cross-context behavioural
advertising. We don't let any of these providers use your information for their own advertising.

> Draft note: keep the last sentence only once Klipy confirms in writing that it won't use ilov3u's
> GIF searches for advertising (`klipy-application.md`, request 2). Until then, replace it with:
> "Klipy's own privacy policy allows it to use search words for advertising. We've switched Klipy's
> ads off in ilov3u and asked Klipy not to.

We may share information if ilov3u is sold or merged, but your locked content stays locked; the new
owner would be bound by this policy.

---

## 10. Where your information is stored

We're based in the **United States**, and our servers and database are in the United States. If
you use ilov3u from another country, including the EEA, the UK or Switzerland, the information in
section 3 is sent to and stored in the United States, where data protection law may differ from
yours. Some providers (Apple, Klipy, Ably, Spotify, YouTube) may also process information in other
countries.

Where the law asks for safeguards for these transfers, we rely on our providers' data processing
terms, including the European Commission's Standard Contractual Clauses (and the UK addendum) or
their certification under the EU-US Data Privacy Framework where they have one. You can ask us
for details at `<app contact email>`.

> Draft note: which transfer tool covers each vendor is UNCONFIRMED until each provider's data
> processing terms are checked (Railway, Supabase, Ably). Choose US regions for Railway and
> Supabase.

---

## 11. How long we keep things

| Information | How long |
|---|---|
| Account, sign-in method, age-confirmation date | Until you delete your account |
| Pairing | Until the space is deleted (7 days after it closes) |
| Devices, push tokens, versions | Until you remove the device or delete your account |
| IP address and "last seen" | Only the most recent, per device; each new one replaces the last |
| Server logs | 14 days |
| Locked items and files | Until you delete them, the space is deleted, or you delete your account |
| Unopened "view once" photos and videos | 14 days |
| Undelivered locked messages to a device | Deleted once the device receives them, or after 30 days |
| Locked locations | About 25 hours (only the latest per device), never backed up |
| Daily drawer "opened" day | 7 days |
| Encrypted key backups and vault | Until the space is deleted or you delete your account |
| Pairing invites | Work once and expire after 24 hours; expired invites are deleted after 30 days |
| Reports | 2 years after the case closes; at least 1 year under a legal hold if reported to NCMEC |
| Blocks | While either account exists |
| Hosting backups | The host's standard period, `<backup retention period>` |

> Draft note: retention defaults are the coordinator's calls; the owner can change them. The host's
> backup period is UNCONFIRMED. Hosting providers' own request logs may hold IPs for their own
> retention periods (UNCONFIRMED per vendor).

---

## 12. Your rights

Wherever you live, you can:
- **see and get a copy** of your information (section 6);
- **correct** it (most of it lives in your locked space, where you can edit it yourself);
- **delete** it (section 6);
- **object** to how we use it, or ask us to **restrict** it;
- **withdraw consent** for optional features by turning them off.

**Other countries.** Depending on where you live (for example Brazil, Switzerland, the EEA or the UK),
you may also have the right to data portability and to complain to your data protection authority.
We'd appreciate the chance to help first.

**United States.** Depending on your state, you may have rights to know, access, correct, delete
and opt out. We don't sell or share personal information, don't use it for targeted advertising,
and don't process sensitive information we can read. We won't treat you differently for using your
rights. If we turn down a request, you can appeal by replying to our answer.

**How to ask.** Use Me → Account → Your data or Help & contact in the app, or write to
`<app contact email>` (also listed on ilov3u.love). We don't keep your email address or name, so we may
ask you to confirm the request from inside the app, signed in to your account, so that we know it's
really you. We'll answer within one month (45 days in US states
that allow it).

**Do Not Track and Global Privacy Control.** We don't track you across sites or apps, so there's
nothing to opt out of; we treat these signals as a valid opt-out anyway.

---

## 13. Security

- End-to-end encryption with the MLS standard, plus a separate key for every item and file.
- Encrypted connections (TLS) to every server.
- Keys stay in your phone's Keychain. Your account and device keys never leave your devices, except
  inside your encrypted vault.
- App updates for the screens inside the app are signed, so a hacked server can't change them.
- Short-lived links for files, and sessions you can see and revoke for each device.

No system is perfect. If we learn of a breach that affects you, we'll tell you and the authorities
as the law requires.

---

## 14. Children

ilov3u is only for people aged **18 or older**. At sign-up we check your age using the age range
your iPhone can share through Apple, or by asking your birth year when that isn't available. We
keep only the date your age was confirmed, not your age range or birth year, and don't sign anyone
up who is under 18. If we learn that someone
under 18 has an account, we'll close it. If you think a child is using ilov3u, tell us at
`<app contact email>`.

**In the UK**, the law asks for a stronger check. If Apple hasn't confirmed you're an adult, you take
a quick selfie age check with our provider, `<age-check provider>`, when you sign up. It estimates
your age from the image and tells us only whether you passed. We never see or keep the selfie.

> Draft note, for later: **remove this UK paragraph at launch** (the UK isn't offered). When the UK
> is added, fill in the provider, what it keeps and for how long, and add it to section 9
> (`uk-osa-pack.md` section 6).

---

## 15. Our website

ilov3u.love is served by the same Railway server as the app, which receives visitors' IP addresses
and requests to serve the pages. The website doesn't use advertising or tracking cookies.

> Draft note: builder to confirm the website has no analytics and no cookies beyond what's strictly
> necessary. Pairing links
> (`ilov3u.love/pair#...`) keep the secret after the `#`, which browsers never send to the server.

---

## 16. Changes

If we change this policy, we'll update the date at the top. If a change matters (for example, we
start collecting something new), we'll tell you in the app before it takes effect.

---

## 17. Contact

`<Owner legal name>`
`<postal address>`
`<app contact email>`

**Grievance officer (India) and data protection officer (Singapore):** `<Owner legal name>`,
`<app contact email>`. We acknowledge complaints promptly and aim to resolve them within 15 days.

> Draft note: the India and Singapore lines come from `countries.md` section 5 (published contact
> details are required there from day one). The 15 days follows India's IT Rules 2021, rule 3(2),
> which as we understand it also asks for an acknowledgement within 24 hours (**UNCONFIRMED** against
> the text). Add the EU and UK representatives here when those places are added.

---

## Sources checked for this draft (remove before publishing)

- Design docs: `design/ENCRYPTION.md` (sections 2–9), `design/ACCOUNTS.md` (sections 1–9),
  `design/DECISIONS.md`, `design/MIGRATION-MAP.md` (sections 5 and 7), and the owner's latest facts.
- GDPR Article 13 (information to provide): https://eur-lex.europa.eu/eli/reg/2016/679/oj
- GDPR Article 27 (EU representative): same link.
- Apple's App Store Review Guidelines 5.1.1 (privacy policy, account deletion):
  https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage
- CCPA applies only to a "business" over its thresholds. The revenue threshold is $26,625,000 for
  2025–2026 and $28,488,750 from 1 Jan 2027 (https://www.cppa.ca.gov/regulations/cpi_adjustment.html),
  so it very likely doesn't apply at launch. The US section is written to the CCPA standard anyway.
- California's CalOPPA requires a posted privacy policy and a statement on how we respond to
  browser "Do Not Track" signals (Bus. & Prof. Code 22575(b)(5)):
  https://california.public.law/codes/business_and_professions_code_section_22575
- EU-US Data Privacy Framework: still valid. The General Court dismissed the Latombe challenge
  (T-553/23) on 3 Sep 2025, and the appeal C-703/25 P is pending (**UNCONFIRMED** after Nov 2026):
  https://curia.europa.eu/site/upload/docs/application/pdf/2025-09/cp250106en.pdf
- UK GDPR Article 27 (UK representative):
  https://www.legislation.gov.uk/eur/2016/679/article/27
- See `moderation-process.md` for the NCMEC, UK and EU sources.
