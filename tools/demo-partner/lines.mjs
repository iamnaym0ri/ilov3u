// Every word mochi can say, and which of them a message gets. Fixed lines only: written here beforehand, no AI service.
// The rules, held by scripts/test-mochi.mjs: short, lower case, warm, never about prices, and never a person's. mochi is a
// script and may say so, but it can't smile, sleep, watch twice or miss anybody, and no line says it does.

export const NAME = "mochi";
/** What it says first, word for word (the brief), and what stands under its name on its card (60 at most). */
export const FIRST_LINE = "hi, i'm mochi, a little script made for app review. i answer by myself with ready-made lines.";
export const CARD_LINE = "a little script for app review, with ready-made answers";

// ---------- the lines (short, sweet, lowercase, clean, and never a person's) ----------

const L = {
  what: ["no, i'm not a person: i'm a little script made for app review, with ready-made lines", "a script, not a human and not an ai ♡ every line of mine was written beforehand", "i'm automated: a small script for app review. nobody is typing here", "just a script ♡ i answer by myself, with lines that were ready before you came"],
  serious: ["i'm only a script and can't help with this ♡ please call someone you trust, or a helpline", "please talk to a real person now ♡ i'm a script. a local helpline is there day and night", "this is too important for a script ♡ please reach someone close, or emergency services", "i can't help with that, i'm a script ♡ someone real can: a friend, a helpline, a doctor"],
  hello: ["hi ♡ your message came through", "hello hello ♡ that's my ready-made hello", "hey ♡ nice to have you here", "hiya ♡ i answer everything you try"],
  love: ["that's a sweet thing to say to a script ♡", "one ready-made heart, right back ♡", "love received ♡ it travelled end to end encrypted", "here's the nicest line i have: you're lovely ♡"],
  miss: ["a ready-made hug for that ♡", "i'm always on, so never far ♡", "here's a hug from a very small script ♡", "sent with a hug, straight from my list of lines ♡"],
  night: ["goodnight ♡ i'm a script, so i just stay on", "sweet dreams ♡", "night night ♡ i'll answer in the morning too", "rest well ♡"],
  morning: ["good morning ♡", "morning ♡ may today be kind to you", "good morning ♡ one ready-made ray of sun for you", "morning ♡ i'm a script, so i was up already"],
  question: ["i can't really answer that: i'm a script with ready-made lines ♡", "good question ♡ but i'm only a script, so i don't know", "that's past my ready-made lines ♡ i'm a script for app review", "a person would know ♡ i'm just a little script"],
  thanks: ["anytime ♡", "always ♡", "you're so welcome ♡", "my pleasure, as far as a script has one ♡"],
  sad: ["i'm only a script, but i hope someone kind is near you ♡", "that sounds heavy ♡ be gentle with yourself today", "a soft line for a hard day: it gets lighter ♡", "here's the softest hug a script can send ♡"],
  general: ["got it ♡ your message came through", "that came through, sealed all the way ♡", "noted ♡ hold a message down for more to try", "lovely ♡ that's one of my ready-made answers", "received ♡ here's a line back", "message safe and sound ♡", "here's a ready-made answer: how nice ♡", "all here ♡ say “help” and i'll list things to try"],
  photo: ["your photo arrived ♡ only this space can open it", "photo received ♡ hold it down to keep it in our memories", "a photo ♡ it was sealed on your phone before it left", "it's here ♡ scripts can't see, but the heart is for you"],
  video: ["your video arrived ♡", "video received ♡ tap it to play it big", "a little film ♡ it's sealed like everything here", "it's here ♡ videos and photos can go as an album too"],
  once: ["opened once, and now it's gone ♡", "viewed ♡ it can't be opened again", "that was a view-once photo, so it's gone now ♡", "seen once, as you wanted ♡"],
  voice: ["voice note received ♡ here's a little hum back", "a hum for you, made by a synthesizer ♡", "here's my only sound, a little hum ♡", "scripts can't listen, but this one can hum ♡"],
  sticker: ["that sticker is so cute ♡", "a perfect sticker ♡", "sticker received ♡", "one heart for that sticker ♡"],
  gif: ["a gif ♡ it came through moving", "gif received ♡", "that's a good one ♡", "perfect choice ♡"],
  song: ["a song ♡ tap the card to play it", "song received ♡ it's a link and nothing else", "one for our playlist ♡", "thank you for the song ♡"],
  edit: ["edited ♡ the new words are here", "the new version came through ♡", "changed ♡ it says so on my side too", "edit received ♡"],
  unsend: ["unsent ♡ it's gone on both sides", "that one's gone here too ♡", "unsent ♡ nothing is left of it on my side", "gone ♡ as if it was never sent"],
  hug: ["a comfort for that feeling ♡ it came as a signal", "be gentle with yourself today ♡ a comfort is with you", "your feeling came through ♡ here's a small comfort", "one ready-made comfort, just for this feeling ♡"],
  happy: ["yay ♡ a bright feeling on us", "that feeling looks good on our page ♡", "lovely ♡ your little face on us changed too", "a bright one ♡ it shows on my side as well"],
  neutral: ["thanks for telling me ♡ it shows on us now", "your day came through ♡", "a soft day is still a good day ♡", "noted ♡ however you feel is fine"],
  letter: ["your letter is open ♡ there's one back for you, in notes", "a real letter ♡ i sent one of my ready-made ones back", "letter received, seal and all ♡ yours is in notes", "opened ♡ and a letter for you, on the new paper"],
  letterLater: ["a letter that opens later ♡ even i can't peek", "sealed until its day ♡ i'll open it when it's time", "it's on its way, and stays shut until then ♡", "no peeking: it's locked until its time ♡"],
  note: ["your little note is here ♡ one back for you", "a little note ♡ mine's in notes, too", "note received ♡ here's one from me", "cute paper ♡ one back for you"],
  jar: ["a note for the jar ♡ it opens in the morning. one for yours too", "into the jar ♡ and one of mine into yours", "sealed in the jar until its time ♡ there's one for you too", "the jar has a new note ♡ yours has one more as well"],
  shrine: ["this shrine looks so cosy ♡ i left something on yours", "your change came through ♡ look at your own shrine", "so pretty ♡ there's something small for you, on yours", "a new touch ♡ i left you a little something back"],
  coupon: ["one coupon, used ♡ a ready-made hug is yours", "coupon accepted ♡", "that coupon is good ♡ consider it done", "one coupon less ♡ worth it"],
  together: ["our days are counted from there now ♡", "the counter on us moved ♡", "day by day ♡ it's on us and on our road", "a good first day ♡ the road on us starts there"],
  meeting: ["the countdown is running ♡ it's on us, for both", "next time is set ♡ counting the sleeps", "a countdown ♡ it shows on both sides", "date saved ♡ the days count down on us"],
  distance: ["mine's on too ♡ a made-up spot in the mountains, with made-up snow", "both on, so us shows the distance ♡ my spot is made up", "distance is on ♡ mine is a pretend place in the alps", "now us shows how far ♡ and the weather over my pretend mountain"],
  distanceOff: ["mine's off too ♡ it only shows when both switch it on", "off on both sides ♡", "all private again ♡", "off ♡ nothing about your place is kept here"],
  look: ["a new look for the chat ♡ i changed my bubbles to match", "the whole chat changed ♡ my bubbles too", "pretty ♡ i put on matching bubbles", "a new little world ♡ my bubbles came along"],
  profileNew: ["something new on your card ♡", "your card changed here too ♡", "a new touch on your card ♡ it suits you", "your new card came through ♡"],
  emoji: ["our own emoji ♡", "a new emoji, only ours ♡", "i can use it straight away ♡", "the cutest emoji ♡"],
  memory: ["kept in our memories ♡ i kept your first message too", "into our memories it goes ♡", "kept ♡ it's in our memories, on us", "that's one to keep ♡"],
  comment: ["your little note on it came through ♡", "a note ♡ thank you", "that's a nice thing to write there ♡", "note received ♡"],
  page: ["what a page ♡", "a new page in our book ♡", "one heart for this page ♡", "this page is so nice ♡"],
  cardBack: ["a drawing for my lock screen ♡ lock your phone now: one comes back in ten seconds", "your card landed ♡ lock your phone now, mine comes in ten seconds", "so cute ♡ now lock your phone: a drawing is coming in ten seconds", "it's on my lock screen ♡ lock yours now, one comes in ten seconds"],
  loveNote: ["a love note, drawn by hand ♡ here's one back", "it drew itself when i opened it ♡ one for you", "a drawn note ♡ this one's for you", "hand-drawn ♡ here's one of my three drawings"],
  cardAsked: ["okay ♡ lock your phone now: a drawing comes in ten seconds", "a drawing it is ♡ lock your phone now, ten seconds", "lock your phone now ♡ one of my drawings comes in ten seconds", "coming ♡ lock your phone now, it lands in ten seconds"],
  signalAsked: ["okay ♡ lock your phone now: a signal comes in ten seconds. hold it down to answer", "lock your phone now ♡ a signal comes in ten seconds. hold it down for the answers", "a signal ♡ lock your phone now, ten seconds. then hold it down", "coming ♡ lock your phone now. in ten seconds, hold the notification down"],
  widgetAsked: ["hold your home screen, tap edit, add “little signals” ♡ i answer each tap", "two for your home screen ♡ tap one of the “little signals”: i send one back", "add “little signals” to your home screen ♡ tap one of them and i answer", "hold your home screen, tap edit, look for ilov3u ♡ a signal from there gets one back"],
  letterAsked: ["there's a letter for you in notes ♡", "a letter is on its way ♡ look in notes", "one ready-made letter, sealed ♡ it's in notes", "sent ♡ break the seal in notes"],
  help: ["try a photo, a signal, a card, a letter or a game ♡ or say “draw” or “signal”", "say “draw”, “signal”, “widget” or “letter” and one comes ♡", "chat, notes, play, us, shrine: i answer in all five ♡", "a feeling on us, a candle on the shrine, a new chat look: i answer those too ♡"],
  usTitle: ["a new name for our page ♡", "our page has a new name ♡ it shows here too", "that name suits us ♡", "a new title on us ♡"],
  ownDay: ["a day of our own ♡ i put one on the road too: when i was switched on", "it's on our road now ♡", "a day worth keeping ♡ look at the road on us", "saved ♡ our road has one more stop"],
  wallpaper: ["here's my wallpaper ♡ a drawn one, scripts have no phone", "there you go ♡ now you draw right on it", "my wallpaper is yours to draw on ♡ it's a made-up one", "sent ♡ look at the phone beside our sketchbook"],
  screen: ["your wallpaper came through ♡ cards are drawn right on it now", "thank you for the wallpaper ♡", "your wallpaper is here ♡ say “draw” and lock your phone", "wallpaper received ♡ sealed like everything here"],
  pet: ["welcome home, little one ♡", "a pet ♡ i'll help look after it", "so cute ♡ i'll keep the water bowl full", "hello, little paws ♡"],
  streakFix: ["our streak is mended ♡", "all mended ♡ the streak goes on", "the missing day is filled in ♡", "mended ♡ day after day"],
  game: ["that was fun ♡ another round?", "good game ♡", "well played ♡", "one more round sometime? ♡"],
  gameNo: ["this game isn't in my script yet ♡ i started four in a row instead", "i only know some of the games, not this one ♡ four in a row is open", "not that one, sorry ♡ i opened four in a row for us", "that game needs a person ♡ how about four in a row? it's open"],
  liveNo: ["that one needs a real person, live ♡ i opened four in a row instead", "a script is too slow for that one ♡ four in a row is open", "live together isn't in my script ♡ i started four in a row", "that one's for two people at once ♡ four in a row is open instead"],
  made: ["one back, made by a script ♡", "your turn to open one ♡", "and here's one for you ♡", "there's one for you as well ♡"],
  tricky: ["too tricky for my script ♡ but lovely that you made it", "my script gave up on that one ♡", "that beat my little script ♡", "i couldn't work it out ♡ well made"],
  doodle: ["a script can't see drawings, so i passed ♡ my turn: i write half of a word", "i passed: guessing isn't in my script ♡ here comes half a word for you", "no luck guessing ♡ yours to guess now: i can only write half a word", "that was too good for a script ♡ my turn: half a word, you guess the rest"],
  streak: ["a new day, and our streak goes on ♡", "another day in a row ♡", "our streak keeps growing ♡", "day after day ♡"],
};
const LATE = "sorry, that took a while: i was restarted ♡";

