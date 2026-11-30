import { actor, setup } from "rivetkit";
import { db } from "rivetkit/db";

// One assistant per isolation key. The key is a string array, for example
// ["tenant", "user"]. Callers pass that array to getOrCreate. Do not join
// user data into one string with a delimiter.
export const assistant = actor({
  db: db({
    onMigrate: async (database) => {
      await database.execute(
        "CREATE TABLE IF NOT EXISTS messages (role TEXT NOT NULL, content TEXT NOT NULL)",
      );
    },
  }),
  actions: {
    sendMessage: async (c, content: string): Promise<number> => {
      if (c.key.length === 0) {
        throw new Error("assistant requires a string-array key");
      }

      await c.db.execute(
        "INSERT INTO messages (role, content) VALUES (?, ?)",
        "user",
        content,
      );

      // A tool would call evaluate from "secure-exec" here, or an agentOS
      // host function registered with AgentOs.create. Do not import those
      // packages in this sketch. They are not installed. Keep credentials
      // inside the host function, never in this file.
      const rows = (await c.db.execute(
        "SELECT COUNT(*) AS count FROM messages",
      )) as { count: number }[];
      return Number(rows[0]?.count ?? 0);
    },
  },
});

export const registry = setup({ use: { assistant } });

// A workflow from @rivet-dev/workflows shares this registry. It is not a
// second runtime. In the application that owns startup, import setup and
// workflow from "@rivet-dev/workflows" (that package re-exports RivetKit),
// define the workflow beside this actor, and pass both in one call such as
// setup({ use: { assistant, report } }). Call start once on that registry.
