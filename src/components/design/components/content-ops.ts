import type { ComponentType } from "react";
import Broadcast from "./pages/ops/Broadcast";
import BroadcastSheet from "./pages/ops/BroadcastSheet";
import Crew from "./pages/ops/Crew";
import Filters from "./pages/ops/Filters";
import FloorMap from "./pages/ops/FloorMap";
import Log from "./pages/ops/Log";
import Menu from "./pages/ops/Menu";
import OnAir from "./pages/ops/OnAir";
import Radio from "./pages/ops/Radio";
import Request from "./pages/ops/Request";
import RequestSheet from "./pages/ops/RequestSheet";
import Ring from "./pages/ops/Ring";
import Setup from "./pages/ops/Setup";
import TaskRow from "./pages/ops/TaskRow";
import Where from "./pages/ops/Where";
import ZoneEditor from "./pages/ops/ZoneEditor";
import ZoneMenu from "./pages/ops/ZoneMenu";
import ZoneStatus from "./pages/ops/ZoneStatus";
import ZoneTile from "./pages/ops/ZoneTile";

export const OPS_CONTENT: Record<string, ComponentType> = {
  "op-crew": Crew,
  "op-staffing-ring": Ring,
  "op-zone-status": ZoneStatus,
  "op-zone-tile": ZoneTile,
  "op-zone-menu": ZoneMenu,
  "op-floor-map": FloorMap,
  "op-where": Where,
  "op-task-row": TaskRow,
  "op-request": Request,
  "op-request-sheet": RequestSheet,
  "op-broadcast": Broadcast,
  "op-broadcast-sheet": BroadcastSheet,
  "op-filters": Filters,
  "op-log": Log,
  "op-menu": Menu,
  "on-air": OnAir,
  "op-radio": Radio,
  "op-setup": Setup,
  "op-zone-editor": ZoneEditor,
};
