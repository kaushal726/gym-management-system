/* The push that tells the owner and managers there is calling to do: members waiting on the follow-up list and plans
 * ending within the week. One wording for the morning and the evening push. */

export interface FollowupNudge {
  title: string;
  body: string;
  /** Where the tap opens, under the gym's admin address: the follow-up list when it has rows, else the members whose plan ends soon. */
  page: "followups" | "members?filter=expiring";
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);

/** Null when there is nothing to chase, so no push goes out. */
export function followupNudge(counts: { waiting: number; expiring: number }): FollowupNudge | null {
  const { waiting, expiring } = counts;
  if (waiting <= 0 && expiring <= 0) return null;
  const sentences: string[] = [];
  if (waiting > 0) sentences.push(`${plural(waiting, "1 member is", "members are")} waiting for a call or message.`);
  if (expiring > 0) sentences.push(`${plural(expiring, "1 plan ends", "plans end")} within a week.`);
  return { title: "Follow-ups for today", body: `${sentences.join(" ")} Tap to open the list.`, page: waiting > 0 ? "followups" : "members?filter=expiring" };
}
