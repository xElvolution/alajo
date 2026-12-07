/**
 * Everyone shown on the team page. Add a person by adding an entry here; nothing else needs to change.
 * Only list real people, with details they have approved. Photos go in public/team/ and are optional:
 * without one, the page draws the initial on a plain tile.
 */
export type Member = {
  name: string;
  role: string;
  /** One or two plain sentences, in the person's own words where possible. Optional. */
  bio?: string;
  /** Path under public/, e.g. "/team/name.jpg". Optional. */
  photo?: string;
  links?: { label: string; href: string }[];
};

export const TEAM: Member[] = [
  {
    name: "Elvolution",
    role: "Founder, builder",
    links: [{ label: "X", href: "https://x.com/0xElvolution" }],
  },
];
