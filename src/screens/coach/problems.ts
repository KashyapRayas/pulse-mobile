/** The codes transport.ts raises for a failed answer (see CoachProblem there). Anything else reads the default sentence. */
export const PROBLEMS = ["limit", "key", "profile", "provider", "server", "network"] as const;
export type Problem = (typeof PROBLEMS)[number];

/** The problem an error carries, or null for an error with no code of ours. */
export const problemOf = (e: Error): Problem | null => PROBLEMS.find((p) => p === e.message.trim()) ?? null;

/**
 * What the error card offers. Retry sends the same request again, so it is right for a slow provider, a limit or a lost
 * connection. It cannot succeed for a key that stopped working or a profile that is not set up: those sentences send the
 * person to another screen, so the card's button goes there.
 */
export type ProblemAction = "retry" | "settings" | "profile";
export const problemAction = (p: Problem | null): ProblemAction => (p === "key" ? "settings" : p === "profile" ? "profile" : "retry");
