// Agent runs made with scripts/run-key-agent.mjs (3 Dec 2026), committed so the
// app can read them without an upload step. The app keeps them hidden until
// all six joint lists are locked.
import opus from "../../research/keys/runs/opus.json";
import sol from "../../research/keys/runs/sol.json";
import fable from "../../research/keys/runs/fable.json";
import astra from "../../research/keys/runs/astra.json";

export const fileRuns: unknown[] = [opus, sol, fable, astra];

// Joint lists accepted by Ben on 3 Dec 2026 (Nathan delegated). They load as locked references.
import references from "../../research/keys/references.json";
export const fileReferences: Record<string, unknown> = references.lists;
