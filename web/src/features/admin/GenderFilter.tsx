/* A small three-way toggle (everyone, man, woman) that sits beside the search box, so it takes no row of its own.
 * The man and the woman are coloured figures with no text, so they can be told apart at a glance. */
import { IoMan, IoWoman } from "react-icons/io5";

export type GenderChoice = "ALL" | "MALE" | "FEMALE";

const OPTIONS: readonly { value: GenderChoice; label: string; icon?: React.ReactNode }[] = [
  { value: "ALL", label: "Everyone" },
  { value: "MALE", label: "Male", icon: <IoMan className="gender-filter__icon gender-filter__icon--male" aria-hidden /> },
  { value: "FEMALE", label: "Female", icon: <IoWoman className="gender-filter__icon gender-filter__icon--female" aria-hidden /> },
];

export function GenderFilter({ value, onChange }: { value: GenderChoice; onChange: (v: GenderChoice) => void }) {
  return (
    <div className="gender-filter" role="group" aria-label="Show by gender">
      {OPTIONS.map((o) => (
        <button key={o.value} type="button" className="gender-filter__btn" aria-pressed={value === o.value} aria-label={o.label} title={o.label} onClick={() => onChange(o.value)}>
          {o.icon ?? "All"}
        </button>
      ))}
    </div>
  );
}
