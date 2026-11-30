import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { getTypeSafeSkill } from "../dist/skill.js";

test("loads the pinned skill and verifies its exact bytes", async () => {
  const result = await getTypeSafeSkill();
  assert.equal(result.provenance.name, "typesafe-ai");
  assert.equal(result.provenance.license, "MIT");
  const content = await readFile(new URL("../resources/typesafe-ai.md", import.meta.url));
  assert.equal(createHash("sha256").update(content).digest("hex"), result.provenance.sha256);
  assert.equal(content.toString("utf8"), result.content);
  assert.match(result.content, /Jev/);
});

test("fails visibly when the bundled skill bytes are altered", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "actor-features-skill-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await cp(new URL("../dist", import.meta.url), join(directory, "dist"), { recursive: true });
  await cp(new URL("../resources", import.meta.url), join(directory, "resources"), { recursive: true });
  await writeFile(join(directory, "package.json"), '{"type":"module"}');
  await writeFile(join(directory, "resources/typesafe-ai.md"), "altered reference skill");
  const { getTypeSafeSkill: altered } = await import(pathToFileURL(join(directory, "dist/skill.js")).href);
  await assert.rejects(altered(), /integrity check failed/);
});
