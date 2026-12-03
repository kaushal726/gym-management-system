/* An icon for a facility the owner typed, picked by the words in it ("AC gym" gets a snowflake). Unknown words get a spark. */
import type { ReactNode } from "react";
import {
  PiBarbellBold,
  PiBicycleBold,
  PiBoxingGloveBold,
  PiBowlFoodBold,
  PiCarBold,
  PiDropBold,
  PiFirstAidKitBold,
  PiHeartbeatBold,
  PiLightningBold,
  PiLockersBold,
  PiMusicNotesBold,
  PiPersonSimpleRunBold,
  PiShowerBold,
  PiSnowflakeBold,
  PiSparkleBold,
  PiTimerBold,
  PiUserFocusBold,
  PiWifiHighBold,
  PiYinYangBold,
} from "react-icons/pi";

/** Checked in order: the first rule whose word appears in the facility wins. */
const RULES: readonly [RegExp, () => ReactNode][] = [
  [/\b(ac|air[- ]?con|cool)/i, () => <PiSnowflakeBold />],
  [/cardio|treadmill|run/i, () => <PiPersonSimpleRunBold />],
  [/cycl|spin|bike/i, () => <PiBicycleBold />],
  [/yoga|stretch|meditat/i, () => <PiYinYangBold />],
  [/zumba|dance|aerobic|music/i, () => <PiMusicNotesBold />],
  [/box|mma|kick|martial/i, () => <PiBoxingGloveBold />],
  [/trainer|coach|personal|pt\b/i, () => <PiUserFocusBold />],
  [/locker|changing/i, () => <PiLockersBold />],
  [/shower|steam|sauna|bath/i, () => <PiShowerBold />],
  [/water|drink/i, () => <PiDropBold />],
  [/park/i, () => <PiCarBold />],
  [/wi-?fi|internet/i, () => <PiWifiHighBold />],
  [/diet|nutrition|food|protein|supplement/i, () => <PiBowlFoodBold />],
  [/first aid|physio|recovery|massage/i, () => <PiFirstAidKitBold />],
  [/crossfit|functional|hiit|circuit/i, () => <PiLightningBold />],
  [/24|hour|open/i, () => <PiTimerBold />],
  [/heart|health|fit/i, () => <PiHeartbeatBold />],
  [/weight|strength|dumbbell|barbell|power|lift|machine/i, () => <PiBarbellBold />],
];

export function facilityIcon(name: string): ReactNode {
  return (RULES.find(([pattern]) => pattern.test(name))?.[1] ?? (() => <PiSparkleBold />))();
}
