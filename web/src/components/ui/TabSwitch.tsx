/* A row of equal tabs that looks like one switch: the open tab is a raised chip on a soft track. Each tab can carry a count.
 * Used where a page splits into a few big groups (Members: Active, Expired, Dues, Leads). */
export interface TabSwitchOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

const MAX_SHOWN_COUNT = 99;

export function TabSwitch<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly TabSwitchOption<T>[]; label: string }) {
  return (
    <div className="tab-switch" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className="tab-switch__tab" onClick={() => onChange(o.value)}>
          {o.label}
          {o.count !== undefined && <span className="tab-switch__count">{o.count > MAX_SHOWN_COUNT ? `${MAX_SHOWN_COUNT}+` : o.count}</span>}
        </button>
      ))}
    </div>
  );
}
