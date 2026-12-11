import type { ComponentType } from "react";
import Colour from "./Colour";
import Depth from "./Depth";
import Emails from "./Emails";
import Foundation from "./Foundation";
import Logo from "./Logo";
import Motion from "./Motion";
import Shape from "./Shape";
import Typography from "./Typography";
import Voice from "./Voice";

/** Each page's body, by slug (see ../pages.ts for titles and order). */
export const CONTENT: Record<string, ComponentType> = {
  foundation: Foundation,
  voice: Voice,
  logo: Logo,
  colour: Colour,
  typography: Typography,
  shape: Shape,
  depth: Depth,
  motion: Motion,
  emails: Emails,
};
