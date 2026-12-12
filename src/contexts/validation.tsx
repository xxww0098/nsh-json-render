import { cleanup, context, effect, signal, untracked, type JSX } from "nsh";
import {
  runValidation,
  type ValidationConfig,
  type ValidationFunction,
  type ValidationResult,
} from "../../vendor/json-render.js";
import { useStateStore } from "./state";

export interface FieldValidationState {
  touched: boolean;
  validated: boolean;
  result: ValidationResult | null;
}

export interface ValidationContextValue {
  customFunctions: Record<string, ValidationFunction>;
  fieldStates: Record<string, FieldValidationState>;
  validate: (path: string, config: ValidationConfig) => ValidationResult;
  touch: (path: string) => void;
  clear: (path: string) => void;
  validateAll: () => boolean;
  registerField: (path: string, config: ValidationConfig) => void;
  /** Register `path` for `owner`, replacing any previous owner of that path. */
  claimField: (path: string, config: ValidationConfig, owner: object) => void;
  /** Drop `path` when `owner` still holds it, including its stored result. */
  releaseField: (path: string, owner: object) => void;
}

const ValidationContext = context<ValidationContextValue | null>(null);

const EMPTY_FIELD: FieldValidationState = {
  touched: false,
  validated: false,
  result: null,
};

export interface ValidationProviderProps {
  customFunctions?: Record<string, ValidationFunction>;
  children?: JSX.Element;
}

function dynamicArgsEqual(
  a: Record<string, unknown> | undefined,
  b: Record<string, unknown> | undefined,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    const va = a[key];
    const vb = b[key];
    if (va === vb) continue;
    if (
      typeof va === "object" &&
      va !== null &&
      typeof vb === "object" &&
      vb !== null
    ) {
      const sa = (va as Record<string, unknown>).$state;
      const sb = (vb as Record<string, unknown>).$state;
      if (typeof sa === "string" && sa === sb) continue;
    }
    return false;
  }
  return true;
}

function validationConfigEqual(
  a: ValidationConfig,
  b: ValidationConfig,
): boolean {
  if (a === b) return true;
  if (a.validateOn !== b.validateOn) return false;
  const ac = a.checks ?? [];
  const bc = b.checks ?? [];
  if (ac.length !== bc.length) return false;
  for (let i = 0; i < ac.length; i++) {
    const ca = ac[i]!;
    const cb = bc[i]!;
    if (ca.type !== cb.type) return false;
    if (ca.message !== cb.message) return false;
    if (!dynamicArgsEqual(ca.args, cb.args)) return false;
  }
  return true;
}

