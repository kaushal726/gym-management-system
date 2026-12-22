/* The maker line at the foot of every page: the Axiom Labs mark, who made the app, and their Instagram. The company name lives here, so it is changed in one place. */
import { PiInstagramLogoBold } from "react-icons/pi";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "../../lib/publicLinks.ts";
import { AxiomMark } from "./AxiomMark.tsx";

const MAKER = "Axiom";

interface MadeByProps {
  /** An optional line of link text under the maker line, e.g. to the plans page. */
  link?: { href: string; label: string };
}

export function MadeBy({ link }: MadeByProps) {
  return (
    <p className="made-by">
      <AxiomMark className="made-by__mark" />
      <span className="made-by__text">
        Crafted with care by <strong>{MAKER}</strong>
      </span>
      {link && (
        <a className="made-by__link" href={link.href}>
          {link.label}
        </a>
      )}
      <a className="made-by__social" href={INSTAGRAM_URL} target="_blank" rel="noopener" aria-label={`Instagram ${INSTAGRAM_HANDLE}`}>
        <PiInstagramLogoBold aria-hidden />
        {INSTAGRAM_HANDLE}
      </a>
    </p>
  );
}
