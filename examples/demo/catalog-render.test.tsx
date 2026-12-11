import { expect, open, test } from "nsh/test";

type Node = {
  role?: string;
  label?: string;
  name?: string;
  disabled?: boolean;
  selected?: boolean;
  checked?: string;
  expanded?: boolean;
  busy?: boolean;
  value?: string;
  children?: Node[];
};

function findNode(
  node: Node | null,
  match: (item: Node) => boolean,
): Node | null {
  if (!node) return null;
  if (match(node)) return node;
  for (const child of node.children ?? []) {
    const found = findNode(child, match);
    if (found) return found;
  }
  return null;
}

test("renders every catalog component", async () => {
  const app = await open("./catalog-render.tsx", {
    height: 6400,
    safeArea: { top: 28 },
  });
  const texts = () => app.texts();
  const tree = () => app.accessibility() as Node;
  const placed = (selector: string) => {
    const layout = app.layout(selector);
    expect(layout).not.toBeNull();
    return layout!;
  };
  const below = (upper: string, lower: string) =>
    placed(lower).y - (placed(upper).y + placed(upper).height);

  expect(placed("text:Safe mark").y).toBeGreaterThanOrEqual(28);
  expect(texts()).toContain("Contained");
  expect(placed("text:row-right").x).toBeGreaterThan(placed("text:row-left").x);
  expect(placed("text:h-b").x).toBeGreaterThan(placed("text:h-a").x);
  expect(placed("text:v-b").y).toBeGreaterThan(placed("text:v-a").y);
  expect(below("text:space-a", "text:space-b")).toBeGreaterThanOrEqual(40);
  expect(below("text:div-a", "text:div-b")).toBeGreaterThanOrEqual(32);
  expect(below("text:sep-a", "text:sep-b")).toBeGreaterThan(
    below("text:sep-b", "text:sep-c"),
  );
  expect(texts()).toContain("Scrolled tail");

  expect(app.spanStyle("text:Heading one").fontSize).toBe(28);
  expect(app.spanStyle("text:Heading four").fontSize).toBe(16);
  expect(app.spanStyle("text:Paragraph body").fontSize).toBe(16);
  expect(app.spanStyle("text:Label bold").fontWeight).toBe(700);
  expect(app.spanStyle("text:Label plain")).toMatchObject({
    fontSize: 11,
    fontWeight: 400,
  });
  expect(app.spanStyle("text:Lead line").fontSize).toBe(18);
  expect(app.spanStyle("text:Caption line")).toMatchObject({
    fontSize: 12,
    color: "#57606aff",
  });
  expect(app.spanStyle("text:Muted line").color).toBe("#57606aff");
  expect(app.spanStyle("text:Code line").fontFamily).toBe("monospace");

  expect(placed("label:Hero photo")).toMatchObject({ width: 80, height: 40 });
  expect(texts()).toContain("GH");
  expect(texts()).toContain("AL");
  expect(findNode(tree(), (node) => node.label === "Grace Hopper")?.role).toBe(
    "image",
  );

  expect(
    findNode(tree(), (node) => node.name === "Picked chip")?.selected,
  ).toBe(true);
  expect(
    findNode(tree(), (node) => node.name === "Plain chip")?.selected,
  ).toBe(false);

  expect(app.enabled("text:Dead button")).toBe(false);
  expect(texts()).toContain("Loading");
  expect(findNode(tree(), (node) => node.name === "Loading")).toMatchObject({
    disabled: true,
    busy: true,
  });
  expect(findNode(tree(), (node) => node.name === "Docs link")?.role).toBe(
    "link",
  );

  expect(app.value("text:Ada")).toBe("Ada");
  expect(texts()).toContain("name:Ada");
  expect(app.value("text:A note")).toBe("A note");
  expect(placed("text:A note").height).toBeGreaterThanOrEqual(66);
  expect(app.value("text:Search docs")).toBe("");
  expect(texts()).toContain("Cobalt");
  expect(texts()).toContain("choice:Cobalt");
  expect(texts()).not.toContain("Email is required");

  const radio = (name: string) =>
    findNode(
      tree(),
      (node) => node.role === "radio" && node.name === name,
    );
  expect(radio("Shade red")).toMatchObject({ checked: "true", selected: true });
  expect(radio("Shade blue")?.checked).toBe("false");

  const box = (name: string) =>
    findNode(
      tree(),
      (node) => node.role === "checkbox" && (node.name ?? "").includes(name),
    );
  expect(box("Checked box")).toMatchObject({ checked: "true", disabled: false });
  expect(box("Open box")?.checked).toBe("false");
  expect(box("Locked box")).toMatchObject({ checked: "true", disabled: true });
  expect(texts()).toContain("agreed:true");

  const toggle = (name: string) =>
    findNode(tree(), (node) => node.role === "switch" && node.name === name);
  expect(toggle("On switch")?.checked).toBe("true");
  expect(toggle("Off switch")?.checked).toBe("false");
  expect(toggle("Locked switch")).toMatchObject({
    checked: "false",
    disabled: true,
  });

  expect(
    findNode(tree(), (node) => node.role === "adjustable" && node.value === "40"),
  ).not.toBeNull();
  expect(texts()).toContain("Meter");
  expect(placed("role:progressbar[Meter]").height).toBeGreaterThan(0);
  expect(placed("role:progressbar[25%]").height).toBe(10);

  expect(texts()).toContain("Row title");
  expect(texts()).toContain("Row sub");
  expect(texts()).toContain("Lead");
  expect(texts()).toContain("Trail");
  expect(texts()).toContain(">");
  expect(
    findNode(tree(), (node) => node.role === "tab" && node.name === "Tab one"),
  ).toMatchObject({ selected: true });
  expect(
    findNode(tree(), (node) => node.role === "tab" && node.name === "Tab two")
      ?.selected,
  ).toBe(false);
  expect(texts()).not.toContain("Fold body");
  expect(texts()).not.toContain("Shut body");
  expect(texts()).toContain("Open body");
  expect(texts()).not.toContain("Dialog title");
  expect(texts()).not.toContain("Modal title");
  expect(texts()).not.toContain("Hint content");
  expect(texts()).not.toContain("Pop content");
  expect(placed("label:Loading")).toMatchObject({ width: 180, height: 24 });
  expect(texts()).toContain("Slot card");
  expect(texts()).toContain("Inside card");
  expect(texts()).not.toContain("Menu rename");
  expect(
    findNode(tree(), (node) => node.role === "button" && node.name === "2"),
  ).toMatchObject({ selected: true });
  expect(texts()).toContain("page:2");

  await app.press("Tap target");
  expect(texts()).toContain("tapped:yes");
  await app.longPress("Hold target");
  expect(texts()).toContain("held:yes");

  await app.press("Go button");
  expect(texts()).toContain("went:yes");
  await expect(app.press("Dead button")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });
  await app.press("Docs link");
  expect(texts()).toContain("linked:yes");
  expect(app.openedUrls()).toContain("https://example.test/docs");

  await app.type("text:Ada", " Lovelace");
  expect(texts()).toContain("name:Ada Lovelace");
  expect(texts()).not.toContain("Email is required");
  await app.submit("text:Email required");
  expect(texts()).toContain("Email is required");
  await app.type("text:Search docs", "widgets");
  expect(texts()).toContain("query:widgets");

  await app.press("Shade blue");
  expect(texts()).toContain("shade:Shade blue");
  expect(radio("Shade blue")?.checked).toBe("true");
  await app.press("Checked box");
  expect(texts()).toContain("agreed:false");
  expect(box("Checked box")?.checked).toBe("false");
  await expect(app.press("Locked box")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });
  await app.press("On switch");
  expect(texts()).toContain("alerts:false");
  expect(toggle("On switch")?.checked).toBe("false");
  await expect(app.press("Locked switch")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });

  await app.press("Row title");
  expect(texts()).toContain("rowed:yes");
  await app.press("Picked chip");
  expect(texts()).toContain("chip:picked");
  await app.press("Tab two");
  expect(texts()).toContain("tab:two");
  expect(
    findNode(tree(), (node) => node.role === "tab" && node.name === "Tab two")
      ?.selected,
  ).toBe(true);
  await app.press("role:button[3]");
  expect(texts()).toContain("page:3");

  await app.press("Fold title");
  expect(texts()).toContain("Fold body");
  await app.press("Shut title");
  expect(texts()).toContain("Shut body");
  await app.press("Open title");
  expect(texts()).not.toContain("Open body");
  await app.press("Pop trigger");
  expect(texts()).toContain("Pop content");
  await app.press("Pop trigger");
  expect(texts()).not.toContain("Pop content");
  expect(texts()).toContain("Hint target");

  await app.press("Menu trigger");
  expect(texts()).toContain("Menu rename");
  await app.press("Menu rename");
  expect(texts()).toContain("menu:rename");

  await app.press("Cobalt");
  await app.press("Crimson");
  expect(texts()).toContain("choice:Crimson");
});

test("shows tooltip content on hover", async () => {
  const app = await open("./catalog-render.tsx", {
    platform: "web",
    height: 6400,
  });
  expect(app.texts()).toContain("Hint target");
  expect(app.texts()).not.toContain("Hint content");
  await app.hover("Hint target");
  await app.waitFor("Hint content");
  expect(app.texts()).toContain("Hint content");
});

test("opens a dialog from state", async () => {
  const app = await open("./catalog-render.tsx", { height: 6400 });
  expect(app.texts()).not.toContain("Dialog title");
  await app.press("Open dialog");
  expect(app.texts()).toContain("Dialog title");
  expect(app.texts()).toContain("Dialog body");
  expect(app.texts()).toContain("Dialog child");
});

test("opens a modal from state", async () => {
  const app = await open("./catalog-render.tsx", { height: 6400 });
  expect(app.texts()).not.toContain("Modal title");
  await app.press("Open modal");
  expect(app.texts()).toContain("Modal title");
  expect(app.texts()).toContain("Modal body");
});
