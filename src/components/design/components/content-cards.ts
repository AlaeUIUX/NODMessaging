import type { ComponentType } from "react";
import AttachMenu from "./pages/cards/AttachMenu";
import Board from "./pages/cards/Board";
import Checklist from "./pages/cards/Checklist";
import Doodle from "./pages/cards/Doodle";
import Event from "./pages/cards/Event";
import Invoice from "./pages/cards/Invoice";
import Location from "./pages/cards/Location";
import Payment from "./pages/cards/Payment";
import Plan from "./pages/cards/Plan";
import Poll from "./pages/cards/Poll";
import Reminder from "./pages/cards/Reminder";
import SplitBill from "./pages/cards/SplitBill";
import StageField from "./pages/cards/StageField";
import TicTacToe from "./pages/cards/TicTacToe";
import Wheel from "./pages/cards/Wheel";

export const CARDS_CONTENT: Record<string, ComponentType> = {
  "attach-menu": AttachMenu,
  poll: Poll,
  checklist: Checklist,
  reminder: Reminder,
  event: Event,
  location: Location,
  plan: Plan,
  board: Board,
  payment: Payment,
  invoice: Invoice,
  "split-bill": SplitBill,
  doodle: Doodle,
  "tic-tac-toe": TicTacToe,
  wheel: Wheel,
  "stage-field": StageField,
};
