import type { ComponentType } from "react";
import Overview from "./pages/overview";
import HowItWorks from "./pages/how-it-works";
import Chip from "./pages/chip";
import Transparency from "./pages/transparency";
import Contracts from "./pages/contracts";
import Faq from "./pages/faq";
import Glossary from "./pages/glossary";
import Features from "./pages/features";

/** Page content by slug. A new page needs an entry here and in registry.ts. */
export const BODIES: Record<string, ComponentType> = {
  "": Overview,
  "how-it-works": HowItWorks,
  features: Features,
  chip: Chip,
  transparency: Transparency,
  contracts: Contracts,
  faq: Faq,
  glossary: Glossary,
};
