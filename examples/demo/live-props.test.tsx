import { expect, open, test } from "nsh/test";
import { nshActionDefinitions } from "nsh-json-render/catalog";

function gap(app: {
  layout: (selector: string) => { y: number; height: number } | null;
}) {
  const above = app.layout("text:Above");
  const inside = app.layout("text:Inside");
  expect(above).not.toBeNull();
  expect(inside).not.toBeNull();
  return inside!.y - (above!.y + above!.height);
}

test("updates container padding when its state changes", async () => {
  const app = await open("./live-props.tsx");
  const before = gap(app);
  await app.press("Grow");
  expect(gap(app)).toBeGreaterThan(before + 30);
});

test("updates heading color when its state changes", async () => {
  const app = await open("./live-props.tsx");
  const before = app.spanStyle("text:Title").color;
  await app.press("Recolor");
  expect(app.spanStyle("text:Title").color).not.toBe(before);
  expect(app.spanStyle("text:Title").color.toLowerCase()).toContain("cf222e");
});

test("follows a dialog open path when that path changes", async () => {
  const app = await open("./live-props.tsx");
  expect(app.texts()).not.toContain("Hello");
  await app.press("Retarget");
  expect(app.texts()).toContain("Hello");
  expect(app.texts()).toContain("Dialog body");
});

test("runs the action named by a showAlert button", async () => {
  const app = await open("./live-props.tsx");
  app.onDialog(() => "Yes");
  await app.press("Ask");
  expect(app.texts()).toContain("answer:yes");
});
test("showAlert schema keeps the buttons a spec declares", () => {
  const parsed = nshActionDefinitions.showAlert.params.parse({
    title: "Delete",
    message: "Sure?",
    buttons: [
      { text: "Delete", style: "destructive", action: "confirmDelete" },
    ],
  }) as {
    buttons?: Array<{ text?: string; action?: string | null }>;
  };
  expect(parsed.buttons?.[0]?.text).toBe("Delete");
  expect(parsed.buttons?.[0]?.action).toBe("confirmDelete");
});
