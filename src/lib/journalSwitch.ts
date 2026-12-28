// The journal switch (Settings › App › Journal): a device preference, kept in AsyncStorage like the theme and the
// notification settings, so the background runtime can read it without opening the database. Off hides the journal's
// workflow (the tab, Home's card, the + menu row, the reminder, Search's page and action, the check-in buttons) and
// nothing else: entries and behaviours stay where they are. docs/features/journal-switch.md.
import AsyncStorage from "@react-native-async-storage/async-storage";

/** "1" when the person hid the journal. No value means shown, so a fresh install and a reset both read "shown". */
export const JOURNAL_HIDDEN_KEY = "pulse.journal.hidden";

/** The ids the switch hides: the Journal tab and Home's card ("journal"), Search's Journal page ("journal") and its Check in action. */
const JOURNAL_IDS: ReadonlySet<string> = new Set(["journal", "checkIn"]);

/** `items` without the journal's, when the switch is off. */
export function hideJournal<T>(items: readonly T[], idOf: (item: T) => string, journal: boolean): T[] {
  return journal ? [...items] : items.filter((item) => !JOURNAL_IDS.has(idOf(item)));
}

/** Whether the journal is shown, from the stored value: anything but "1" is shown. */
export const journalFrom = (stored: string | null): boolean => stored !== "1";

/** Whether the journal is shown. A failed read shows it: the default is the app as it always was. */
export async function readJournal(): Promise<boolean> {
  try {
    return journalFrom(await AsyncStorage.getItem(JOURNAL_HIDDEN_KEY));
  } catch {
    return true;
  }
}

/** Keeps the person's choice. Shown clears the key, so the stored state is the default's. */
export async function writeJournal(shown: boolean): Promise<void> {
  if (shown) await AsyncStorage.removeItem(JOURNAL_HIDDEN_KEY);
  else await AsyncStorage.setItem(JOURNAL_HIDDEN_KEY, "1");
}
