/* Common reasons the desk can tap instead of typing. Every reason field is optional; these only save typing. */
export const REASON_SUGGESTIONS = {
  discount: ["Student offer", "Festival discount", "Referral", "Regular member", "Longer plan", "Friend or family"],
  backdate: ["Joined earlier", "Entering from the register", "Paid earlier"],
  planEdit: ["Wrong plan picked", "Price agreed at the desk", "Wrong start date", "Typing mistake"],
  freeze: ["Injury", "Illness", "Travel", "Exams", "Family function", "Work trip"],
  cancel: ["Moving city", "Upgrading to a longer plan", "Not interested", "Health reasons", "Wrong plan picked"],
  voidPayment: ["Wrong amount", "Wrong member", "Wrong payment mode", "Entered twice", "Payment failed"],
  reject: ["Not a real sign-up", "Duplicate request", "Did not come to the desk", "Wrong details"],
  archive: ["Left the gym", "Moved away", "Stopped coming", "Duplicate record", "Did not renew"],
  unlink: ["Changed Google account", "Wrong account linked", "Member asked", "Lost access"],
  anonymise: ["Member asked to delete", "Privacy request", "Wrong data entered"],
  gymPause: ["Payment pending", "Owner asked", "Misuse"],
  gymArchive: ["Gym closed", "Owner asked", "Duplicate gym"],
  gymRestore: ["Payment received", "Owner asked", "Archived by mistake"],
  ownerChange: ["Owner changed Gmail", "Gym sold", "Wrong email entered"],
} as const;
export type ReasonKind = keyof typeof REASON_SUGGESTIONS;
