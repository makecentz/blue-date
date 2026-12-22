import { Discover } from "../discover/Discover";
export const metadata = { title: "Favorites" };
export default function Favorites() {
  return <Discover saved />;
}
