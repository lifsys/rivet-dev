import { actor } from "rivetkit";
import { getTypeSafeSkill, type TypeSafeSkillSource } from "../src/index.js";

export interface IntegrationAuthor {
  /** The host supplies its real code-generating agent/model integration. */
  generate(input: {
    task: string;
    instructions: string;
    signal: AbortSignal;
  }): Promise<string>;
}

/** Give the authoring model the skill; Jev receives only the later runtime state/questions. */
export function createIntegrationAuthorActor(author: IntegrationAuthor) {
  return actor({
    createVars: () => ({ author }),
    actions: {
      draftIntegration: async (c, task: string): Promise<{
        source: string;
        skill: TypeSafeSkillSource;
      }> => {
        if (typeof task !== "string" || task.trim().length === 0) {
          throw new TypeError("An integration task is required");
        }
        const skill = await getTypeSafeSkill();
        const source = await c.vars.author.generate({
          task,
          instructions: skill.content,
          signal: c.abortSignal,
        });
        return { source, skill: skill.provenance };
      },
    },
  });
}
