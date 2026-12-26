import { Redirect } from "expo-router";
import { CheckInPage } from "@/screens/journal/CheckInPage";
import { useJournalOn } from "@/state/app";

// The check-in sheet, opened from the Journal (the round button over every screen is the coach now, src/ui/shells/CoachAction.tsx): the Journal's
// full-screen check-in. Registered in app/_layout.tsx, which sets its presentation. With the journal switched off
// (Settings › App › Journal) a link here lands on Home.
export default function CheckIn() {
  return useJournalOn() ? <CheckInPage /> : <Redirect href="/" />;
}
