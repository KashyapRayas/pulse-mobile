/**
 * Saves the coach's "About you" notes when asked, and only when they changed. The field saves on blur and again when the
 * screen leaves: on Android, Back hides the keyboard without blurring a TextInput and unmounting fires no onBlur, so
 * text typed and then left with Back would otherwise be lost without a word. Asking twice for the same text (blur, then
 * leave) writes once; a write that fails is forgotten, so the next ask tries again.
 */
export function noteSaver(saved: string | null, write: (text: string) => Promise<unknown>, onFail: () => void) {
  let written = saved ?? "";
  return (text: string) => {
    const next = text.trim();
    if (next === written) return;
    const before = written;
    written = next;
    void write(text).catch(() => {
      written = before;
      onFail();
    });
  };
}
