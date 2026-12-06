/* Scrolling a staff page's list to a letter heading, below the phone's sticky top bar. DOM only, so it lives apart from the page. */

/** Room left above a letter heading after a jump, so it doesn't touch the top bar. */
export const JUMP_GAP_PX = 8;

/** Where the phone's sticky top bar ends on screen (0 on a wide screen, which has none). */
export function topBarBottom(): number {
  return document.querySelector<HTMLElement>(".screen-top")?.getBoundingClientRect().bottom ?? 0;
}

/** Scrolls the list so the visible heading marked `data-letter-group="<letter>"` sits just under the top bar. */
export function scrollToLetter(letter: string) {
  const heading = [...document.querySelectorAll<HTMLElement>(`[data-letter-group="${letter}"]`)].find((el) => el.offsetParent !== null);
  const scroller = heading?.closest<HTMLElement>(".shell__scroll");
  if (!heading || !scroller) return;
  const top = scroller.scrollTop + heading.getBoundingClientRect().top - Math.max(topBarBottom(), scroller.getBoundingClientRect().top) - JUMP_GAP_PX;
  scroller.scrollTo({ top, behavior: "auto" });
}
