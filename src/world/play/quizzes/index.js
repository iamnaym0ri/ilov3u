// Quizzes for each other.
// - QuizzesEntry: the play hub's card (light; the play hub places it).
// - QuizzesPage: every quiz screen under /world/play/quizzes/* (World.jsx loads it lazily).
export { QuizzesEntry } from "./QuizzesEntry.jsx";
export const loadQuizzesPage = () => import("./QuizzesPage.jsx");
