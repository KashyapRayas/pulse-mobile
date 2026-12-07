// The coach's stored state on the phone (the web's src/server/coach/store.ts): consent, provider and model, the person's
// own notes (AsyncStorage); the API key (expo-secure-store, Android Keystore-backed: never logged, never shown back,
// only its last four characters are kept beside the setup); and the chats, in the app's Store (halo keeps a separate
// coach.db). Every change notifies `subscribe`rs so open screens refresh. Ported from halo src/coach/storage.ts.
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { UIMessage } from "ai";
import * as SecureStore from "expo-secure-store";
import type { Store } from "@/data/store";
import { appStore } from "@/state/app";
import { CHAT_PAGE, titleOf, type ChatCursor, type ChatRow } from "./chats";
import type { CoachActivity } from "./activity";

/** What the screens may know about the setup: never the key itself. */
export type CoachSetup = {
  provider: string | null;
  model: string | null;
  last4: string | null;
  consent: boolean;
  instructions: string | null;
  autoAnalysis: boolean;
  /** The person's own server (provider "custom"): its OpenAI-compatible URL. */
  baseUrl: string | null;
};

const SETUP_KEY = "pulse.coach.setup";
const API_KEY = "pulse.coach.apiKey";
const EMPTY: CoachSetup = { provider: null, model: null, last4: null, consent: false, instructions: null, autoAnalysis: true, baseUrl: null };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
/** Called after any setup or chat change; returns the unsubscribe. */
export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

const now = () => Math.floor(Date.now() / 1000);

// ── Setup and key ────────────────────────────────────────────────────────────

export async function coachSetup(): Promise<CoachSetup> {
  const raw = await AsyncStorage.getItem(SETUP_KEY).catch(() => null);
  if (!raw) return EMPTY;
  try {
    return { ...EMPTY, ...(JSON.parse(raw) as Partial<CoachSetup>) };
  } catch {
    return EMPTY;
  }
}

async function patchSetup(p: Partial<CoachSetup>): Promise<void> {
  const next = { ...(await coachSetup()), ...p };
  await AsyncStorage.setItem(SETUP_KEY, JSON.stringify(next));
  emit();
}

export const setConsent = (on: boolean) => patchSetup({ consent: on });

/** The person's notes for the coach (null clears them). */
export const setInstructions = (notes: string | null) => patchSetup({ instructions: notes?.trim() || null });

export const setAutoAnalysis = (on: boolean) => patchSetup({ autoAnalysis: on });

/**
 * Stores the provider, model and server URL, and the key in secure storage (call only after the test request worked).
 * The person's own server may take no key; then none is kept.
 */
export async function saveProvider(c: { provider: string; model: string; apiKey: string | null; baseUrl: string | null }): Promise<void> {
  if (c.apiKey) await SecureStore.setItemAsync(API_KEY, c.apiKey, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  else await SecureStore.deleteItemAsync(API_KEY).catch(() => {});
  await patchSetup({ provider: c.provider, model: c.model, last4: c.apiKey ? c.apiKey.slice(-4) : null, baseUrl: c.baseUrl });
}

export async function removeProvider(): Promise<void> {
  await SecureStore.deleteItemAsync(API_KEY).catch(() => {});
  await patchSetup({ provider: null, model: null, last4: null, baseUrl: null });
}

/** The saved key, or null (none saved, or the keystore can no longer read it: the person adds it again). */
export async function apiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(API_KEY).catch(() => null);
}

// ── Chats ────────────────────────────────────────────────────────────────────
// In the app's one Store (src/data, table coach_chats), where halo keeps its own coach.db.

/** One page of chats, newest first, after `before` when given; `next` is the cursor for the page after, if any. */
export async function listChats(before?: ChatCursor): Promise<{ chats: ChatRow[]; next: ChatCursor | null }> {
  const rows = await appStore().coachChats(CHAT_PAGE + 1, before);
  const chats = rows.slice(0, CHAT_PAGE);
  const last = chats.at(-1);
  return { chats, next: rows.length > CHAT_PAGE && last ? { updatedAt: last.updatedAt, id: last.id } : null };
}

export const chatCount = (): Promise<number> => appStore().coachChatCount();

export async function loadChat(id: string): Promise<UIMessage[] | null> {
  return (await appStore().coachChatMessages(id)) as UIMessage[] | null;
}

/** Saves the whole chat; the title follows the first question, so editing it renames the chat. */
export async function saveChat(id: string, messages: UIMessage[]): Promise<void> {
  await appStore().putCoachChat(id, titleOf(messages), messages, now());
  emit();
}

export async function deleteChat(id: string): Promise<void> {
  await appStore().deleteCoachChats(id);
  await dropNoteChats(new Set([id]));
  emit();
}

export async function deleteAllChats(): Promise<void> {
  await appStore().deleteCoachChats();
  await AsyncStorage.removeItem(NOTES_KEY).catch(() => {});
  emit();
}

/**
 * Everything the coach keeps on the phone, for "Delete everything": the key, then the setup (consent, provider, the
 * person's notes) and every chat. `store` is null before boot opened it, when there are no chats to delete.
 */
export async function eraseCoach(store: Pick<Store, "deleteCoachChats"> | null): Promise<void> {
  await SecureStore.deleteItemAsync(API_KEY);
  await AsyncStorage.removeItem(SETUP_KEY);
  await AsyncStorage.removeItem(NOTES_KEY);
  if (store) await store.deleteCoachChats();
  emit();
}

// ── The activity bar's note ──────────────────────────────────────────────────
// What the bar at the foot of a workout, night or nap says, kept per activity: the summary once one is made, and the
// chat it became. Reopening an activity shows the same words and never asks the provider again; a tap reopens that chat
// rather than starting another.

const NOTES_KEY = "pulse.coach.activityNotes";

export type ActivityNote = { text?: string; chatId?: string };

const noteKey = (a: CoachActivity) => `${a.kind}:${a.id}`;

async function readNotes(): Promise<Record<string, ActivityNote>> {
  const raw = await AsyncStorage.getItem(NOTES_KEY).catch(() => null);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, ActivityNote>) : {};
  } catch {
    return {};
  }
}

export async function activityNote(a: CoachActivity): Promise<ActivityNote | null> {
  return (await readNotes())[noteKey(a)] ?? null;
}

/** Merges `patch` into the activity's note (its text, the chat it became, or both). */
export async function saveActivityNote(a: CoachActivity, patch: ActivityNote): Promise<void> {
  const notes = await readNotes();
  const key = noteKey(a);
  notes[key] = { ...notes[key], ...patch };
  await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  emit();
}

/** Drops the link to chats that no longer exist (their notes keep their text). */
async function dropNoteChats(gone: Set<string>): Promise<void> {
  const notes = await readNotes();
  let changed = false;
  for (const note of Object.values(notes)) {
    if (note.chatId && gone.has(note.chatId)) {
      delete note.chatId;
      changed = true;
    }
  }
  if (changed) await AsyncStorage.setItem(NOTES_KEY, JSON.stringify(notes)).catch(() => {});
}
