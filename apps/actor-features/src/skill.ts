import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

export interface TypeSafeSkillSource {
  name: string;
  license: string;
  repository: string;
  revision: string;
  path: string;
  sha256: string;
  retrievedAt: string;
  sourceUrl: string;
}

export interface TypeSafeSkill {
  content: string;
  provenance: TypeSafeSkillSource;
}

function isSource(value: unknown): value is TypeSafeSkillSource {
  if (typeof value !== "object" || value === null) return false;
  const fields = [
    "name", "license", "repository", "revision", "path", "sha256",
    "retrievedAt", "sourceUrl",
  ] as const;
  const record = value as Record<string, unknown>;
  return fields.every((field) => {
    const item = record[field];
    return typeof item === "string" && item.length > 0;
  });
}

/** Read the bundled reference skill; never installs or downloads instructions. */
export async function getTypeSafeSkill(): Promise<TypeSafeSkill> {
  const [contentBytes, manifestText] = await Promise.all([
    readFile(new URL("../resources/typesafe-ai.md", import.meta.url)),
    readFile(new URL("../resources/skill-source.json", import.meta.url), "utf8"),
  ]);
  const provenance: unknown = JSON.parse(manifestText);
  if (!isSource(provenance) || !/^[0-9a-f]{64}$/.test(provenance.sha256)) {
    throw new Error("Invalid TypeSafe skill provenance manifest");
  }
  const digest = createHash("sha256").update(contentBytes).digest("hex");
  if (digest !== provenance.sha256) {
    throw new Error("TypeSafe skill integrity check failed");
  }
  return { content: contentBytes.toString("utf8"), provenance };
}
