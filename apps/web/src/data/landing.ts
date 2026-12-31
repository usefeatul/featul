/** Homepage copy, shared by the landing components and the `/index.md` twin. */
import { LIVE_DEMO_URL } from "@/config/auth";
import type { PricingPlanKey } from "@/types/plan";
import type { FaqItem } from "@/data/faqs";

export const landingHero = {
  title: "Build what your customers actually want",
  description:
    "Collect ideas, let customers vote, plan in public and tell everyone the moment it ships. One workspace, on your own domain.",
  primary: "Start free",
  secondary: "See a live board",
  secondaryHref: LIVE_DEMO_URL,
};

export const landingWorks = {
  title: "Works with the tools your team already uses",
  items: [
    { slug: "slack", name: "Slack", description: "Alerts as ideas land", href: "/integrations/slack" },
    { slug: "discord", name: "Discord", description: "Post to your channel", href: "/integrations/discord" },
    { slug: "github", name: "GitHub", description: "Issues on the roadmap", href: "/docs/developers/github-issues" },
    { slug: "notra", name: "Notra", description: "Sync changelog drafts", href: "/integrations/notra" },
    { slug: "canny", name: "Canny", description: "Import posts and votes", href: "/integrations/canny" },
    { slug: "nolt", name: "Nolt", description: "Move your boards over", href: "/integrations/nolt" },
  ],
  mcp: {
    title: "Triage feedback from Claude or Cursor",
    url: "https://api.featul.com/mcp",
    href: "/docs/developers/mcp",
  },
} as const;

export type LandingBandKey = "feedback" | "roadmap" | "changelog" | "help";

type LandingBand = {
  tab: string;
  /** Two lines of the headline. */
  title: [string, string];
  description: string;
  cta: string;
  href: string;
  screenshotAlt: string;
  cards: [LandingCard, LandingCard, LandingCard];
};

type LandingCard = { title: string; body: string };

export const landingBands: Record<LandingBandKey, LandingBand> = {
  feedback: {
    tab: "Feedback boards",
    title: ["Every request,", "in one place"],
    description:
      "Customers post ideas, vote and comment on a board with your brand. No more digging through chats, calls and spreadsheets.",
    cta: "Explore feedback boards",
    href: "/docs/getting-started/create-boards",
    screenshotAlt: "A public Featul feedback board with statuses, votes and comments",
    cards: [
      { title: "A widget inside your app", body: "Add one snippet and customers share ideas without ever leaving your product." },
      { title: "Duplicates caught early", body: "Similar posts show up as people type, so they vote instead of posting twice." },
      { title: "No account needed", body: "Guests and anonymous voters count too. You decide how open each board is." },
    ],
  },
  roadmap: {
    tab: "Roadmap",
    title: ["Plan it", "in public"],
    description:
      "Move requests from pending to shipped on a roadmap customers can follow. Your team decides what comes next.",
    cta: "Explore roadmaps",
    href: "/docs/getting-started/plan-roadmap",
    screenshotAlt: "The Featul roadmap with Pending, Review and Planned columns",
    cards: [
      { title: "Statuses that make sense", body: "Pending, review, planned, progress, completed. Rename them to match your team." },
      { title: "One thread per idea", body: "Merge duplicate requests so votes and comments add up in one place." },
      { title: "Private team notes", body: "Mention teammates and talk trade-offs without showing it on the public board." },
    ],
  },
  changelog: {
    tab: "Changelog",
    title: ["Ship it,", "then say so"],
    description:
      "Write the update once. Publish it to your changelog, the widget and the people who voted for it.",
    cta: "Explore changelogs",
    href: "/docs/getting-started/publish-updates",
    screenshotAlt: "Writing a changelog entry in the Featul editor",
    cards: [
      { title: "Voters hear about it", body: "When a status changes, Featul can email the author and everyone who voted." },
      { title: "GitHub in sync", body: "Closed issues can move roadmap items along, so the board stays true." },
      { title: "Read it from anywhere", body: "Pull your changelog into your own site or app with the public API." },
    ],
  },
  help: {
    tab: "Help center",
    title: ["Answer it", "before they ask"],
    description:
      "A help center on your own domain, built into the same workspace as your feedback and roadmap.",
    cta: "Explore the help center",
    href: "/docs/getting-started/overview",
    screenshotAlt: "A Featul help center article about setting up a custom domain",
    cards: [
      { title: "Ask AI answers", body: "Visitors ask a question and get an answer from your articles." },
      { title: "See what’s missing", body: "Search insights show what people look for and can’t find." },
      { title: "Help inside the widget", body: "Articles sit next to feedback and updates, right inside your product." },
    ],
  },
};

/** Card bullets and button labels; prices and limits come from `types/plan.ts`. */
export const landingPricing: {
  title: string;
  plans: Record<PricingPlanKey, { note: string; cta: string; bullets: string[] }>;
} = {
  title: "One flat price. No per-seat bill.",
  plans: {
    free: {
      note: "For getting started",
      cta: "Get started",
      bullets: ["3 team members", "5 boards", "25 help articles", "Roadmap, changelog and widget"],
    },
    starter: {
      note: "For early teams",
      cta: "Start 14-day trial",
      bullets: [
        "5 team members, 10 boards",
        "Custom domain and branding",
        "Slack and Discord alerts",
        "Canny, Nolt and Productboard import",
      ],
    },
    professional: {
      note: "For growing product teams",
      cta: "Start 14-day trial",
      bullets: [
        "10 team members, unlimited boards",
        "Unlimited help articles",
        "Ask AI on your help center",
        "Search insights and content gaps",
      ],
    },
  },
};

export const landingFaqTitle: [string, string] = ["Before you", "switch over"];

export const landingFaqs: FaqItem[] = [
  {
    id: "start",
    question: "How quickly can we start collecting feedback?",
    answer:
      "A workspace and public board can be live in a few minutes. Share your Featul subdomain or add the in-app widget. No code is needed to start with a link.",
  },
  {
    id: "trial",
    question: "Do paid plans include a free trial?",
    answer:
      "Yes. Starter and Professional each have a 14-day free trial. You add a card to start it, and you're only charged if you keep the plan after the trial ends. Each account can use one trial across all workspaces and both plans.",
  },
  {
    id: "import",
    question: "Can we move over from Canny or Nolt?",
    answer:
      "Yes. On paid plans you can import from Canny, Nolt or Productboard in your workspace settings, so your requests come with you.",
  },
  {
    id: "guests",
    question: "Can customers vote without an account?",
    answer:
      "Yes, if the board allows it. Guests can submit and vote without signing up, or you can require sign-in. You can also hide member names on a public board.",
  },
  {
    id: "branding",
    question: "Can we use our own domain and branding?",
    answer:
      "Yes, on Starter and Professional: a custom domain, your logo, colors and layout, and you can hide Powered by Featul. Fonts are not customizable.",
  },
  {
    id: "volume",
    question: "What if we get too much feedback?",
    answer:
      "Tag requests, filter the board and sort by votes so the loudest themes rise first. Merge duplicate posts so votes and comments roll into one thread.",
  },
  {
    id: "notify",
    question: "Will customers hear when something ships?",
    answer:
      "When a request changes status, Featul can email the author and everyone who voted. Publish a changelog entry in the same workspace so everyone else sees it too.",
  },
  {
    id: "hosting",
    question: "Where is our data hosted?",
    answer: "In the EU. Featul is also open source, so you can host it yourself.",
  },
];

export const landingClosing = {
  title: ["Get your first", "vote today"] as [string, string],
  description:
    "Put up a board, share the link and let your customers tell you what to build.",
  cta: "Create your free board",
};
