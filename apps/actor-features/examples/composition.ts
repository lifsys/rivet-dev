import { setup } from "rivetkit";
import { createIntegrationAuthorActor, type IntegrationAuthor } from "./authoring-actor.js";
import {
  createCanonicalIndexActor,
  type CanonicalIndexActorOptions,
} from "./canonical-index-actor.js";

/** The host supplies credentials, model, vocabulary, questions and its code generator. */
export function createExampleRegistry(options: {
  canonicalIndex: CanonicalIndexActorOptions;
  author: IntegrationAuthor;
}) {
  return setup({
    use: {
      canonicalIndex: createCanonicalIndexActor(options.canonicalIndex),
      integrationAuthor: createIntegrationAuthorActor(options.author),
    },
  });
}
