# Blue Date Android screen guide

The numbers follow the 40-screen design board. Blue Date Live uses the same routes and member data as the web app. Some screens are steps, tabs or gestures on one route. A new account, a member under review and an approved member each see different parts of the app.

For the emulator setup and Fast Refresh, see [Android development](README.md). The installed release opens the hosted site. Local edits appear in **Blue Date Live**.

## Discover and match

| # | Screen | Where to find it |
| --- | --- | --- |
| 01 | Home | Open Home. The featured card uses a shared time or an upcoming plan. When the discovery queue is empty, date ideas replace profile recommendations. |
| 02 | Swipe deck | Tap Swipe, then choose the card view in Discover. On a development build with an empty queue, **Try demo swipes** opens fictional profiles. |
| 03 | Pass | Drag the top card left to see Pass. Release beyond the threshold or tap the X. |
| 04 | Like | Drag right to see Like. Release beyond the threshold or tap the heart. |
| 05 | Mutual match | A confirmed mutual like opens the celebration. In the isolated demo, swipe right on Maya. Demo actions never send likes or messages. |
| 06 | Member profile | Open a person from Discover or tap a name in chat. Use the photo arrows, read shared time, and view profile prompts. |
| 07 | Likes | Switch between Received, Sent and Matches. Paid Direct Hello conversations stay in Chats. |
| 08 | Filters | Open Filters from Discover or choose Me → Settings → Discovery filters. Extra options depend on membership. |

## Join and verify

Use a separate signed-out browser to review the entry screens while keeping an approved account open in the emulator.

| # | Screen | Where to find it |
| --- | --- | --- |
| 09 | Welcome | Visit `/` while signed out. |
| 10 | Email sign-in | Choose Sign in or start an application at `/login`. |
| 11 | Email verification | Request a sign-in email. Use the link or the code if the email includes one. |
| 12 | Profile basics | A signed-in person without a profile starts at `/onboarding`. |
| 13 | Photos | Continue to the photos step to add and reorder photos. |
| 14 | Work and availability | Choose trade and shift details and mark free times. Complete the remaining application items to submit. |
| 15 | ID verification | Open the identity check from the pending or account screen when eligible. Stripe test mode uses simulated checks. |
| 16 | Application status | `/pending` displays the member’s actual review state. |

## Messages and plans

| # | Screen | Where to find it |
| --- | --- | --- |
| 17 | Inbox | Tap Chats. |
| 18 | Conversation | Open a thread. Both people need Deluxe or VIP to chat. Otherwise the upgrade message replaces the composer. Media controls depend on permission from the other person. |
| 19 | Shared free time | Choose Find a time in a conversation, or Plan a date from Home when available. |
| 20 | Date invitation | Select a time and continue to the date idea, place and note. Only the final send action creates an invitation. |
| 21 | Your plans | Choose Plans from Home to view Upcoming, Invites and Past. |
| 22 | Local events | Choose Local events in the Home menu. Saved events are stored on this device. |
| 23 | Notifications | Tap the bell on Home, then All activity to open the full feed and the unread filter. |
| 24 | Dating assistant | Choose Dating assistant from the menu. Review suggestions in chat before sending. Provider features depend on configuration. |

## Profile and membership

| # | Screen | Where to find it |
| --- | --- | --- |
| 25 | My profile | Tap Me to see profile strength, membership and balance. |
| 26 | Edit profile | Choose Edit profile to update details, interests, prompts and availability. |
| 27 | Media library | Choose Media library. Open Add media to preview an image, introduction or private photo. |
| 28 | Favorites | Bookmark a member, then open Favorites from Me or the main menu. |
| 29 | Visitors | Choose Profile visitors from Me. Reveal options depend on your account. |
| 30 | Membership | Choose Manage in the membership card. |
| 31 | Coin shop | Tap the balance or choose Open coin shop in Membership. |
| 32 | Boost | Choose Boost my profile on Me or open Boost from Discover. Review the cost before confirming. |

## Privacy and support

| # | Screen | Where to find it |
| --- | --- | --- |
| 33 | Settings | Tap the gear on Me. Set the theme and manage notifications. |
| 34 | Hidden contacts | Choose Hidden contacts in Settings. Private labels appear only when the server can load the list. |
| 35 | Account security | Open Privacy & security for sign-in, activity visibility, blocks, calls and data controls. |
| 36 | Safety center | Open Safety center in the main menu or the safety guide in Plans. |
| 37 | Help and support | Open Help & support for search, private requests and replies. |
| 38 | Terms and guidelines | Open Terms of service in Help and policies. The guidelines are linked below the sections. |
| 39 | Privacy policy | Open Privacy policy in Help and policies. |
| 40 | Billing and refunds | Open Billing and refunds in Help and policies. Request a refund opens a support form with the topic selected. |

Local development can use the public Supabase configuration for a signed-in member. Features such as private contact management, saving moderated profile changes, submitting media, Stripe checkout and identity checks need configured server credentials. Keep those credentials out of Android builds.
