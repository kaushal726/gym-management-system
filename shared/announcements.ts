/* Notices the platform admin sends to a group of people. Each group has its own notices, so a notice for owners
 * is never shown to the CTO and the other way round. */
export const ANNOUNCEMENT_AUDIENCES = ["OWNERS", "CTO"] as const;
export type AnnouncementAudience = (typeof ANNOUNCEMENT_AUDIENCES)[number];

export const AUDIENCE_LABEL: Record<AnnouncementAudience, string> = { OWNERS: "Gym owners", CTO: "CTO" };

export const ANNOUNCEMENT_LIMITS = {
  title: 60,
  body: 300,
  /** Each of the three headline parts (top, highlighted word, bottom). */
  headlinePart: 14,
  sticker: 20,
  stripItems: 3,
  stripItem: 18,
  steps: 3,
  step: 30,
  /** The push that can go with a notice shows only this much of the message. */
  pushBody: 160,
  /** A notice nobody opened the app to see for this long is no longer shown. */
  freshDays: 30,
} as const;

/** The kinds of notice. A designed one is a poster-style sheet; NOTE is just a title and a message. */
export const ANNOUNCEMENT_TEMPLATES = ["FEATURE", "REMINDER", "NOTE"] as const;
export type AnnouncementTemplate = (typeof ANNOUNCEMENT_TEMPLATES)[number];

export const TEMPLATE_LABEL: Record<AnnouncementTemplate, string> = { FEATURE: "New feature", REMINDER: "Payment reminder", NOTE: "Simple message" };

export const ANNOUNCEMENT_ARTS = ["BILL", "SPARK", "CHART", "BELL", "CALENDAR"] as const;
export type AnnouncementArt = (typeof ANNOUNCEMENT_ARTS)[number];

export const ART_LABEL: Record<AnnouncementArt, string> = { BILL: "Bill", SPARK: "Sparkle", CHART: "Chart", BELL: "Bell", CALENDAR: "Calendar" };

/** Which parts of the poster each template has. The console form and the server both read this, so they never disagree. */
export interface TemplateFields {
  designed: boolean;
  sticker: boolean;
  strip: boolean;
  steps: boolean;
  defaultArt: AnnouncementArt;
}

export const TEMPLATE_FIELDS: Record<AnnouncementTemplate, TemplateFields> = {
  FEATURE: { designed: true, sticker: true, strip: true, steps: true, defaultArt: "SPARK" },
  REMINDER: { designed: true, sticker: true, strip: false, steps: false, defaultArt: "BELL" },
  NOTE: { designed: false, sticker: false, strip: false, steps: false, defaultArt: "SPARK" },
};

/** The poster parts of a designed notice. Empty strings and lists mean the part is left out. */
export interface AnnouncementDesign {
  headline: { top: string; highlight: string; bottom: string };
  sticker: string;
  art: AnnouncementArt;
  strip: string[];
  steps: string[];
}

export function emptyDesign(template: AnnouncementTemplate): AnnouncementDesign {
  return { headline: { top: "", highlight: "", bottom: "" }, sticker: "", art: TEMPLATE_FIELDS[template].defaultArt, strip: [], steps: [] };
}

/** What the person sees in the sheet. */
export interface Announcement {
  id: string;
  title: string;
  body: string;
  template: AnnouncementTemplate;
  /** Null for a simple message. */
  design: AnnouncementDesign | null;
}

/** POST /platform/announcements: the admin's request. Without `send` it only counts who would get it. */
export interface AnnouncementInput {
  audience: AnnouncementAudience;
  template: AnnouncementTemplate;
  title: string;
  body: string;
  /** Required for a designed template, ignored for a simple message. */
  design?: AnnouncementDesign;
  /** Also send a push to the devices that have notifications on. */
  push: boolean;
  send: boolean;
}

export interface AnnouncementReach {
  /** Everyone in the group; each sees the sheet the next time they open the app. */
  people: number;
  /** How many of them have notifications on. */
  withDevices: number;
  /** Set once sent: how many pushes were accepted. */
  reached?: number;
  sent: boolean;
}
