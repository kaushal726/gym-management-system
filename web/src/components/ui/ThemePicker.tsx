/* Light, dark or follow the phone. Sits in the account sheet. */
import { PiCircleHalfBold, PiMoonBold, PiSunBold } from "react-icons/pi";
import { IconButton } from "./Button.tsx";
import { Segmented } from "./Field.tsx";
import { useThemePref, type ThemePref } from "../../lib/theme.ts";

const OPTIONS: readonly { value: ThemePref; label: string }[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ThemePicker() {
  const [pref, setPref] = useThemePref();
  return <Segmented label="Appearance" value={pref} onChange={setPref} options={OPTIONS} />;
}

const NEXT: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<ThemePref, string> = { system: "Appearance: auto", light: "Appearance: light", dark: "Appearance: dark" };

/** One small button for the desktop sidebar: each tap goes auto, light, dark. */
export function ThemeCycleButton() {
  const [pref, setPref] = useThemePref();
  const icon = pref === "light" ? <PiSunBold /> : pref === "dark" ? <PiMoonBold /> : <PiCircleHalfBold />;
  return <IconButton label={LABEL[pref]} icon={icon} onClick={() => setPref(NEXT[pref])} />;
}
