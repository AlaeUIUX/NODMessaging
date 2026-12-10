import type { ComponentType } from "react";
import { BROWSE_CONTENT } from "./content-browse";
import { CARDS_CONTENT } from "./content-cards";
import { MESSAGES_CONTENT } from "./content-messages";
import { MIND_CONTENT } from "./content-mind";
import { OPS_CONTENT } from "./content-ops";
import { STATUS_CONTENT } from "./content-status";
import Alert from "./pages/Alert";
import Avatar from "./pages/Avatar";
import Button from "./pages/Button";
import DatePicker from "./pages/DatePicker";
import Icons from "./pages/Icons";
import MoreOptions from "./pages/MoreOptions";
import SegmentedControl from "./pages/SegmentedControl";
import Sheet from "./pages/Sheet";
import SwipeToDelete from "./pages/SwipeToDelete";
import Switch from "./pages/Switch";
import TimePicker from "./pages/TimePicker";

/** Each component page's body, by slug (see ./registry.ts for titles and order). */
export const COMP_CONTENT: Record<string, ComponentType> = {
  button: Button,
  switch: Switch,
  "segmented-control": SegmentedControl,
  sheet: Sheet,
  alert: Alert,
  "date-picker": DatePicker,
  "time-picker": TimePicker,
  "more-options": MoreOptions,
  "swipe-to-delete": SwipeToDelete,
  avatar: Avatar,
  icons: Icons,
  ...MESSAGES_CONTENT,
  ...CARDS_CONTENT,
  ...STATUS_CONTENT,
  ...BROWSE_CONTENT,
  ...MIND_CONTENT,
  ...OPS_CONTENT,
};
