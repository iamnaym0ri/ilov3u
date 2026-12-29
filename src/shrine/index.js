// The shrine (phase 5b): the app's home page (ProfilePage, at the world's index route), decorated by
// the two of them on sealed space items, and the parts it was built from. The source app's public
// page for visitors (its profile card, interests, door and splash) stays here as parts: a public copy
// waits for phase 11, so no public route exists and nothing here calls one.
export { default as ProfilePage, storyDays } from "./ProfilePage.jsx";
export { default as ProfileCard } from "./ProfileCard.jsx";
export { default as InterestTiles } from "./InterestTiles.jsx";
export { default as EnterSplash } from "./EnterSplash.jsx";
export { default as Door } from "./Door.jsx";
export { default as SongCard } from "./SongCard.jsx";
export { default as WorldWelcome } from "./WorldWelcome.jsx";
export { default as Decorate } from "./Decorate.jsx";
export { default as InterestIcon, INTEREST_LABELS } from "./InterestIcon.jsx";
export { IntroSplash, PinBoard, ProfileBio, ProfileLinks, ProfileLoves, TodayCard, ViewCount, useIntroSong } from "./PublicStatus.jsx";
// lists/69, 71, 72, 74, 75: the centre stage (each person's shrine, made by their partner) and its editor.
export { Caption, EditButton, Portrait, PortraitFrame, ShrineName, StoryLine, WhoseSwitch, leanOf, nameSize, placeLine } from "./stage/Stage.jsx";
export { DRAWN, NameLine } from "./stage/NameLine.jsx";
export { Ledge, frameGifts, ledgeRow, season } from "./stage/Ledge.jsx";
export { FrameGifts } from "./stage/FrameGifts.jsx";
export { GiftPicker } from "./stage/GiftPicker.jsx";
export { AboutBoard, boardOrder } from "./stage/AboutBoard.jsx";
export { SongCard as StageSong, providerOf } from "./stage/SongCard.jsx";
export { EqBars } from "./stage/art.jsx";
export { PIN_KINDS, TABS as EDITOR_TABS, DecoratePanel } from "./Decorate.jsx";
