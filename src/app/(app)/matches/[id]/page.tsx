import { Inbox } from "../Inbox";

export const metadata = { title: "Conversation" };

export default async function ChatPage(props: PageProps<"/matches/[id]">) {
  return <Inbox selected={(await props.params).id} />;
}
