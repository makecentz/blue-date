import { Discover } from "./Discover";
export const metadata = { title: "Discover" };
export default async function DiscoverPage({ searchParams }: PageProps<"/discover">) {
  return <Discover query={await searchParams} />;
}
