import { View, mount } from "nsh";
import { JSONUIProvider, Renderer, type Spec } from "nsh-json-render";
import { nshActionHandlers, nshRegistry } from "nsh-json-render/catalog";
import { createStateStore } from "nsh-json-render";

const spec: Spec = {
  root: "page",
  elements: {
    page: {
      type: "Column",
      props: { gap: 16 },
      children: ["list", "remove", "swap", "validate", "valid"],
    },
    list: {
      type: "Column",
      props: { gap: 28 },
      repeat: { statePath: "/items", key: "id" },
      children: ["label", "email", "echo"],
    },
    label: {
      type: "Text",
      props: { text: { $template: "row:${id}" } },
      children: [],
    },
    echo: {
      type: "Text",
      props: { text: { $template: "echo:${email}" } },
      children: [],
    },
    email: {
      type: "Input",
      props: {
        label: { $template: "Email ${id}" },
        name: "email",
        placeholder: { $template: "edit-${id}" },
        value: { $bindItem: "email" },
        checks: [{ type: "required", message: "Email is required" }],
        validateOn: "change",
      },
      children: [],
    },
    remove: {
      type: "Button",
      props: { label: "Remove first" },
      children: [],
      on: {
        press: {
          action: "removeState",
          params: { statePath: "/items", index: 0 },
        },
      },
    },
    swap: {
      type: "Button",
      props: { label: "Swap rows" },
      children: [],
      on: { press: { action: "swapRows" } },
    },
    validate: {
      type: "Button",
      props: { label: "Validate" },
      children: [],
      on: {
        press: {
          action: "validateForm",
          params: { statePath: "/formValidation" },
        },
      },
    },
    valid: {
      type: "Text",
      props: { text: { $template: "valid:${/formValidation/valid}" } },
      children: [],
    },
  },
};

function App() {
  const store = createStateStore({
    items: [
      { id: "a", email: "" },
      { id: "b", email: "ada@example.com" },
    ],
  });
  return (
    <View style={{ flex: 1, padding: 12 }}>
      <JSONUIProvider
        registry={nshRegistry}
        store={store}
        handlers={{
          ...nshActionHandlers,
          swapRows: () => {
            const items = store.get("/items");
            if (!Array.isArray(items)) return;
            store.set("/items", [...items].reverse());
          },
        }}
      >
        <Renderer spec={spec} registry={nshRegistry} />
      </JSONUIProvider>
    </View>
  );
}

mount(App);
