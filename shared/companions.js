// The little characters who can live on the home screen (src/world/companions/), shared by the
// sealed `status` item (the saved pick, shared/checkin.js, phase 5c) and the app. The source app's characters were
// third-party and stayed behind; original chibis arrive in phase 7. Until then: one placeholder.
export const COMPANIONS = [{ id: "_placeholder", name: "Buddy", from: "placeholder until phase 7" }];

/**
 * Whether companions show at all (#268 fix 7): off until the real characters come (step 9), so the
 * placeholder never wanders over the chat or covers the Us card. The one switch: the app's stage,
 * the "your companion" row in Us and its screen all read it. The engine, its lab (development
 * builds) and its tests stay as they are.
 */
export const COMPANIONS_ON = false;

export const COMPANION_IDS = COMPANIONS.map((companion) => companion.id);
export const companionById = Object.fromEntries(COMPANIONS.map((companion) => [companion.id, companion]));