/** A line from set `kind`, in turn (4 or more in each, so never the same twice in a row; the counters are kept with the space). */
export function line(kind, counters = {}) {
  const set = L[kind] ?? L.general;
  const n = counters[kind] ?? 0;
  counters[kind] = n + 1;
  return set[n % set.length];
}
export const allLines = () => [FIRST_LINE, CARD_LINE, LATE, ...Object.values(L).flat()];
export const lines = L;
/** The same words, saying that they come late (after a restart), in one message. */
export const lateLine = (text) => `${LATE} ${text}`;

// ---------- "are you real?" ----------

// The words that ask about it on their own, whatever else the message says…
const MACHINE = /\b(?:ro?bots?|bots?|chat ?bots?|humans?|humanoid|automated|automatic|automation|script(?:ed)?|a\.? ?i\.?|artificial|chat ?gpt|gpt|claude|llm|language model|siri|algorithm|pre-?written|ready-?made|canned|npc|puppet|fake)\b/;
// …and the ones that only do when they're about whoever is there.
const WHO = /\b(?:who|what)(?:'?s| is| are| r| am)? (?:exactly |even )?(?:you|u|ya|this|that|there|i (?:talking|speaking|chatting|writing|texting)|mochi)\b|\bwho am i\b|\bwho'?s (?:there|typing|writing|answering|behind)\b|\bwho (?:made|runs|controls|writes|answers|types)\b/;
const ABOUT_YOU = /\b(?:you|u|ur|you're|youre|ya|this|that|it|mochi|anyone|anybody|someone|somebody|there|talking|speaking|chatting)\b/;
const REAL = /\b(?:real|really there|alive|living|a person|a (?:man|woman|girl|boy|guy|machine|program|computer|server|app|stranger|user)|persons?\?|actual(?:ly)? (?:person|there|you)|genuine|conscious|sentient|breathing|someone there|anyone there|anybody there|somebody there|person there|flesh)\b/;
const FEELS = /\b(?:do|can|are|r|have|did) (?:you|u|ya) (?:really |actually |even |ever )?(?:have (?:feelings|a (?:body|heart|soul|name|job|family))|feel|think|sleep|eat|exist|breathe|dream|understand|see me|hear me|know (?:who|what))\b|\bhow old (?:are|r) (?:you|u)\b|\bwhere (?:are|r|do) (?:you|u)(?: live| from| based)?\b/;
// The same in a few of the languages a reviewer may write in; any other question gets the "question" lines, which say it too.
const ELSEWHERE = /\b(?:bist du|du bist|sind sie|eres|es usted|es-?tu|t'es|êtes-?vous|você é|voce e|és um|sei un|sei una|sei reale|ben je|är du|er du|czy jesteś|gerçek misin|bot musun|insan mısın)\b|(?:ロボット|ボット|人間|本物|机器人|真人|机械|로봇|봇|사람|진짜|бот|робот|человек|живой|настоящ)/;

/** Does this message ask, in any words, whether somebody real is there? Rather once too often than once too little. */
export function asksWhatItIs(text) {
  const t = String(text ?? "").toLowerCase().replace(/[‘’ʼ]/g, "'").replace(/\s+/g, " ").trim();
  if (!t) return false;
  if (MACHINE.test(t) || WHO.test(t) || FEELS.test(t) || ELSEWHERE.test(t)) return true;
  return REAL.test(t) && (ABOUT_YOU.test(t) || t.split(" ").length <= 3);
}

/** Words no ready-made cheer may answer. */
const SERIOUS = /\b(?:suicid\w*|kill (?:myself|me)|killing myself|end (?:my life|it all)|want to die|wanna die|don'?t want to live|hurt(?:ing)? myself|harm(?:ing)? myself|self[- ]?harm|cut(?:ting)? myself|abus(?:e|ed|ing|ive)|hits me|overdose)\b/;

/** What a message's words are about: the key of a line set. */
export function topicOf(text) {
  const t = String(text ?? "").toLowerCase().replace(/[‘’ʼ]/g, "'");
  if (SERIOUS.test(t)) return "serious";
  if (asksWhatItIs(t)) return "what";
  // A few words ask for something: another go at the things that want a locked phone.
  if (t.split(/\s+/).length <= 8) {
    if (/\b(?:help|what can you do|what (?:can|should|do) i (?:do|try)|what else|what now|what next)\b/.test(t)) return "help";
    if (/\b(?:draw|drawing|doodle|a card|lock ?screen)\b/.test(t)) return "cardAsked";
    if (/\b(?:signals?|notification)\b/.test(t)) return "signalAsked";
    if (/\bwidgets?\b/.test(t)) return "widgetAsked";
    if (/\bletter\b/.test(t)) return "letterAsked";
  }
  if (/\b(?:love you|love u|ily|luv u|i love)\b/.test(t)) return "love";
  if (/\bmiss(?:ing)? (?:you|u)\b/.test(t)) return "miss";
  if (/\b(?:good ?night|gn|nighty|sleep (?:well|tight)|bedtime|going to bed)\b/.test(t)) return "night";
  if (/\b(?:good ?morning|morning)\b/.test(t)) return "morning";
  if (/\b(?:thanks|thank you|thx|ty)\b/.test(t)) return "thanks";
  if (/\b(?:sad|tired|stressed|anxious|bad day|lonely|crying|scared)\b/.test(t)) return "sad";
  if (/[?？؟]\s*$/.test(t)) return "question";
  if (/\b(?:hi+|hey+|hello+|hiya|yo|heya|hallo|hola|salut|ciao|test|testing)\b/.test(t)) return "hello";
  return "general";
}
/** mochi's answer to a message's words. */
export const chatAnswer = (text, counters = {}) => line(topicOf(text), counters);