export function ValidationProvider(props: ValidationProviderProps) {
  const { getSnapshot } = useStateStore();
  const fieldStates = signal<Record<string, FieldValidationState>>({});
  const fieldConfigs = signal<Record<string, ValidationConfig>>({});
  let fieldStatesRef: Record<string, FieldValidationState> = {};
  const owners = new Map<string, object>();

  const registerField = (path: string, config: ValidationConfig) => {
    const prev = untracked(() => fieldConfigs());
    const existing = prev[path];
    if (existing && validationConfigEqual(existing, config)) return;
    fieldConfigs.set({ ...prev, [path]: config });
  };

  const claimField = (
    path: string,
    config: ValidationConfig,
    owner: object,
  ) => {
    owners.set(path, owner);
    registerField(path, config);
  };

  const releaseField = (path: string, owner: object) => {
    if (owners.get(path) !== owner) return;
    owners.delete(path);
    const prev = untracked(() => fieldConfigs());
    if (path in prev) {
      const { [path]: _removed, ...rest } = prev;
      fieldConfigs.set(rest);
    }
    clear(path);
  };

  const validate = (
    path: string,
    config: ValidationConfig,
  ): ValidationResult => {
    const currentState = getSnapshot();
    const segments = path.split("/").filter(Boolean);
    let value: unknown = currentState;
    for (const seg of segments) {
      if (value != null && typeof value === "object") {
        value = (value as Record<string, unknown>)[seg];
      } else {
        value = undefined;
        break;
      }
    }
    const result = runValidation(config, {
      value,
      stateModel: currentState,
      customFunctions: props.customFunctions ?? {},
    });
    const next: FieldValidationState = {
      touched: fieldStatesRef[path]?.touched ?? true,
      validated: true,
      result,
    };
    fieldStatesRef = { ...fieldStatesRef, [path]: next };
    fieldStates.set(fieldStatesRef);
    return result;
  };

  const touch = (path: string) => {
    fieldStatesRef = {
      ...fieldStatesRef,
      [path]: {
        touched: true,
        validated: fieldStatesRef[path]?.validated ?? false,
        result: fieldStatesRef[path]?.result ?? null,
      },
    };
    fieldStates.set(fieldStatesRef);
  };

  const clear = (path: string) => {
    const { [path]: _removed, ...rest } = fieldStatesRef;
    fieldStatesRef = rest;
    fieldStates.set(rest);
  };

  const validateAll = () => {
    let allValid = true;
    for (const [path, config] of Object.entries(fieldConfigs())) {
      const result = validate(path, config);
      if (!result.valid) allValid = false;
    }
    return allValid;
  };

  const value: ValidationContextValue = {
    get customFunctions() {
      return props.customFunctions ?? {};
    },
    get fieldStates() {
      return fieldStates();
    },
    validate,
    touch,
    clear,
    validateAll,
    registerField,
    claimField,
    releaseField,
  };

  return (
    <ValidationContext.Provider value={value}>
      {props.children}
    </ValidationContext.Provider>
  );
}

export function useValidation(): ValidationContextValue {
  const ctx = ValidationContext();
  if (!ctx) {
    throw new Error("useValidation must be used within a ValidationProvider");
  }
  return ctx;
}

export function useOptionalValidation(): ValidationContextValue | null {
  return ValidationContext();
}

/**
 * Register a field and read its validation state.
 * Pass a function for `path` or `config` when either can change, such as
 * `$bindItem` inside a repeat row that keeps its key. A string path is
 * captured for the life of the component. `state` is current whenever it
 * is read in JSX.
 */
export function useFieldValidation(
  path: string | (() => string),
  config?: ValidationConfig | (() => ValidationConfig | undefined),
): {
  state: FieldValidationState;
  validate: () => ValidationResult;
  touch: () => void;
  clear: () => void;
  errors: string[];
  isValid: boolean;
} {
  const validation = useValidation();
  const owner = {};
  const readPath = () => (typeof path === "function" ? path() : path);
  const readConfig = () =>
    typeof config === "function" ? config() : config;

  let registered = "";
  let armed = false;

  const follow = () => {
    const next = readPath();
    const nextConfig = readConfig();
    const previous = registered;
    if (previous === next) {
      if (next && nextConfig) validation.claimField(next, nextConfig, owner);
      return;
    }
    const refresh = armed && previous !== "";
    if (previous) validation.releaseField(previous, owner);
    registered = next;
    if (!next || !nextConfig) return;
    validation.claimField(next, nextConfig, owner);
    if (refresh) validation.validate(next, nextConfig);
    else if (previous) validation.clear(next);
  };

  effect(() => {
    const states = validation.fieldStates;
    const current = readPath();
    if (registered && registered === current && states[current]?.validated) {
      armed = true;
    }
    follow();
  });

  cleanup(() => {
    if (registered) validation.releaseField(registered, owner);
    registered = "";
  });

  const readState = (): FieldValidationState =>
    validation.fieldStates[readPath()] ?? EMPTY_FIELD;

  return {
    get state() {
      return readState();
    },
    validate: () => {
      armed = true;
      follow();
      return validation.validate(readPath(), readConfig() ?? { checks: [] });
    },
    touch: () => validation.touch(readPath()),
    clear: () => validation.clear(readPath()),
    get errors() {
      return readState().result?.errors ?? [];
    },
    get isValid() {
      return readState().result?.valid ?? true;
    },
  };
}
