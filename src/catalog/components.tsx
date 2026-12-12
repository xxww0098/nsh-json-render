import { signal } from "nsh";
import { Image, Scroll, Text, View } from "nsh";
import { openUrl } from "nsh";
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
  AlertDialog,
  Avatar,
  Button,
  Carousel,
  CarouselContent,
  CarouselItem,
  Checkbox,
  Dialog,
  Input,
  Link,
  Menu,
  MenuItem,
  Pagination,
  Progress,
  Radio,
  RadioGroup,
  Select,
  Slider,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  Tooltip,
} from "nsh/base";
import type { ValidationConfig } from "../../vendor/json-render.js";
import type { ComponentRenderProps, ComponentRegistry } from "../renderer";
import { useStateValue } from "../contexts/state";
import { useFieldValidation } from "../contexts/validation";
import { useBoundProp } from "../hooks";

type Props = ComponentRenderProps;
type Fields = Record<string, unknown>;

function fields(props: Props): Fields {
  return (props.element.props ?? {}) as Fields;
}

function str(value: unknown, fallback = ""): string {
  return value == null ? fallback : String(value);
}

function num(value: unknown, fallback: number): number {
  return typeof value === "number" ? value : fallback;
}

function optNum(value: unknown): number | undefined {
  return typeof value === "number" ? value : undefined;
}

function optStr(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function dialogAnimation(value: unknown): "fade" | "none" | "slide" {
  return value === "fade" || value === "none" ? value : "slide";
}

function length(value: unknown): number | `${number}%` | undefined {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || value.length === 0) return undefined;
  const pixels = /^(\d+(?:\.\d+)?)px$/.exec(value);
  if (pixels) return Number(pixels[1]);
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(value);
  if (!percent) return undefined;
  return `${Number(percent[1])}%`;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => str(item)) : [];
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.map((item) =>
        item && typeof item === "object"
          ? (item as Record<string, unknown>)
          : {},
      )
    : [];
}

function gap(value: unknown): number {
  if (typeof value === "number") return value;
  if (value === "none") return 0;
  if (value === "sm") return 4;
  if (value === "lg") return 16;
  if (value === "xl") return 24;
  return 8;
}

const alignMap: Record<
  string,
  "flex-start" | "center" | "flex-end" | "stretch"
> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  stretch: "stretch",
};

const justifyMap: Record<
  string,
  "flex-start" | "center" | "flex-end" | "space-between" | "space-around"
> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
  between: "space-between",
  around: "space-around",
};

const buttonFill: Record<string, string> = {
  primary: "#0969da",
  secondary: "#6e7781",
  danger: "#cf222e",
  outline: "transparent",
  ghost: "transparent",
};

const badgeFill: Record<string, string> = {
  default: "#f6f8fa",
  secondary: "#eaeef2",
  info: "#ddf4ff",
  success: "#dafbe1",
  warning: "#fff8c5",
  error: "#ffebe9",
  destructive: "#ffebe9",
  outline: "transparent",
};

const alertFill: Record<string, string> = {
  info: "#ddf4ff",
  success: "#dafbe1",
  warning: "#fff8c5",
  error: "#ffebe9",
};

const avatarSize: Record<string, number> = { sm: 28, md: 40, lg: 56, xl: 72 };
const headingSize: Record<string, number> = { h1: 28, h2: 22, h3: 18, h4: 16 };
const labelSize: Record<string, number> = { xs: 11, sm: 13, md: 15 };

function box(props: Props, extra?: () => Record<string, unknown>) {
  const f = () => fields(props);
  return (
    <View
      style={{
        padding: optNum(f().padding),
        paddingHorizontal: optNum(f().paddingHorizontal),
        paddingVertical: optNum(f().paddingVertical),
        margin: optNum(f().margin),
        backgroundColor: optStr(f().backgroundColor),
        borderRadius: optNum(f().borderRadius),
        flex: optNum(f().flex),
        gap: optNum(f().gap),
        ...(extra ? extra() : {}),
      }}
    >
      {props.children}
    </View>
  );
}

