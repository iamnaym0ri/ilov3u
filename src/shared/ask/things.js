// What each thing is for, and how it's called on ilov3u's page in the iPhone's Settings: a switch, or a value to choose
// (`pick`: what it says when it's off, and what it should say).
export const THINGS = Object.freeze({
  microphone: { title: "the microphone is asleep", line: "voice notes need it. it only listens while you record one.", row: "Microphone", on: "the microphone is on now ♡" },
  camera: { title: "the camera is asleep", line: "it reads the code on your partner’s phone, nothing else.", row: "Camera", on: "the camera is on now ♡" },
  photos: { title: "your photos are closed", line: "open them, and pictures from your chat go straight into your library.", row: "Photos", pick: ["None", "Add Photos Only"], on: "saving to photos works now ♡" },
  location: { title: "location is asleep", line: "roughly where you are, only while the app is open, to say how far apart you two are.", row: "Location", pick: ["Never", "While Using the App"], on: "location is on now ♡" },
  music: { title: "Apple Music is asleep", line: "ilov3u looks for songs there. you don’t need a membership.", row: "Media & Apple Music", on: "you can look for songs now ♡" },
  notifications: { title: "notifications are asleep", line: "so you hear it when something from your person comes.", row: "Allow Notifications", on: "notifications are on now ♡" },
  lockscreen: { title: "your lock screen is asleep", line: "drawings land there on a little card. iOS calls it a live activity.", row: "Live Activities", on: "drawings can land there now ♡" },
});
