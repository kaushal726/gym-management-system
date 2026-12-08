/* A row of small tappable suggestions under a field. Tapping one fills the field. */
export function SuggestChips({ options, onPick, label }: { options: string[]; onPick: (value: string, index: number) => void; label: string }) {
  if (options.length === 0) return null;
  return (
    <div className="suggest" role="group" aria-label={`${label} suggestions`}>
      {options.map((option, index) => (
        <button key={option} type="button" className="suggest__chip" onClick={() => onPick(option, index)}>
          {option}
        </button>
      ))}
    </div>
  );
}
