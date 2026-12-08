/* Example wording shown faded inside the empty fields of the "Send a notice" form, so the admin sees what fits. Nothing is filled in for them. */
import type { AnnouncementDesign, AnnouncementTemplate } from "../../../../shared/announcements.ts";

export interface TemplateExamples {
  title: string;
  top: string;
  highlight: string;
  bottom: string;
  sticker: string;
  message: string;
  strip: string[];
  steps: string[];
}

export const EXAMPLES: Record<AnnouncementTemplate, TemplateExamples> = {
  FEATURE: {
    title: "",
    top: "New",
    highlight: "bill photos",
    bottom: "are here",
    sticker: "only 20 KB",
    message: "Payment lete waqt bill ki photo bhi save karo.",
    strip: ["Snap the bill", "Save it", "Find it later"],
    steps: ["Payment lo ya renew karo", "Bill ki photo lo", "Receipt me bill dikhega"],
  },
  REMINDER: {
    title: "",
    top: "Your plan",
    highlight: "ends soon",
    bottom: "in 7 days",
    sticker: "7 days left",
    message: "Aapka GymDesk plan jaldi khatam ho raha hai. Renew kar lo.",
    strip: [],
    steps: [],
  },
  NOTE: {
    title: "Update",
    top: "",
    highlight: "",
    bottom: "",
    sticker: "",
    message: "Kal raat 11 se 11:30 tak app band rahega.",
    strip: [],
    steps: [],
  },
};

/** The title that goes on the push for a poster: its headline read as one line. */
export function titleFromHeadline({ top, highlight, bottom }: AnnouncementDesign["headline"]): string {
  return [top, highlight, bottom].filter((part) => part.trim() !== "").join(" ");
}
