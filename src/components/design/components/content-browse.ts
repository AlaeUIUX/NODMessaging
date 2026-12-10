import type { ComponentType } from "react";
import { GroupBannerPage, ChannelsPage, GroupInvitesPage, GroupSettingsPage, InvitePage, LogoMarkPage, MutePage, NewChatPage, NewGroupPage, PalettePage, ProfilePage, SettingsRowPage } from "./pages/browse/People";
import { ActionSheetPage, ChatHoldPage, ChatListsPage, InboxRowPage } from "./pages/browse/Inbox";
import { CollectionPage, ExploreWallPage, InterestsPage, MapPage, ThingTilePage } from "./pages/browse/Explore";
import { InboxHeaderPage, StatusBarPage, TabBarPage } from "./pages/browse/Chrome";
import { SharedLinkPage, ShareSheetPage } from "./pages/browse/Share";

export const BROWSE_CONTENT: Record<string, ComponentType> = {
  "inbox-row": InboxRowPage,
  "chat-lists": ChatListsPage,
  "settings-row": SettingsRowPage,
  "group-invites": GroupInvitesPage,
  "chat-hold": ChatHoldPage,
  "action-sheet": ActionSheetPage,
  "new-chat": NewChatPage,
  mute: MutePage,
  "new-group": NewGroupPage,
  "group-banner": GroupBannerPage,
  profile: ProfilePage,
  invite: InvitePage,
  "logo-mark": LogoMarkPage,
  "thing-tile": ThingTilePage,
  collection: CollectionPage,
  "explore-wall": ExploreWallPage,
  map: MapPage,
  interests: InterestsPage,
  "tab-bar": TabBarPage,
  "inbox-header": InboxHeaderPage,
  "status-bar": StatusBarPage,
  channels: ChannelsPage,
  "group-settings": GroupSettingsPage,
  palette: PalettePage,
  "share-sheet": ShareSheetPage,
  "shared-link": SharedLinkPage,
};
