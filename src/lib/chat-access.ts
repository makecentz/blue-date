// The database enforces this rule in public.can_chat. This only explains it.
export type ChatAccess = { self_paid: boolean; partner_paid: boolean };

export const NO_CHAT: ChatAccess = { self_paid: false, partner_paid: false };

export function chatLock(name: string, { self_paid, partner_paid }: ChatAccess) {
  if (self_paid && partner_paid) return null;
  if (self_paid)
    return {
      title: name + " needs a membership to chat",
      body:
        "Your membership is active. You can chat once " + name +
        " has Deluxe or VIP too. They’ll see a message asking them to upgrade when they open this chat.",
      upgrade: false,
    };
  return {
    title: "Upgrade to chat with " + name,
    body: partner_paid
      ? name + " is already a paying member. Get Deluxe or VIP to start chatting."
      : "Chat opens when you and " + name + " both have Deluxe or VIP.",
    upgrade: true,
  };
}
