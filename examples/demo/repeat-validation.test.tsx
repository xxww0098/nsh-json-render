import { expect, open, test } from "nsh/test";

type Box = { y: number };

/** The error is drawn under its input, so it sits below that row's label and above the other row when this row is first. */
function errorOnRow(app: {
  layout: (selector: string) => Box | null;
}, owner: string, other: string) {
  const row = app.layout(owner);
  const rest = app.layout(other);
  const mark = app.layout("text:Email is required");
  expect(row).not.toBeNull();
  expect(rest).not.toBeNull();
  expect(mark).not.toBeNull();
  expect(mark!.y).toBeGreaterThan(row!.y);
  if (row!.y < rest!.y) expect(mark!.y).toBeLessThan(rest!.y);
  else expect(mark!.y).toBeGreaterThan(rest!.y);
}

test("keeps validation on a keyed row after an earlier row is removed", async () => {
  const app = await open("./repeat-validation.tsx");
  const texts = () => app.texts();

  expect(texts()).toContain("row:a");
  expect(texts()).toContain("row:b");
  expect(texts()).not.toContain("Email is required");

  await app.press("Validate");
  expect(texts()).toContain("valid:false");
  expect(texts()).toContain("Email is required");
  errorOnRow(app, "text:row:a", "text:row:b");

  await app.press("Remove first");
  expect(texts()).not.toContain("row:a");
  expect(texts()).toContain("row:b");
  expect(texts()).toContain("echo:ada@example.com");

  await app.type("text:ada@example.com", "x");
  expect(texts()).toContain("echo:ada@example.comx");
  expect(texts()).not.toContain("Email is required");

  await app.press("Validate");
  expect(texts()).toContain("valid:true");
  expect(texts()).not.toContain("Email is required");
});

test("keeps a validation error with its keyed row after a reorder", async () => {
  const app = await open("./repeat-validation.tsx");
  const texts = () => app.texts();

  await app.press("Validate");
  expect(texts()).toContain("valid:false");
  errorOnRow(app, "text:row:a", "text:row:b");

  await app.press("Swap rows");
  expect(texts()).toContain("row:a");
  expect(texts()).toContain("row:b");
  expect(texts()).toContain("echo:ada@example.com");

  await app.press("Validate");
  expect(texts()).toContain("valid:false");
  expect(texts()).toContain("Email is required");
  errorOnRow(app, "text:row:a", "text:row:b");
});
