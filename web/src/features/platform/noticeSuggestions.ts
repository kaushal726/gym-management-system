/* Ready-made wording for the "Send a notice" form, so the admin taps instead of typing. Short on purpose: each one has to fit a poster.
 * The first entry of every list is what a template starts with, so a notice can be sent right after picking the template. */
import { emptyDesign, type AnnouncementDesign, type AnnouncementTemplate } from "../../../../shared/announcements.ts";

export interface TemplateSuggestions {
  top: string[];
  highlight: string[];
  bottom: string[];
  sticker: string[];
  message: string[];
  /** Whole sets, each filling all three banner words at once. */
  strips: string[][];
  /** Whole sets, each filling all three steps at once. */
  steps: string[][];
  /** Plain message only: the heading. */
  title: string[];
}

export const SUGGESTIONS: Record<AnnouncementTemplate, TemplateSuggestions> = {
  FEATURE: {
    top: ["New", "Now live", "Ab"],
    highlight: ["bill photos", "reports", "QR join"],
    bottom: ["are here", "is live", "aa gaya"],
    sticker: ["only 20 KB", "free", "new"],
    message: ["Payment lete waqt bill ki photo bhi save karo. Receipt kholo, bill wahi mil jayega.", "Naya feature aaya hai. Ek baar try karke dekho.", "Ab ye kaam sirf ek tap me hoga."],
    strips: [["Snap the bill", "Save it", "Find it later"], ["Easy", "Fast", "Free"]],
    steps: [["Payment lo ya renew karo", "Bill ki photo lo", "Receipt me bill dikhega"], ["Open karo", "Try karo", "Feedback do"]],
    title: [],
  },
  REMINDER: {
    top: ["Your plan", "Renew", "GymDesk"],
    highlight: ["ends soon", "due soon", "ends today"],
    bottom: ["in 7 days", "in 1 day", "renew now"],
    sticker: ["7 days left", "1 day left", "due today"],
    message: ["Aapka GymDesk plan jaldi khatam ho raha hai. Renew karke service chalu rakho.", "Plan khatam hone me kuch din bache hain. Time pe renew kar lo.", "Aaj plan ka last din hai. Renew nahi kiya to gym pause ho sakta hai."],
    strips: [],
    steps: [],
    title: [],
  },
  NOTE: {
    top: [],
    highlight: [],
    bottom: [],
    sticker: [],
    message: ["Naya update aaya hai. App refresh karke dekho.", "Kal raat 11 se 11:30 tak app band rahega.", "GymDesk use karne ke liye shukriya."],
    strips: [],
    steps: [],
    title: ["Update", "Maintenance", "Thank you"],
  },
};

export interface NoticeSample {
  title: string;
  body: string;
  design: AnnouncementDesign;
}

/** A complete notice for a template, made of the first suggestion for every field. */
export function sampleFor(template: AnnouncementTemplate): NoticeSample {
  const s = SUGGESTIONS[template];
  const base = emptyDesign(template);
  const design: AnnouncementDesign = {
    ...base,
    headline: { top: s.top[0] ?? "", highlight: s.highlight[0] ?? "", bottom: s.bottom[0] ?? "" },
    sticker: s.sticker[0] ?? "",
    strip: s.strips[0] ?? [],
    steps: s.steps[0] ?? [],
  };
  return { title: s.title[0] ?? "", body: s.message[0] ?? "", design };
}

/** The title that goes on the push for a poster: its headline read as one line. */
export function titleFromHeadline({ top, highlight, bottom }: AnnouncementDesign["headline"]): string {
  return [top, highlight, bottom].filter((part) => part.trim() !== "").join(" ");
}
