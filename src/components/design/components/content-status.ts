import type { ComponentType } from "react";
import BarChart from "./pages/status/BarChart";
import BlockBar from "./pages/status/BlockBar";
import DashboardRow from "./pages/status/DashboardRow";
import DonutChart from "./pages/status/DonutChart";
import DotTrack from "./pages/status/DotTrack";
import Figure from "./pages/status/Figure";
import Gauge from "./pages/status/Gauge";
import Landing from "./pages/status/Landing";
import LoadFailed from "./pages/status/LoadFailed";
import LockScreen from "./pages/status/LockScreenPage";
import Offline from "./pages/status/Offline";
import Skeleton from "./pages/status/Skeleton";
import StackedBar from "./pages/status/StackedBar";
import Toast from "./pages/status/Toast";
import TrendChart from "./pages/status/TrendChart";
import Upload from "./pages/status/Upload";

export const STATUS_CONTENT: Record<string, ComponentType> = {
  toast: Toast,
  skeleton: Skeleton,
  "load-failed": LoadFailed,
  offline: Offline,
  upload: Upload,
  landing: Landing,
  "lock-screen": LockScreen,
  "trend-chart": TrendChart,
  "donut-chart": DonutChart,
  "bar-chart": BarChart,
  "stacked-bar": StackedBar,
  gauge: Gauge,
  "block-bar": BlockBar,
  "dot-track": DotTrack,
  figure: Figure,
  "dashboard-row": DashboardRow,
};