function textLine(
  read: () => unknown,
  style?: () => Record<string, unknown>,
) {
  return <Text style={style?.()}>{str(read())}</Text>;
}

function validationConfig(props: Props): ValidationConfig | undefined {
  const raw = fields(props).checks;
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const when = fields(props).validateOn;
  return {
    checks: raw as NonNullable<ValidationConfig["checks"]>,
    ...(when === "change" || when === "blur" || when === "submit"
      ? { validateOn: when }
      : {}),
  };
}

/**
 * Register `checks` on the bound path and run them for the matching event.
 * The path is read again on each pass: a keyed repeat row keeps this
 * component mounted while `$bindItem` moves to another index.
 */
function useCatalogField(props: Props, bindingKey: string) {
  const readPath = () => props.bindings?.[bindingKey] ?? "";
  const readConfig = () => validationConfig(props);
  const field = useFieldValidation(readPath, readConfig);
  const run = (event: "change" | "blur" | "submit") => {
    const config = readConfig();
    if (config && (config.validateOn ?? "submit") === event) field.validate();
  };
  return { field, run };
}

function FieldError(props: { field: { errors: string[] } }) {
  return (
    <If when={props.field.errors.length > 0}>
      <Text style={{ color: "#cf222e" }}>{props.field.errors[0] ?? ""}</Text>
    </If>
  );
}

function BoundText(
  props: Props & { pathKey?: string; masked?: boolean; multiline?: boolean },
) {
  const key = props.pathKey ?? "value";
  const [, setValue] = useBoundProp<string>(
    undefined,
    () => props.bindings?.[key],
  );
  const { field, run } = useCatalogField(props, key);
  const f = () => fields(props);
  const multiline = () => props.multiline === true || f().multiline === true;
  return (
    <View style={{ gap: 4, flex: optNum(f().flex) }}>
      <If when={str(f().label)}>
        <Text>{str(f().label)}</Text>
      </If>
      <Input
        value={str(f()[key])}
        placeholder={str(f().placeholder)}
        masked={
          props.masked === true ||
          f().secureTextEntry === true ||
          f().type === "password"
        }
        multiline={multiline()}
        style={
          multiline() && typeof f().rows === "number"
            ? { minHeight: Math.max(1, num(f().rows, 1)) * 22 }
            : undefined
        }
        keyboardType={
          f().keyboardType === "email-address" || f().type === "email"
            ? "email-address"
            : f().keyboardType === "numeric" || f().type === "number"
              ? "numeric"
              : f().keyboardType === "phone-pad"
                ? "phone-pad"
                : f().keyboardType === "url"
                  ? "url"
                  : "default"
        }
        onChange={(event: { value: string }) => {
          setValue(event.value);
          run("change");
        }}
        onFocus={() => props.emit("focus")}
        onBlur={() => {
          props.emit("blur");
          run("blur");
        }}
        onSubmit={() => {
          run("submit");
          props.emit("submit");
        }}
      />
      <FieldError field={field} />
    </View>
  );
}

function BoundCheck(props: Props) {
  const [, setChecked] = useBoundProp<boolean>(
    undefined,
    () => props.bindings?.checked,
  );
  const { field, run } = useCatalogField(props, "checked");
  const f = () => fields(props);
  const checked = () => f().checked === true;
  return (
    <View style={{ gap: 4 }}>
      <Checkbox
        checked={checked()}
        disabled={f().disabled === true}
        onChange={(event: { checked: boolean }) => {
          setChecked(event.checked);
          run("change");
          props.emit("change");
        }}
        indicator={
          <Text style={{ fontSize: 14 }}>{checked() ? "x" : ""}</Text>
        }
      >
        <Text>{str(f().label)}</Text>
      </Checkbox>
      <FieldError field={field} />
    </View>
  );
}

