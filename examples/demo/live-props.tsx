import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, createStateStore, type Spec } from "nsh-json-render";
import { nshActionHandlers, nshRegistry } from "nsh-json-render/catalog";

const set = (statePath: string, value: unknown) => ({
  press: { action: "setState", params: { statePath, value } },
});

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 0 },
      children: ["above", "box", "title", "grow", "recolor", "open", "retarget", "ask", "answer"],
    },
    above: { type: "Text", props: { text: "Above" }, children: [] },
    box: {
      type: "Container",
      props: {
        padding: { $state: "/pad" },
        backgroundColor: { $state: "/fill" },
      },
      children: ["inside"],
    },
    inside: { type: "Text", props: { text: "Inside" }, children: [] },
    title: {
      type: "Heading",
      props: { text: "Title", level: "h2", color: { $state: "/ink" } },
      children: [],
    },
    grow: {
      type: "Button",
      props: { label: "Grow" },
      children: [],
      on: set("/pad", 48),
    },
    recolor: {
      type: "Button",
      props: { label: "Recolor" },
      children: [],
      on: set("/ink", "#cf222e"),
    },
    open: {
      type: "Dialog",
      props: {
        title: "Hello",
        description: null,
        openPath: { $state: "/which" },
      },
      children: ["body"],
    },
    body: { type: "Text", props: { text: "Dialog body" }, children: [] },
    retarget: {
      type: "Button",
      props: { label: "Retarget" },
      children: [],
      on: set("/which", "/opened"),
    },
    ask: {
      type: "Button",
      props: { label: "Ask" },
      children: [],
      on: {
        press: {
          action: "showAlert",
          params: {
            title: "Keep it?",
            message: null,
            buttons: [{ text: "Yes", style: "default", action: "accept" }],
          },
        },
      },
    },
    answer: {
      type: "Text",
      props: { text: { $template: "answer:${/answer}" } },
      children: [],
    },
  },
};

function App() {
  const store = createStateStore({
    pad: 0,
    fill: "#ffffff",
    ink: "#1f2328",
    which: "/closed",
    closed: false,
    opened: true,
    answer: "",
  });
  return (
    <View style={{ flex: 1, padding: 12 }}>
      <JSONUIProvider
        registry={nshRegistry}
        store={store}
        handlers={{
          ...nshActionHandlers,
          accept: () => {
            store.set("/answer", "yes");
          },
        }}
      >
        <Renderer spec={spec} registry={nshRegistry} />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
