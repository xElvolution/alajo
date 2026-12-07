import { FAQ_SECTIONS } from "./faq-sections";

/**
 * Every docs page, in sidebar order. To add a page (for example Features), write it in pages/ and add one entry here:
 * the sidebar, the table of contents, search and static generation all read from this list.
 * Page bodies are attached in bodies.ts so this list stays light enough for the client (nav and search).
 */
export type Section = { id: string; title: string };
export type DocPage = { slug: string; title: string; group: string; description: string; sections: Section[]; terms: string };

export const GROUPS = ["Start", "Protocol", "Reference"] as const;

export const PAGES: DocPage[] = [
  {
    slug: "", title: "Overview", group: "Start",
    description: "What Alajo is, what the chip decides and what the contract does.",
    sections: [{ id: "what-the-chip-decides", title: "What the chip decides" }, { id: "what-the-contract-does", title: "What the contract does" }, { id: "where-to-go-next", title: "Where to go next" }],
    terms: "ajo esusu chama tontine savings circle collector usdt0 x layer status mainnet",
  },
  {
    slug: "how-it-works", title: "How a circle works", group: "Start",
    description: "Seats, contributions, bonds, missed rounds, payouts, finishing and fees.",
    sections: [{ id: "creating", title: "Creating a circle" }, { id: "seats", title: "Seats and payout order" }, { id: "contributions", title: "Contributions" }, { id: "missed-rounds", title: "Missed rounds and the bond" }, { id: "payout", title: "Payout and the closing transaction" }, { id: "finishing", title: "Finishing and bond withdrawal" }, { id: "fees", title: "Fees" }],
    terms: "create join seat contribute bond slash miss late close round payout withdraw fee gas okb period daily weekly monthly",
  },
  {
    slug: "features", title: "Features", group: "Start",
    description: "Family seats and bond cover: what they do, how they work and how they are tested.",
    sections: [{ id: "family-seats", title: "Family seats" }, { id: "backer-flow", title: "How backing works" }, { id: "backer-money", title: "Where the money goes" }, { id: "bond-cover", title: "Bond cover" }, { id: "exposure", title: "Exposure" }, { id: "tested", title: "How it is tested" }],
    terms: "family seat backer back bond post namebacker joinfor contributefor pay for someone diaspora cover exposure walk away whole pot n minus 1 shares",
  },
  {
    slug: "chip", title: "The chip", group: "Protocol",
    description: "The TapeOut processor, the chip's state, inputs and outputs, the payout rule and the proof.",
    sections: [{ id: "processor", title: "The TapeOut processor" }, { id: "state", title: "State" }, { id: "inputs", title: "Inputs" }, { id: "outputs", title: "Outputs" }, { id: "payout-rule", title: "The payout rule" }, { id: "why-fixed", title: "Why nobody can edit the rules" }, { id: "proof", title: "Exhaustive proof" }],
    terms: "tapeout tap-02 netlist nand latch step circuit received deferred paid accepted recipient slash done allpaid proof sha256",
  },
  {
    slug: "transparency", title: "On-chain transparency", group: "Protocol",
    description: "Events, read functions and how to check every decision yourself.",
    sections: [{ id: "events", title: "Events" }, { id: "reads", title: "Reading state" }, { id: "verify", title: "What you can check, and where" }, { id: "app-reads", title: "How the app reads the chain" }],
    terms: "events circlecreated joined started contributed slashed paidout roundclosed finished bondwithdrawn backernamed backed paidfor bondreturned getcircle getseats chipread explorer verify rpc",
  },
  {
    slug: "contracts", title: "Contracts", group: "Protocol",
    description: "Contract addresses on X Layer, network settings, the interface and errors.",
    sections: [{ id: "alajo", title: "Alajo" }, { id: "third-party", title: "TapeOut and token" }, { id: "network", title: "Network" }, { id: "interface", title: "Interface" }, { id: "errors", title: "Errors" }],
    terms: "address alajocircles chip id treasury processor transistors factory usdt0 chain id 196 rpc interface abi errors deployed",
  },
  {
    slug: "faq", title: "FAQ", group: "Reference",
    description: "Short answers to common questions.",
    sections: FAQ_SECTIONS,
    terms: "questions money miss early order rules fee bond wallet size mainnet",
  },
  {
    slug: "glossary", title: "Glossary", group: "Reference",
    description: "Terms used across Alajo and TapeOut.",
    sections: [],
    terms: "ajo backer family seat exposure cover bond beat close contribution deferred netlist pot processor round seat slash tap-02 tape-out usdt0 x layer",
  },
];

export const pageHref = (p: DocPage) => (p.slug ? `/${p.slug}` : "/");
export const findPage = (slug: string) => PAGES.find((p) => p.slug === slug);
