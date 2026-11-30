import {
  type JevFeature,
  type SystemOneResult,
  box,
  choice,
  noul,
  score,
} from "../src/index.js";

// Compiled only. These assertions verify the public SDK retains literal types.
export async function checkInference(feature: JevFeature): Promise<void> {
  const questions = {
    route: choice("Which topic?", { billing: null, shipping: null }),
    supported: noul("Does the evidence support the claim?"),
    quality: score("How complete?", ["missing", "partial", "complete"] as const),
    location: box("The heading"),
  };
  const result = await feature.ask({ state: "example", questions });
  const same: SystemOneResult<typeof questions> = result;
  const label: "billing" | "shipping" = same.answers.route.choice;
  const billing: number = same.answers.route.probabilities.billing;
  const probability: number = same.answers.supported.noul;
  const scoreProbability: number = same.answers.quality.probabilities["2"];
  const left: number = same.answers.location.box.left;
  const boxConfidence: number | null = same.answers.location.confidence;
  // @ts-expect-error Only the caller's choice labels are valid.
  const invalidLabel: "unrelated" = same.answers.route.choice;
  // @ts-expect-error A Noul is a probability, not a Boolean judgment.
  const booleanJudgment: boolean = same.answers.supported.noul;
  // @ts-expect-error The fixed rubric has no fourth level.
  const invalidLevel = same.answers.quality.probabilities["3"];
  void [label, billing, probability, scoreProbability, left, boxConfidence, invalidLabel, booleanJudgment, invalidLevel];
}
