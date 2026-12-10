import type { ComponentType } from "react";
import ActionMenuPage from "./pages/mind/ActionMenuPage";
import AmountFieldPage from "./pages/mind/AmountFieldPage";
import BlockEditorPage from "./pages/mind/BlockEditorPage";
import BookSearchPage from "./pages/mind/BookSearchPage";
import FilterPage from "./pages/mind/FilterPage";
import GroupMindPage from "./pages/mind/GroupMindPage";
import HoldMenuPage from "./pages/mind/HoldMenuPage";
import MediaPickerPage from "./pages/mind/MediaPickerPage";
import MindBlockPage from "./pages/mind/MindBlock";
import MindEditorPage from "./pages/mind/MindEditorPage";
import MoveSheetPage from "./pages/mind/MoveSheetPage";
import PasteFieldPage from "./pages/mind/PasteFieldPage";
import ScopeToolsPage from "./pages/mind/ScopeToolsPage";
import SortCardPage from "./pages/mind/SortCard";
import WidgetBoardPage from "./pages/mind/WidgetBoardPage";
import WidgetIntroPage from "./pages/mind/WidgetIntroPage";
import WidgetPage from "./pages/mind/WidgetPage";
import WidgetSheetsPage from "./pages/mind/WidgetSheetsPage";

export const MIND_CONTENT: Record<string, ComponentType> = {
  "mind-block": MindBlockPage,
  "sort-card": SortCardPage,
  "block-editor": BlockEditorPage,
  "group-mind": GroupMindPage,
  "mind-editor": MindEditorPage,
  "move-sheet": MoveSheetPage,
  "paste-field": PasteFieldPage,
  "media-picker": MediaPickerPage,
  "book-search": BookSearchPage,
  "amount-field": AmountFieldPage,
  "scope-tools": ScopeToolsPage,
  "mind-filter": FilterPage,
  "action-menu": ActionMenuPage,
  "hold-menu": HoldMenuPage,
  widget: WidgetPage,
  "widget-board": WidgetBoardPage,
  "widget-sheets": WidgetSheetsPage,
  "widget-intro": WidgetIntroPage,
};
