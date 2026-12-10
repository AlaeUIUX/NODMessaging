import type { ComponentType } from "react";
import Bubble from "./pages/messages/Bubble";
import Composer from "./pages/messages/Composer";
import FileIcon from "./pages/messages/FileIcon";
import ItemThumb from "./pages/messages/ItemThumb";
import Media from "./pages/messages/Media";
import MessageMenu from "./pages/messages/MessageMenu";
import PhotoViewer from "./pages/messages/PhotoViewer";
import PinnedMessages from "./pages/messages/PinnedMessages";
import Reactions from "./pages/messages/Reactions";
import Thread from "./pages/messages/Thread";
import Ticks from "./pages/messages/Ticks";

export const MESSAGES_CONTENT: Record<string, ComponentType> = {
  composer: Composer,
  "message-menu": MessageMenu,
  bubble: Bubble,
  thread: Thread,
  reactions: Reactions,
  "pinned-messages": PinnedMessages,
  media: Media,
  "photo-viewer": PhotoViewer,
  ticks: Ticks,
  "file-icon": FileIcon,
  "item-thumb": ItemThumb,
};
