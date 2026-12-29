// The little one on its tile (Meanwhile.jsx): its own file, so the whole cast loads after the waiting screen is up.
import { Critter, isCritter } from "../me/us/critters.jsx";
import "../me/us/critters.css";

export default function LittleOne({ name }) {
  return <Critter name={isCritter(name) ? name : "cat"} size={58} />;
}