function BoundSwitch(props: Props) {
  const [, setChecked] = useBoundProp<boolean>(
    undefined,
    () => props.bindings?.checked,
  );
  const { field, run } = useCatalogField(props, "checked");
  const f = () => fields(props);
  return (
    <View style={{ gap: 4 }}>
      <Switch
        checked={f().checked === true}
        disabled={f().disabled === true}
        trackStyle={{
          width: 40,
          height: 24,
          borderRadius: 12,
          backgroundColor: "#d0d7de",
        }}
        thumbStyle={{
          width: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: "#ffffff",
        }}
        onChange={(event: { checked: boolean }) => {
          setChecked(event.checked);
          run("change");
          props.emit("change");
        }}
      >
        <Text>{str(f().label)}</Text>
      </Switch>
      <FieldError field={field} />
    </View>
  );
}

export const nshComponents: ComponentRegistry = {
  Container: (props) => box(props),
  Row: (props) =>
    box(props, () => ({
      flexDirection: "row",
      alignItems: fields(props).alignItems,
      justifyContent: fields(props).justifyContent,
      flexWrap: fields(props).flexWrap,
    })),
  Column: (props) =>
    box(props, () => ({
      flexDirection: "column",
      alignItems: fields(props).alignItems,
      justifyContent: fields(props).justifyContent,
    })),
  Stack: (props) => {
    const f = () => fields(props);
    return (
      <View
        style={{
          flexDirection: f().direction === "horizontal" ? "row" : "column",
          gap: gap(f().gap),
          alignItems: alignMap[str(f().align)] ?? undefined,
          justifyContent: justifyMap[str(f().justify)] ?? undefined,
        }}
      >
        {props.children}
      </View>
    );
  },
  Grid: (props) => (
    <View
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${Math.max(1, num(fields(props).columns, 1))}, minmax(0, 1fr))`,
        gap: gap(fields(props).gap),
      }}
    >
      {props.children}
    </View>
  ),
  ScrollContainer: (props) => (
    <Scroll
      horizontal={fields(props).horizontal === true}
      style={{
        padding: optNum(fields(props).padding),
        backgroundColor: optStr(fields(props).backgroundColor),
      }}
    >
      {props.children}
    </Scroll>
  ),
  SafeArea: (props) => (
    <View
      style={{
        flex: 1,
        backgroundColor: optStr(fields(props).backgroundColor),
        paddingTop: "env(safe-area-inset-top)",
        paddingRight: "env(safe-area-inset-right)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
      }}
    >
      {props.children}
    </View>
  ),
  Spacer: (props) => (
    <View
      style={{
        width: optNum(fields(props).size),
        height: optNum(fields(props).size),
        flex: optNum(fields(props).flex),
      }}
    />
  ),
  Pressable: (props) => (
    <View
      onPress={() => props.emit("press")}
      onLongPress={() => props.emit("longPress")}
    >
      {props.children}
    </View>
  ),
  Divider: (props) => {
    const vertical = () => fields(props).direction === "vertical";
    const thickness = () => num(fields(props).thickness, 1);
    return (
      <View
        style={{
          width: vertical() ? thickness() : undefined,
          height: vertical() ? undefined : thickness(),
          backgroundColor: str(fields(props).color, "#d0d7de"),
          margin: optNum(fields(props).margin),
          alignSelf: "stretch",
        }}
      />
    );
  },
  Separator: (props) => (
    <View
      style={{
        width: fields(props).orientation === "vertical" ? 1 : undefined,
        height: fields(props).orientation === "vertical" ? undefined : 1,
        backgroundColor: "#d0d7de",
        alignSelf: "stretch",
      }}
    />
  ),
  Heading: (props) =>
    textLine(() => fields(props).text, () => ({
      fontSize: headingSize[str(fields(props).level, "h2")] ?? 22,
      fontWeight: "700",
      color: optStr(fields(props).color),
      textAlign:
        fields(props).align === "left" ||
        fields(props).align === "center" ||
        fields(props).align === "right"
          ? (fields(props).align as "left" | "center" | "right")
          : undefined,
    })),
  Paragraph: (props) =>
    textLine(() => fields(props).text, () => ({
      fontSize: optNum(fields(props).fontSize) ?? 16,
      color: optStr(fields(props).color),
      textAlign:
        fields(props).align === "left" ||
        fields(props).align === "center" ||
        fields(props).align === "right"
          ? (fields(props).align as "left" | "center" | "right")
          : undefined,
    })),
  Label: (props) =>
    textLine(() => fields(props).text, () => ({
      fontSize: labelSize[str(fields(props).size, "sm")] ?? 13,
      fontWeight: fields(props).bold === true ? "700" : "400",
      color: optStr(fields(props).color) ?? "#57606a",
    })),
  Text: (props) => (
    <Text
      style={{
        fontSize:
          fields(props).variant === "lead"
            ? 18
            : fields(props).variant === "caption"
              ? 12
              : 16,
        color:
          fields(props).variant === "muted" ||
          fields(props).variant === "caption"
            ? "#57606a"
            : "#1f2328",
        fontFamily:
          fields(props).variant === "code" ? "monospace" : undefined,
      }}
    >
      {str(fields(props).text)}
    </Text>
  ),
  Image: (props) => (
    <Image
      src={str(fields(props).src)}
      accessibilityLabel={str(fields(props).alt)}
      style={{
        width: optNum(fields(props).width),
        height: optNum(fields(props).height),
        borderRadius: optNum(fields(props).borderRadius),
      }}
    />
  ),
  Avatar: (props) => {
    const size = () => avatarSize[str(fields(props).size, "md")] ?? 40;
    const name = () => str(fields(props).name, str(fields(props).initials));
    return (
      <Avatar
        src={optStr(fields(props).src) ?? null}
        name={name()}
        style={{
          width: size(),
          height: size(),
          borderRadius: size() / 2,
          backgroundColor: optStr(fields(props).backgroundColor) ?? "#ddf4ff",
        }}
      />
    );
  },
  Badge: (props) => (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor:
          badgeFill[str(fields(props).variant, "default")] ?? "#f6f8fa",
        borderWidth: fields(props).variant === "outline" ? 1 : 0,
        borderColor: "#d0d7de",
      }}
    >
      <Text style={{ fontSize: 12 }}>
        {str(fields(props).label, str(fields(props).text))}
      </Text>
    </View>
  ),
  Chip: (props) => (
    <View
      role="button"
      accessibilityState={{ selected: fields(props).selected === true }}
      onPress={() => props.emit("press")}
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        backgroundColor:
          optStr(fields(props).backgroundColor) ??
          (fields(props).selected === true ? "#ddf4ff" : "#f6f8fa"),
      }}
    >
      <Text>{str(fields(props).label)}</Text>
    </View>
  ),
  Alert: (props) => (
    <View
      style={{
        gap: 4,
        padding: 12,
        borderRadius: 8,
        backgroundColor:
          alertFill[str(fields(props).type, "info")] ?? "#ddf4ff",
      }}
    >
      <Text style={{ fontWeight: "700" }}>{str(fields(props).title)}</Text>
      <If when={str(fields(props).message)}>
        <Text>{str(fields(props).message)}</Text>
      </If>
    </View>
  ),
  Button: (props) => {
    const variant = () => str(fields(props).variant, "primary");
    const size = () => str(fields(props).size, "md");
    return (
      <Button
        disabled={
          fields(props).disabled === true || fields(props).loading === true
        }
        busy={fields(props).loading === true}
        onPress={() => props.emit("press")}
        style={{
          alignSelf: "flex-start",
          paddingHorizontal: size() === "sm" ? 10 : size() === "lg" ? 18 : 14,
          paddingVertical: size() === "sm" ? 6 : size() === "lg" ? 12 : 8,
          borderRadius: 8,
          backgroundColor: buttonFill[variant()] ?? "#0969da",
          borderWidth: variant() === "outline" ? 1 : 0,
          borderColor: "#d0d7de",
        }}
      >
        <Text
          style={{
            color:
              variant() === "outline" || variant() === "ghost"
                ? "#1f2328"
                : "#ffffff",
          }}
        >
          {fields(props).loading === true
            ? "Loading"
            : str(fields(props).label)}
        </Text>
      </Button>
    );
  },
  Link: (props) => (
    <Link href={str(fields(props).href)} onPress={() => props.emit("press")}>
      <Text style={{ color: "#0969da" }}>{str(fields(props).label)}</Text>
    </Link>
  ),
  TextInput: (props) => (
    <BoundText
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
    >
      {props.children}
    </BoundText>
  ),
  Input: (props) => (
    <BoundText
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
    >
      {props.children}
    </BoundText>
  ),
  Textarea: (props) => (
    <BoundText
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
      multiline
    >
      {props.children}
    </BoundText>
  ),
  SearchBar: (props) => (
    <BoundText
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
    >
      {props.children}
    </BoundText>
  ),
  Select: (props) => {
    const [, setValue] = useBoundProp<string>(
      undefined,
      () => props.bindings?.value,
    );
    const { field, run } = useCatalogField(props, "value");
    const options = () => {
      const value = fields(props).options;
      return Array.isArray(value) ? value.map((item) => str(item)) : [];
    };
    const shown = () =>
      str(fields(props).value) || str(fields(props).placeholder, "Choose");
    return (
      <View style={{ gap: 4 }}>
        <Text>{str(fields(props).label)}</Text>
        <Select
          items={options().map((option) => ({ value: option, title: option }))}
          value={str(fields(props).value) || null}
          placeholder={str(fields(props).placeholder, "Choose")}
          accessibilityLabel={str(fields(props).label)}
          trigger={
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 6,
                borderWidth: 1,
                borderColor: "#d0d7de",
                borderRadius: 8,
              }}
            >
              <Text>{shown()}</Text>
            </View>
          }
          onChange={(event: { value: string | null }) => {
            setValue(event.value ?? "");
            run("change");
            props.emit("change");
          }}
        />
        <FieldError field={field} />
      </View>
    );
  },
  Checkbox: (props) => (
    <BoundCheck
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
    />
  ),
  Switch: (props) => (
    <BoundSwitch
      element={props.element}
      bindings={props.bindings}
      emit={props.emit}
      on={props.on}
      loading={props.loading}
    />
  ),
  Radio: (props) => {
    const [, setValue] = useBoundProp<string>(
      undefined,
      () => props.bindings?.value,
    );
    const { field, run } = useCatalogField(props, "value");
    const options = () => {
      const value = fields(props).options;
      return Array.isArray(value) ? value.map((item) => str(item)) : [];
    };
    return (
      <View style={{ gap: 4 }}>
        <Text>{str(fields(props).label)}</Text>
        <RadioGroup accessibilityLabel={str(fields(props).label)}>
          <Each of={options()}>
            {(option) => (
              <Radio
                checked={str(fields(props).value) === option()}
                onChange={() => {
                  setValue(option());
                  run("change");
                  props.emit("change");
                }}
              >
                <Text>{option()}</Text>
              </Radio>
            )}
          </Each>
        </RadioGroup>
        <FieldError field={field} />
      </View>
    );
  },
  Slider: (props) => {
    const [, setValue] = useBoundProp<number>(
      undefined,
      () => props.bindings?.value,
    );
    return (
      <View style={{ gap: 4 }}>
        <If when={str(fields(props).label)}>
          <Text>{str(fields(props).label)}</Text>
        </If>
        <Slider
          min={num(fields(props).min, 0)}
          max={num(fields(props).max, 100)}
          step={num(fields(props).step, 1)}
          value={num(fields(props).value, 0)}
          accessibilityLabel={str(fields(props).label, "Slider")}
          trackStyle={{
            height: 28,
            justifyContent: "center",
          }}
          indicatorStyle={{
            height: 8,
            borderRadius: 4,
            backgroundColor: "#eaeef2",
          }}
          rangeStyle={{
            height: 8,
            borderRadius: 4,
            backgroundColor: str(fields(props).color, "#0969da"),
          }}
          thumbStyle={{
            width: 16,
            height: 16,
            borderRadius: 8,
            backgroundColor: str(fields(props).color, "#0969da"),
          }}
          onChange={(event: { value: number | [number, number] }) => {
            const next = event.value;
            setValue(Array.isArray(next) ? (next[0] ?? 0) : next);
            props.emit("change");
          }}
        />
      </View>
    );
  },
  Spinner: (props) => {
    const sizeName = () => str(fields(props).size, "md");
    const diameter = () =>
      sizeName() === "small" || sizeName() === "sm"
        ? 12
        : sizeName() === "large" || sizeName() === "lg"
          ? 28
          : 18;
    return (
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        <View
          accessibilityLabel="Loading"
          style={{
            width: diameter(),
            height: diameter(),
            borderRadius: diameter() / 2,
            borderWidth: 2,
            borderColor: str(fields(props).color, "#0969da"),
          }}
        />
        <Text>{str(fields(props).label, "Loading")}</Text>
      </View>
    );
  },
  Skeleton: (props) => (
    <View
      accessibilityLabel="Loading"
      style={{
        width: length(fields(props).width) ?? 120,
        height: length(fields(props).height) ?? 16,
        borderRadius: fields(props).rounded === true ? 999 : 4,
        backgroundColor: "#eaeef2",
      }}
    />
  ),
  Table: (props) => {
    const columns = () => stringList(fields(props).columns);
    const rows = () =>
      Array.isArray(fields(props).rows)
        ? (fields(props).rows as unknown[]).map((row) => stringList(row))
        : [];
    return (
      <Table accessibilityLabel={str(fields(props).caption, "Table")}>
        <If when={str(fields(props).caption)}>
          <TableCaption>
            <Text>{str(fields(props).caption)}</Text>
          </TableCaption>
        </If>
        <TableHeader>
          <TableRow>
            <Each of={columns()}>
              {(column) => (
                <TableHead>
                  <Text>{column()}</Text>
                </TableHead>
              )}
            </Each>
          </TableRow>
        </TableHeader>
        <TableBody>
          <Each of={rows()}>
            {(row) => (
              <TableRow>
                <Each of={row()}>
                  {(cell) => (
                    <TableCell>
                      <Text>{cell()}</Text>
                    </TableCell>
                  )}
                </Each>
              </TableRow>
            )}
          </Each>
        </TableBody>
      </Table>
    );
  },
  DropdownMenu: (props) => {
    const [, setValue] = useBoundProp<string>(
      undefined,
      () => props.bindings?.value,
    );
    const items = () => records(fields(props).items);
    return (
      <Menu
        trigger={
          <Button>
            <Text>{str(fields(props).label)}</Text>
          </Button>
        }
      >
        <Each of={items()}>
          {(item) => (
            <MenuItem
              onSelect={() => {
                setValue(str(item().value));
                props.emit("select");
              }}
            >
              <Text>{str(item().label)}</Text>
            </MenuItem>
          )}
        </Each>
      </Menu>
    );
  },
  Pagination: (props) => {
    const [, setPage] = useBoundProp<number>(
      undefined,
      () => props.bindings?.page,
    );
    return (
      <Pagination
        page={Math.max(1, num(fields(props).page, 1))}
        totalPages={Math.max(1, num(fields(props).totalPages, 1))}
        onChange={(event: { page: number }) => {
          setPage(event.page);
          props.emit("change");
        }}
      />
    );
  },
  Carousel: (props) => {
    const items = () => records(fields(props).items);
    return (
      <Carousel accessibilityLabel="Carousel">
        <CarouselContent>
          <Each of={items()}>
            {(item) => (
              <CarouselItem>
                <View style={{ gap: 4, padding: 8 }}>
                  <Text>{str(item().title)}</Text>
                  <Text>{str(item().description)}</Text>
                </View>
              </CarouselItem>
            )}
          </Each>
        </CarouselContent>
      </Carousel>
    );
  },
  ProgressBar: (props) => {
    const percent = () =>
      Math.max(0, Math.min(100, num(fields(props).progress, 0) * 100));
    return (
      <Progress
        value={percent()}
        accessibilityLabel={`${Math.round(percent())}%`}
        indicatorStyle={{
          backgroundColor: str(fields(props).color, "#0969da"),
          height: num(fields(props).height, 8),
        }}
        trackStyle={{
          backgroundColor: str(fields(props).trackColor, "#eaeef2"),
          height: num(fields(props).height, 8),
        }}
      />
    );
  },
  Progress: (props) => {
    const max = () => num(fields(props).max, 100);
    const value = () =>
      max() === 0
        ? 0
        : Math.max(
            0,
            Math.min(100, (num(fields(props).value, 0) / max()) * 100),
          );
    return (
      <View style={{ gap: 4 }}>
        <If when={str(fields(props).label)}>
          <Text>{str(fields(props).label)}</Text>
        </If>
        <Progress
          value={value()}
          accessibilityLabel={str(fields(props).label, "Progress")}
          trackStyle={{
            height: 8,
            borderRadius: 4,
            backgroundColor: "#eaeef2",
          }}
          indicatorStyle={{
            height: 8,
            borderRadius: 4,
            backgroundColor: "#0969da",
          }}
        />
      </View>
    );
  },
  Card: (props) => (
    <View
      style={{
        gap: 8,
        padding: num(fields(props).padding, 16),
        borderRadius: num(fields(props).borderRadius, 12),
        backgroundColor: str(fields(props).backgroundColor, "#ffffff"),
        borderWidth: 1,
        borderColor: "#d0d7de",
        alignSelf: fields(props).centered === true ? "center" : undefined,
        maxWidth:
          fields(props).maxWidth === "sm"
            ? 320
            : fields(props).maxWidth === "md"
              ? 480
              : fields(props).maxWidth === "lg"
                ? 640
                : undefined,
      }}
    >
      <If when={str(fields(props).title)}>
        <Text style={{ fontWeight: "700" }}>{str(fields(props).title)}</Text>
      </If>
      <If when={str(fields(props).subtitle, str(fields(props).description))}>
        <Text style={{ color: "#57606a" }}>
          {str(fields(props).subtitle, str(fields(props).description))}
        </Text>
      </If>
      {props.children}
    </View>
  ),
  ListItem: (props) => (
    <View
      onPress={() => props.emit("press")}
      style={{
        flexDirection: "row",
        gap: 8,
        alignItems: "center",
        paddingVertical: 8,
      }}
    >
      <If when={str(fields(props).leading)}>
        <Text>{str(fields(props).leading)}</Text>
      </If>
      <View style={{ flex: 1, gap: 2 }}>
        <Text>{str(fields(props).title)}</Text>
        <If when={str(fields(props).subtitle)}>
          <Text style={{ color: "#57606a" }}>
            {str(fields(props).subtitle)}
          </Text>
        </If>
      </View>
      <If when={str(fields(props).trailing)}>
        <Text>{str(fields(props).trailing)}</Text>
      </If>
      <If when={fields(props).showChevron === true}>
        <Text>{">"}</Text>
      </If>
    </View>
  ),
  Tabs: (props) => {
    const tabs = () => {
      const value = fields(props).tabs;
      return Array.isArray(value)
        ? value.map((item) => item as { label?: unknown; value?: unknown })
        : [];
    };
    const current = signal(
      str(fields(props).value, str(fields(props).defaultValue)),
    );
    const selected = () => str(fields(props).value, current());
    const [, setValue] = useBoundProp<string>(
      undefined,
      () => props.bindings?.value,
    );
    return (
      <Tabs orientation="horizontal" style={{ flexDirection: "row", gap: 8 }}>
        <Each of={tabs()}>
          {(tab) => (
            <Tab
              selected={selected() === str(tab().value)}
              onPress={() => {
                const next = str(tab().value);
                current.set(next);
                setValue(next);
                props.emit("change");
              }}
            >
              <Text>{str(tab().label)}</Text>
            </Tab>
          )}
        </Each>
      </Tabs>
    );
  },
  Accordion: (props) => {
    const items = () => {
      const value = fields(props).items;
      return Array.isArray(value)
        ? value.map((item) => item as { title?: unknown; content?: unknown })
        : [];
    };
    const open = signal<string[]>([]);
    return (
      <Accordion
        multiple={fields(props).type === "multiple"}
        value={open()}
        onChange={(event: { value: string[] }) => open.set(event.value)}
      >
        <Each of={items()}>
          {(item) => (
            <AccordionItem value={str(item().title)}>
              <AccordionHeader>
                <AccordionTrigger>
                  <Text>{str(item().title)}</Text>
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel>
                <Text>{str(item().content)}</Text>
              </AccordionPanel>
            </AccordionItem>
          )}
        </Each>
      </Accordion>
    );
  },
  Collapsible: (props) => {
    const open = signal(fields(props).defaultOpen === true);
    return (
      <View style={{ gap: 4 }}>
        <Button onPress={() => open.update((value) => !value)}>
          <Text>{str(fields(props).title)}</Text>
        </Button>
        <If when={open()}>{props.children}</If>
      </View>
    );
  },
  Dialog: (props) => {
    const open = useStateValue<boolean>(() => str(fields(props).openPath));
    return (
      <Dialog
        open={open() === true}
        accessibilityLabel={str(fields(props).title)}
      >
        <View style={{ gap: 8, padding: 16 }}>
          <Text style={{ fontWeight: "700" }}>{str(fields(props).title)}</Text>
          <If when={str(fields(props).description)}>
            <Text>{str(fields(props).description)}</Text>
          </If>
          {props.children}
        </View>
      </Dialog>
    );
  },
  Modal: (props) => (
    <Dialog
      open={fields(props).visible === true}
      animation={dialogAnimation(fields(props).animationType)}
      accessibilityLabel={str(fields(props).title, "Dialog")}
    >
      <View style={{ gap: 8, padding: 16 }}>
        <If when={str(fields(props).title)}>
          <Text style={{ fontWeight: "700" }}>{str(fields(props).title)}</Text>
        </If>
        {props.children}
      </View>
    </Dialog>
  ),
  Tooltip: (props) => (
    <View
      tooltip={
        <Tooltip>
          <Text>{str(fields(props).content)}</Text>
        </Tooltip>
      }
    >
      <Text>{str(fields(props).text)}</Text>
    </View>
  ),
  Popover: (props) => {
    const open = signal(false);
    return (
      <View style={{ gap: 4 }}>
        <Button onPress={() => open.update((value) => !value)}>
          <Text>{str(fields(props).trigger)}</Text>
        </Button>
        <If when={open()}>
          <Text>{str(fields(props).content)}</Text>
        </If>
      </View>
    );
  },
};

export const nshActionHandlers = {
  openURL: async (params: Record<string, unknown>) => {
    if (typeof params.url === "string" && params.url) await openUrl(params.url);
  },
  showAlert: async (params: Record<string, unknown>) => {
    const buttons = Array.isArray(params.buttons) ? params.buttons : [];
    const choices =
      buttons.length > 0
        ? buttons.map((button, index) => {
            const item = button as {
              text?: unknown;
              style?: unknown;
              action?: unknown;
            };
            const style =
              item.style === "cancel" || item.style === "destructive"
                ? item.style
                : "default";
            const action =
              typeof item.action === "string" && item.action
                ? item.action
                : undefined;
            return {
              id: action ?? `action-${index}`,
              label: str(item.text, "OK"),
              role: style as "default" | "cancel" | "destructive",
              action,
            };
          })
        : [
            {
              id: "ok",
              label: "OK",
              role: "default" as const,
              action: undefined,
            },
          ];
    const result = await AlertDialog.show({
      title: str(params.title),
      description: params.message == null ? undefined : str(params.message),
      actions: choices.map(({ id, label, role }) => ({ id, label, role })),
    });
    return choices.find((choice) => choice.id === result.action)?.action;
  },
};
