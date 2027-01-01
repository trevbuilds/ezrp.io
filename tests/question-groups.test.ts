import { expect, test } from "bun:test";
import { byCategory, questionCategory } from "../src/lib/import/question-groups";

test("a question goes under what it asks about", () => {
  expect(questionCategory("Who approves a purchase over $500,000?")).toBe("Approvals and limits");
  expect(questionCategory("What happens when a docket is lost?")).toBe("Exceptions and fixes");
  expect(questionCategory("Where are the forms kept?")).toBe("Systems and records");
  expect(questionCategory("How many deliveries come in a week?")).toBe("Volumes and timing");
  expect(questionCategory("Who receipts when the supervisor is away?")).toBe(
    "People and handovers",
  );
});

test("every question lands in exactly one group, in a fixed order", () => {
  const asks = ["Who does the split?", "Who approves it?", "Is it paid twice?"];
  const groups = byCategory(asks, (q) => q);
  expect(groups.map((g) => g.category)).toEqual([
    "Approvals and limits",
    "People and handovers",
    "How the work runs",
  ]);
  expect(groups.flatMap((g) => g.items)).toHaveLength(asks.length);
});
