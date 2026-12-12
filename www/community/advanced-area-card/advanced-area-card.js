const VERSION = "1.3.0";
const CARD_TYPE = "advanced-area-card";
const DEFAULT_CARD_TYPE = `custom:${CARD_TYPE}`;
const ACTION_HOLD_DELAY = 500;
// A second tap this soon after the first one (ms) makes a double tap.
const DOUBLE_TAP_MS = 250;
const REGISTRY_RETRY_MS = 10000;
const EDITOR_PREVIEW_THROTTLE_MS = 500;
const RESET_CONFIRM_MS = 4000;

// Default visual sizes – change these to tweak the card appearance globally.
const DEFAULT_TITLE_SIZE = "1.28571429rem";
const DEFAULT_ICON_SIZE = "30px";
const DEFAULT_CHIPS_MARGIN = "10px";

const DEFAULT_THRESHOLDS = {
  temperature: [
    // Lowest threshold is the "below 0" bucket; set to -50 so any real-world
    // sub-zero reading still falls inside this range.
    { value: -20, color: "#0CA1FF", icon: "" },
    { value: -10, color: "#70D1FF", icon: "" },
    { value: 0, color: "#B1E6FF", icon: "" },
    { value: 5, color: "#DAF3FF", icon: "" },
    { value: 10, color: "#FFE599", icon: "" },
    { value: 15, color: "#FFC000", icon: "" },
    { value: 20, color: "#FF9900", icon: "" },
    { value: 30, color: "#FF0000", icon: "" },
  ],
  humidity: [
    { value: 0, color: "#C2410C", icon: "" },
    { value: 20, color: "#F59E0B", icon: "" },
    { value: 30, color: "#A3E635", icon: "" },
    { value: 40, color: "#22C55E", icon: "" },
    { value: 55, color: "#14B8A6", icon: "" },
    { value: 65, color: "#06B6D4", icon: "" },
    { value: 75, color: "#3B82F6", icon: "" },
    { value: 85, color: "#1D4ED8", icon: "" },
  ],
  lux: [
    { value: 0, color: "#312E81", icon: "" },
    { value: 10, color: "#4F46E5", icon: "" },
    { value: 50, color: "#3B82F6", icon: "" },
    { value: 150, color: "#06B6D4", icon: "" },
    { value: 300, color: "#22C55E", icon: "" },
    { value: 500, color: "#84CC16", icon: "" },
    { value: 1000, color: "#EAB308", icon: "" },
    { value: 5000, color: "#F97316", icon: "" },
    { value: 10000, color: "#EA580C", icon: "" },
  ],
};

// The same temperature bands in Fahrenheit (the °C table above, converted).
const DEFAULT_TEMPERATURE_THRESHOLDS_F = [
  { value: -4, color: "#0CA1FF", icon: "" },
  { value: 14, color: "#70D1FF", icon: "" },
  { value: 32, color: "#B1E6FF", icon: "" },
  { value: 41, color: "#DAF3FF", icon: "" },
  { value: 50, color: "#FFE599", icon: "" },
  { value: 59, color: "#FFC000", icon: "" },
  { value: 68, color: "#FF9900", icon: "" },
  { value: 86, color: "#FF0000", icon: "" },
];

const TEMPERATURE_UNITS = ["°C", "°F"];

const CHIP_DEFINITIONS = {
  lights: {
    label: N_("Lights"),
    icon: "mdi:lightbulb",
    activeColor: "#f5c542",
    inactiveColor: "rgba(255,255,255,0.38)",
  },
  temperature: {
    label: N_("Temperature"),
    icon: "mdi:thermometer",
  },
  humidity: {
    label: N_("Humidity"),
    icon: "mdi:water-percent",
  },
  music: {
    label: N_("Music"),
    icon: "mdi:speaker",
    activeColor: "#43b581",
    inactiveColor: "rgba(255,255,255,0.38)",
  },
  lux: {
    label: N_("Lux"),
    icon: "mdi:white-balance-sunny",
    inactiveColor: "rgba(255,255,255,0.38)",
  },
  // Free-form chip: any entities, a number (average, sum, min, max) or a
  // count of entities matching a condition. Can be added more than once.
  custom: {
    label: N_("Custom"),
    icon: "mdi:counter",
    activeColor: "#43b581",
    inactiveColor: "rgba(255,255,255,0.38)",
  },
};

const CUSTOM_CHIP_AGGREGATIONS = ["avg", "sum", "min", "max", "first"];
const CUSTOM_CHIP_NUMERIC_OPERATORS = ["gt", "gte", "lt", "lte"];

// SVG paths used by icon-only ha-icon-button instances in the editor.
const MDI_PATH = {
  arrowUp: "M13,20H11V8L5.5,13.5L4.08,12.08L12,4.16L19.92,12.08L18.5,13.5L13,8V20Z",
  arrowDown: "M11,4H13V16L18.5,10.5L19.92,11.92L12,19.84L4.08,11.92L5.5,10.5L11,16V4Z",
  delete: "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z",
};

// Numeric styling fields. Stored as raw numbers (px) and converted to CSS
// variables at render-time. An empty/undefined value means "use the
// built-in default" for that field.
const STYLING_NUMERIC_KEYS = [
  "title_font_size",
  "icon_size",
  "chips_margin",
  "chips_gap",
  "chip_padding_top",
  "chip_padding_right",
  "chip_padding_bottom",
  "chip_padding_left",
  "chip_min_width",
  "chip_radius",
  "chip_gap",
  "chip_icon_size",
  "chip_text_size",
  "indicator_gap",
  "indicator_size",
  "indicator_radius",
  "indicator_icon_size",
];

// Maps a styling field to the CSS custom property the display card reads.
const STYLING_VAR_MAP = {
  title_font_size: "--aac-title-size",
  icon_size: "--aac-icon-size",
  chips_margin: "--aac-chips-margin",
  chips_gap: "--aac-chips-gap",
  chip_padding_top: "--aac-chip-pt",
  chip_padding_right: "--aac-chip-pr",
  chip_padding_bottom: "--aac-chip-pb",
  chip_padding_left: "--aac-chip-pl",
  chip_min_width: "--aac-chip-min-width",
  chip_radius: "--aac-chip-radius",
  chip_gap: "--aac-chip-gap",
  chip_icon_size: "--aac-chip-icon-size",
  chip_text_size: "--aac-chip-text-size",
  indicator_gap: "--aac-indicator-gap",
  indicator_size: "--aac-indicator-size",
  indicator_radius: "--aac-indicator-radius",
  indicator_icon_size: "--aac-indicator-icon-size",
};

function buildStyleVars(styling) {
  if (!styling) return "";
  const parts = [];
  for (const key of STYLING_NUMERIC_KEYS) {
    const value = styling[key];
    if (value === null || value === undefined || value === "") continue;
    parts.push(`${STYLING_VAR_MAP[key]}:${value}px`);
  }
  const titleColor = resolveColor(styling.title_color);
  if (titleColor) parts.push(`--aac-title-color:${titleColor}`);
  const iconColor = resolveColor(styling.icon_color);
  if (iconColor) parts.push(`--aac-icon-color:${iconColor}`);
  return parts.join(";");
}

const HA_STATE_COLORS = new Set([
  "primary", "accent", "disabled",
  "red", "pink", "purple", "deep-purple", "indigo",
  "blue", "light-blue", "cyan", "teal",
  "green", "light-green", "lime",
  "yellow", "amber", "orange", "deep-orange",
  "brown", "light-grey", "grey", "dark-grey", "blue-grey",
  "black", "white",
]);

// Convert a stored color string into something the browser can render.
// HA's color picker returns named state colors like "primary" or "red";
// these need to be mapped to the matching CSS custom property
// (--primary-color, --red-color, ...). Hex/rgb/var() values are passed
// through unchanged.
function resolveColor(color) {
  if (!color || typeof color !== "string") return "";
  const trimmed = color.trim();
  if (!trimmed) return "";
  if (/^(#|rgb|hsl|var\()/i.test(trimmed)) {
    return trimmed;
  }
  if (HA_STATE_COLORS.has(trimmed)) {
    return `var(--${trimmed}-color)`;
  }
  return trimmed;
}

const registryCache = {
  promise: null,
  data: null,
};

// Fast lookup tables built once when the registry loads, instead of
// scanning arrays with .find() on every render.  Rebuilt lazily only
// when the underlying registry data reference changes.
const registryMaps = {
  ref: null,               // identity of the registryCache.data we indexed
  entityById: null,        // Map<entity_id, entityRegistryEntry>
  deviceById: null,        // Map<device_id, deviceRegistryEntry>
  areaById: null,          // Map<area_id, areaEntry>
  entityToArea: null,      // Map<entity_id, area_id>
};

function ensureRegistryMaps(registry) {
  if (!registry || registryMaps.ref === registry) return;
  registryMaps.ref = registry;
  registryMaps.entityById = new Map();
  registryMaps.deviceById = new Map();
  registryMaps.areaById = new Map();
  registryMaps.entityToArea = new Map();
  for (const area of registry.areas) {
    registryMaps.areaById.set(area.area_id, area);
  }
  for (const device of registry.devices) {
    registryMaps.deviceById.set(device.id, device);
  }
  for (const entry of registry.entities) {
    registryMaps.entityById.set(entry.entity_id, entry);
    // Pre-resolve entity → area so the hot path is a single Map.get.
    if (entry.area_id) {
      registryMaps.entityToArea.set(entry.entity_id, entry.area_id);
    } else if (entry.device_id) {
      const device = registryMaps.deviceById.get(entry.device_id);
      if (device?.area_id) {
        registryMaps.entityToArea.set(entry.entity_id, device.area_id);
      }
    }
  }
}

// Hoisted so `pickDisplayOverride` doesn't recreate the literal array on
// every call (hot path — runs once per indicator per render).
const NUMERIC_OPS = new Set(["gt", "gte", "lt", "lte"]);

// A finger may move this far (px) and still count as a tap / hold.
const PRESS_MOVE_TOLERANCE = 10;
// A click counts as the end of a tap only this soon after pointerup (ms).
const PENDING_TAP_MS = 1000;
// Upper bound for how long a hold waits for its trailing click (ms).
const SWALLOW_CLICK_MAX_MS = 15000;

function fireEvent(node, type, detail = {}, options = {}) {
  const event = new CustomEvent(type, {
    bubbles: options.bubbles ?? true,
    cancelable: Boolean(options.cancelable),
    composed: options.composed ?? true,
    detail,
  });
  node.dispatchEvent(event);
  return event;
}

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

// structuredClone is available in all browsers that support custom elements v1.
// Falls back to JSON round-trip only if needed (older Android WebView builds).
const clone = typeof structuredClone === "function"
  ? structuredClone
  : (value) => JSON.parse(JSON.stringify(value));

function htmlEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ── Translations ─────────────────────────────────────────────────────────
// English texts are the keys. TRANSLATIONS (near the end of the file) maps a
// language to { "English text": "translation" }; a missing key falls back to
// English, so a partial dictionary never breaks the UI. Plural texts are
// looked up by their singular form and hold one string per CLDR plural
// category. `{name}` placeholders are filled from the params object.
// N_() marks a text in a static table for translation without translating it.
function N_(text) {
  return text;
}

const LANGUAGE_ALIASES = {
  no: "nb", nn: "nb", pt: "pt-BR", zh: "zh-Hans",
  "zh-cn": "zh-Hans", "zh-sg": "zh-Hans",
  "zh-tw": "zh-Hant", "zh-hk": "zh-Hant", "zh-mo": "zh-Hant",
};
const _languageCache = new Map();
const _pluralRules = new Map();

// Language key of TRANSLATIONS for this hass ("" = English / no dictionary).
function resolveLanguage(hass) {
  const raw = String(hass?.locale?.language || hass?.language || "en");
  const cached = _languageCache.get(raw);
  if (cached !== undefined) return cached;
  const lower = raw.toLowerCase().replace(/_/g, "-");
  const parts = lower.split("-");
  const candidates = [lower, LANGUAGE_ALIASES[lower], parts.slice(0, 2).join("-"),
    LANGUAGE_ALIASES[parts.slice(0, 2).join("-")], parts[0], LANGUAGE_ALIASES[parts[0]]];
  const keys = Object.keys(TRANSLATIONS);
  let found = "";
  for (const candidate of candidates) {
    const key = candidate && keys.find((k) => k.toLowerCase() === String(candidate).toLowerCase());
    if (key) { found = key; break; }
  }
  _languageCache.set(raw, found);
  return found;
}

function fillParams(text, params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

function translate(hass, key, params) {
  const lang = resolveLanguage(hass);
  const value = lang ? TRANSLATIONS[lang][key] : undefined;
  return fillParams(typeof value === "string" && value ? value : key, params);
}

// `one` is the English singular (the key), `other` the English plural.
function translatePlural(hass, one, other, count, params) {
  const lang = resolveLanguage(hass);
  let text = count === 1 ? one : other;
  const entry = lang ? TRANSLATIONS[lang][one] : undefined;
  if (entry && typeof entry === "object") {
    let rules = _pluralRules.get(lang);
    if (!rules) { rules = new Intl.PluralRules(lang); _pluralRules.set(lang, rules); }
    text = entry[rules.select(count)] || entry.other || text;
  }
  return fillParams(text, { count, ...params });
}

// Lazily-instantiated collator — `String.prototype.localeCompare` builds
// a fresh Intl.Collator on every call, which dominates sort cost for
// large entity lists.
let _labelCollator = null;
function _getLabelCollator() {
  if (!_labelCollator) {
    try {
      _labelCollator = new Intl.Collator(undefined, { sensitivity: "base" });
    } catch (_) {
      _labelCollator = { compare: (a, b) => (a < b ? -1 : a > b ? 1 : 0) };
    }
  }
  return _labelCollator;
}

function sortByLabel(values, getLabel) {
  const collator = _getLabelCollator();
  // Materialise labels once instead of calling getLabel twice per compare.
  const decorated = [];
  if (Array.isArray(values)) {
    for (let i = 0; i < values.length; i++) {
      decorated.push({ v: values[i], k: getLabel(values[i]) || "" });
    }
  } else {
    for (const v of values) decorated.push({ v, k: getLabel(v) || "" });
  }
  decorated.sort((a, b) => collator.compare(a.k, b.k));
  const out = new Array(decorated.length);
  for (let i = 0; i < decorated.length; i++) out[i] = decorated[i].v;
  return out;
}

function parseNumber(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

// Fresh copy of the built-in threshold table of a chip type (empty for types
// without one, such as custom chips). Temperature has one table per unit.
function defaultThresholds(type, unit) {
  const table = type === "temperature" && unit === "°F"
    ? DEFAULT_TEMPERATURE_THRESHOLDS_F
    : DEFAULT_THRESHOLDS[type];
  return (table || []).map((threshold) => ({ ...threshold }));
}

function sameThresholds(defaults, thresholds) {
  if (!Array.isArray(thresholds) || thresholds.length !== defaults.length) return false;
  return defaults.every((entry, index) => {
    const other = thresholds[index];
    return other && Number(other.value) === entry.value
      && (other.color || "") === (entry.color || "")
      && (other.icon || "") === (entry.icon || "");
  });
}

// True when a chip's table is exactly the built-in one. Without `unit` a
// temperature table counts as built-in in either unit; with `unit` only the
// table of that unit counts.
function thresholdsAreDefault(type, thresholds, unit) {
  if (type === "temperature" && !unit) {
    return sameThresholds(defaultThresholds(type, "°C"), thresholds)
      || sameThresholds(defaultThresholds(type, "°F"), thresholds);
  }
  return sameThresholds(defaultThresholds(type, unit), thresholds);
}

// Unit a temperature chip is shown in: the chip's own `temperature_unit` when
// set, otherwise Home Assistant's unit system, otherwise °C.
function getTemperatureDisplayUnit(hass, chip) {
  const own = chip?.temperature_unit;
  if (TEMPERATURE_UNITS.includes(own)) return own;
  return hass?.config?.unit_system?.temperature === "°F" ? "°F" : "°C";
}

// The threshold table to use for a chip. A temperature table that is still a
// built-in one follows the display unit; edited tables are used as they are
// (their values are read in the displayed unit).
function effectiveThresholds(chip, unit) {
  if (chip.type === "temperature" && thresholdsAreDefault("temperature", chip.thresholds)) {
    return defaultThresholds("temperature", unit);
  }
  return chip.thresholds;
}

function createDefaultChip(type) {
  const chip = {
    id: makeId(type),
    type,
    icon: CHIP_DEFINITIONS[type]?.icon || "mdi:circle",
    hidden_when_zero: false,
    use_custom_entities: true,
    entity_ids: [],
    thresholds: defaultThresholds(type),
    tap_action: { action: "more-info" },
    hold_action: { action: "none" },
    double_tap_action: { action: "none" },
  };
  if (type === "temperature") chip.temperature_unit = "auto";
  if (type === "custom") {
    Object.assign(chip, {
      name: "",
      mode: "numeric",        // "numeric" (aggregate a value) | "count" (count matches)
      aggregation: "avg",
      attribute: "",
      unit: "",
      decimals: 1,
      count_operator: "truthy",
      count_value: "",
    });
  }
  return chip;
}

function normalizeStyling(input) {
  const source = (input && typeof input === "object") ? input : {};
  const styling = {
    show_title: source.show_title !== false,
    show_icon: source.show_icon !== false,
    title_color: typeof source.title_color === "string" ? source.title_color : "",
    icon_color: typeof source.icon_color === "string" ? source.icon_color : "",
  };
  for (const key of STYLING_NUMERIC_KEYS) {
    styling[key] = parseNumber(source[key]);
  }
  return styling;
}

const ENTITY_ACTIONS = ["more-info", "toggle"];

// Actions are stored in Home Assistant's own action format. Older versions
// of this card stored `call-service` with `service`, `service_data` and
// `entity_id`; convert those so the native action editor and HA's action
// handler understand them.
function normalizeAction(action) {
  if (!action || typeof action !== "object") return action;
  const next = { ...action };
  if (next.action === "call-service") next.action = "perform-action";
  if (next.service !== undefined) {
    if (next.perform_action === undefined) next.perform_action = next.service;
    delete next.service;
  }
  if (next.service_data !== undefined) {
    if (next.data === undefined) next.data = next.service_data;
    delete next.service_data;
  }
  if (next.entity_id !== undefined) {
    if (ENTITY_ACTIONS.includes(next.action)) {
      if (next.entity === undefined) next.entity = next.entity_id;
    } else if (next.action === "perform-action" && !next.target) {
      next.target = { entity_id: next.entity_id };
    }
    delete next.entity_id;
  }
  return next;
}

function normalizeConfig(inputConfig) {
  const config = clone(inputConfig || {});
  if (config.type !== DEFAULT_CARD_TYPE) {
    config.type = DEFAULT_CARD_TYPE;
  }
  // Multi-area support: `areas` is the source of truth. Configs that
  // pre-date multi-area used a single string `area` field — migrate it.
  if (Array.isArray(config.areas)) {
    config.areas = unique(config.areas.filter((id) => typeof id === "string" && id));
  } else if (typeof config.area === "string" && config.area) {
    config.areas = [config.area];
  } else {
    config.areas = [];
  }
  // Keep `area` mirrored to the first selected area so any external
  // code that still reads it (and our own internal helpers) keeps working.
  config.area = config.areas[0] || "";
  config.title = config.title || "";
  config.icon = config.icon || "";
  config.icon_style = ["plain", "boxed"].includes(config.icon_style) ? config.icon_style : "plain";
  config.tap_action = config.tap_action && typeof config.tap_action === "object"
    ? normalizeAction(config.tap_action)
    : { action: "none" };
  config.hold_action = config.hold_action && typeof config.hold_action === "object"
    ? normalizeAction(config.hold_action)
    : { action: "none" };
  config.double_tap_action = config.double_tap_action && typeof config.double_tap_action === "object"
    ? normalizeAction(config.double_tap_action)
    : { action: "none" };
  config.chips = Array.isArray(config.chips) ? config.chips.map((chip) => ({
    ...createDefaultChip(chip.type || "lights"),
    ...chip,
    id: chip.id || makeId(chip.type || "chip"),
    use_light_color: chip.use_light_color === true,
    ...(chip.type === "temperature"
      ? { temperature_unit: TEMPERATURE_UNITS.includes(chip.temperature_unit) ? chip.temperature_unit : "auto" }
      : {}),
    ...(chip.type === "custom" ? { use_custom_entities: true } : {}),
    entity_ids: unique(chip.entity_ids || []),
    thresholds: (Array.isArray(chip.thresholds) && chip.thresholds.length
      ? chip.thresholds.map((threshold) => ({
          value: parseNumber(threshold.value) ?? 0,
          color: threshold.color || "#43b581",
          icon: typeof threshold.icon === "string" ? threshold.icon : "",
        }))
      : defaultThresholds(chip.type)
    ).sort((a, b) => a.value - b.value),
    tap_action: normalizeAction(chip.tap_action) || { action: "more-info" },
    hold_action: normalizeAction(chip.hold_action) || { action: "none" },
    double_tap_action: normalizeAction(chip.double_tap_action) || { action: "none" },
  })) : [];
  config.activity_indicators = Array.isArray(config.activity_indicators)
    ? config.activity_indicators.map((indicator) => normalizeIndicator(indicator))
    : [];
  config.styling = normalizeStyling(config.styling);
  return config;
}

function fetchRegistryData(hass) {
  return Promise.all([
    hass.callWS({ type: "config/area_registry/list" }),
    hass.callWS({ type: "config/device_registry/list" }),
    hass.callWS({ type: "config/entity_registry/list" }),
  ]).then(([areas, devices, entities]) => ({ areas, devices, entities }));
}

async function ensureRegistry(hass) {
  if (!hass || !hass.callWS) {
    return { areas: [], devices: [], entities: [] };
  }
  if (registryCache.data) {
    return registryCache.data;
  }
  if (registryCache.promise) {
    return registryCache.promise;
  }
  registryCache.promise = fetchRegistryData(hass)
    .then((data) => {
      registryCache.data = data;
      return data;
    })
    .catch((error) => {
      console.error("advanced-area-card: failed to load registry", error);
      // Not cached: callers see `failed` and retry later instead of being
      // stuck with an empty registry until the page is reloaded.
      return { areas: [], devices: [], entities: [], failed: true };
    })
    .finally(() => {
      registryCache.promise = null;
    });
  return registryCache.promise;
}

// ─────────────────────────────────────────────────────────────────────────
// Registry freshness: one shared subscription for all card / editor
// instances. Subscribes while at least one instance is attached, reloads the
// registry (debounced) when areas, devices or entities change, and tells the
// instances only when the data actually differs.
// ─────────────────────────────────────────────────────────────────────────
const REGISTRY_EVENTS = ["area_registry_updated", "device_registry_updated", "entity_registry_updated"];
const REGISTRY_REFRESH_DELAY_MS = 1000;
const registryWatch = {
  listeners: new Set(),
  hass: null,
  subscribing: false,
  unsubscribe: null,
  timer: null,
};

function scheduleRegistryRefresh() {
  clearTimeout(registryWatch.timer);
  registryWatch.timer = setTimeout(refreshRegistry, REGISTRY_REFRESH_DELAY_MS);
}

async function refreshRegistry() {
  registryWatch.timer = null;
  const hass = registryWatch.hass;
  if (!hass?.callWS || registryWatch.listeners.size === 0) return;
  let next;
  try {
    next = await fetchRegistryData(hass);
  } catch (error) {
    // Keep the data we have; the next change event tries again.
    console.warn("advanced-area-card: failed to refresh registry", error);
    return;
  }
  if (registryWatch.listeners.size === 0) return;
  const prev = registryCache.data;
  if (prev && JSON.stringify(prev) === JSON.stringify(next)) return;
  registryCache.data = next;
  for (const listener of [...registryWatch.listeners]) listener(next);
}

function startRegistryWatch(hass) {
  const connection = hass?.connection;
  if (!connection || typeof connection.subscribeEvents !== "function") return;
  registryWatch.subscribing = true;
  Promise.allSettled(REGISTRY_EVENTS.map((type) => connection.subscribeEvents(scheduleRegistryRefresh, type)))
    .then((results) => {
      registryWatch.subscribing = false;
      const unsubs = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
      const release = () => {
        for (const unsub of unsubs) {
          try { Promise.resolve(unsub()).catch(() => {}); } catch (_error) { /* connection already closed */ }
        }
        if (typeof connection.removeEventListener === "function") {
          connection.removeEventListener("ready", scheduleRegistryRefresh);
        }
      };
      if (registryWatch.listeners.size === 0) {
        release();
        return;
      }
      // After a websocket reconnect, events may have been missed: reload.
      if (typeof connection.addEventListener === "function") {
        connection.addEventListener("ready", scheduleRegistryRefresh);
      }
      registryWatch.unsubscribe = release;
    });
}

function stopRegistryWatch() {
  clearTimeout(registryWatch.timer);
  registryWatch.timer = null;
  if (registryWatch.unsubscribe) {
    registryWatch.unsubscribe();
    registryWatch.unsubscribe = null;
  }
}

// Returns a function that stops watching. Safe to call more than once.
function watchRegistry(hass, listener) {
  registryWatch.listeners.add(listener);
  registryWatch.hass = hass;
  if (!registryWatch.unsubscribe && !registryWatch.subscribing) startRegistryWatch(hass);
  return () => {
    registryWatch.listeners.delete(listener);
    if (registryWatch.listeners.size === 0) stopRegistryWatch();
  };
}

function getAreaName(area) {
  return area?.name || area?.normalized_name || area?.area_id || "Area";
}

function getAreaMeta(registry, areaId) {
  ensureRegistryMaps(registry);
  return registryMaps.areaById?.get(areaId) || null;
}

// Aggregate entity IDs across multiple areas. Uses the pre-built
// entityToArea map so it's a single pass over hass.states with O(1)
// lookups instead of O(entities × registry) scans.
function getAreasEntityIds(hass, registry, areaIds) {
  if (!Array.isArray(areaIds) || areaIds.length === 0) return [];
  ensureRegistryMaps(registry);
  const map = registryMaps.entityToArea;
  if (!map) return [];
  const wanted = areaIds.length === 1 ? null : new Set(areaIds);
  const singleId = areaIds.length === 1 ? areaIds[0] : null;
  const result = [];
  for (const entityId in hass.states) {
    const areaId = map.get(entityId);
    if (!areaId) continue;
    if (singleId ? areaId === singleId : wanted.has(areaId)) {
      result.push(entityId);
    }
  }
  return result;
}

function getConfigAreaIds(config) {
  if (!config) return [];
  if (Array.isArray(config.areas) && config.areas.length) return config.areas;
  if (typeof config.area === "string" && config.area) return [config.area];
  return [];
}

function getDomain(entityId) {
  return String(entityId || "").split(".")[0];
}

function getFriendlyName(stateObj, entityId) {
  return stateObj?.attributes?.friendly_name || entityId;
}

function getEntityLabel(hass, entityId) {
  return getFriendlyName(hass.states[entityId], entityId);
}

function getUnit(stateObj) {
  return stateObj?.attributes?.unit_of_measurement || "";
}

function isTemperatureEntity(stateObj, entityId) {
  const domain = getDomain(entityId);
  const deviceClass = stateObj?.attributes?.device_class;
  const unit = getUnit(stateObj);
  if (domain === "climate" && parseNumber(stateObj?.attributes?.current_temperature) !== null) {
    return true;
  }
  return deviceClass === "temperature" || ["°C", "°F", "K"].includes(unit);
}

function isHumidityEntity(stateObj, entityId) {
  const domain = getDomain(entityId);
  const deviceClass = stateObj?.attributes?.device_class;
  const unit = getUnit(stateObj);
  if (domain === "climate" && parseNumber(stateObj?.attributes?.current_humidity) !== null) {
    return true;
  }
  return deviceClass === "humidity" || unit === "%";
}

function isLuxEntity(stateObj) {
  const deviceClass = stateObj?.attributes?.device_class;
  const unit = getUnit(stateObj).toLowerCase();
  return deviceClass === "illuminance" || unit === "lx" || unit === "lux";
}

function getTemperatureValue(hass, stateObj, entityId) {
  const domain = getDomain(entityId);
  if (domain === "climate") {
    const numeric = parseNumber(stateObj?.attributes?.current_temperature);
    if (numeric === null) {
      return null;
    }
    return {
      value: numeric,
      unit: hass?.config?.unit_system?.temperature || "°C",
    };
  }
  const numeric = parseNumber(stateObj?.state);
  if (numeric === null) {
    return null;
  }
  return {
    value: numeric,
    unit: getUnit(stateObj) || hass?.config?.unit_system?.temperature || "°C",
  };
}

function convertTemperature(value, fromUnit, toUnit) {
  if (!Number.isFinite(value) || !fromUnit || !toUnit || fromUnit === toUnit) {
    return value;
  }
  if (fromUnit === "°F" && toUnit === "°C") {
    return (value - 32) * (5 / 9);
  }
  if (fromUnit === "°C" && toUnit === "°F") {
    return value * (9 / 5) + 32;
  }
  if (fromUnit === "K" && toUnit === "°C") {
    return value - 273.15;
  }
  if (fromUnit === "°C" && toUnit === "K") {
    return value + 273.15;
  }
  if (fromUnit === "K" && toUnit === "°F") {
    return (value - 273.15) * (9 / 5) + 32;
  }
  if (fromUnit === "°F" && toUnit === "K") {
    return (value - 32) * (5 / 9) + 273.15;
  }
  return value;
}

function getHumidityValue(stateObj, entityId) {
  const domain = getDomain(entityId);
  if (domain === "climate") {
    return parseNumber(stateObj?.attributes?.current_humidity);
  }
  return parseNumber(stateObj?.state);
}

function getLuxValue(stateObj) {
  return parseNumber(stateObj?.state);
}

function average(values) {
  if (!values.length) {
    return null;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function roundValue(value, digits = 1) {
  if (!Number.isFinite(value)) {
    return null;
  }
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

// Returns the winning threshold entry (with original `icon` field preserved)
// so the caller can use its icon override. Thresholds are pre-sorted by
// normalizeConfig, so this is a simple linear scan with zero allocations.
function resolveThresholdEntry(value, thresholds) {
  if (!thresholds || !thresholds.length || value === null || value === undefined) {
    return null;
  }
  let winner = thresholds[0];
  for (let i = 1; i < thresholds.length; i++) {
    if (value >= thresholds[i].value) {
      winner = thresholds[i];
    } else {
      break; // pre-sorted: no later entry can match
    }
  }
  return winner;
}

function formatNumber(value, digits = 0) {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

// `cachedAreaEntityIds` is an optional pre-computed list of entities for the
// configured areas. When provided, skips the (relatively expensive) call to
// getAreasEntityIds. buildCardModel passes it so the list is computed once
// for all chips instead of once per chip.
// Whether an entity can be shown by a chip of this type.
function chipEntityMatchesType(type, entityId, stateObj) {
  switch (type) {
    case "lights":
      return getDomain(entityId) === "light";
    case "music":
      return getDomain(entityId) === "media_player";
    case "temperature":
      return isTemperatureEntity(stateObj, entityId);
    case "humidity":
      return isHumidityEntity(stateObj, entityId);
    case "lux":
      return isLuxEntity(stateObj, entityId);
    case "custom":
      return true;
    default:
      return false;
  }
}

function pickChipEntityIds(hass, registry, areaIds, chip, cachedAreaEntityIds) {
  const areaEntityIds = cachedAreaEntityIds || getAreasEntityIds(hass, registry, areaIds);
  const candidates = (chip.use_custom_entities || chip.type === "custom") ? (chip.entity_ids || []) : areaEntityIds;
  return unique(candidates).filter((entityId) => {
    const stateObj = hass.states[entityId];
    if (!stateObj) {
      return false;
    }
    return chipEntityMatchesType(chip.type, entityId, stateObj);
  });
}

// Averages the rgb_color attribute of all "on" lights into a single
// representative color string. Returns null when no lights report a
// color — the caller should fall back to the default/custom color.
// This is very cheap: just a few additions across a handful of entities.
function averageLightColor(hass, entityIds) {
  let r = 0, g = 0, b = 0, count = 0;
  for (let i = 0; i < entityIds.length; i++) {
    const stateObj = hass.states[entityIds[i]];
    if (!stateObj || stateObj.state !== "on") continue;
    const rgb = stateObj.attributes?.rgb_color;
    if (Array.isArray(rgb) && rgb.length >= 3) {
      r += rgb[0];
      g += rgb[1];
      b += rgb[2];
      count++;
    }
  }
  if (count === 0) return null;
  return `rgb(${Math.round(r / count)},${Math.round(g / count)},${Math.round(b / count)})`;
}

// "5 lx", "21.5°C", "42%": symbols attach directly, words get a space.
function formatChipUnit(unit) {
  if (!unit) return "";
  return /^[%°]/.test(unit) ? unit : ` ${unit}`;
}

function buildCustomChipModel(hass, chip, base, entityIds, definition) {
  // Up to `decimals` fraction digits; trailing zeros are dropped (900, not 900.0).
  const decimals = Math.min(4, Math.max(0, Math.round(parseNumber(chip.decimals) ?? 1)));
  const readRaw = (stateObj) => (chip.attribute ? getAttrPath(stateObj, chip.attribute) : stateObj.state);
  const unitOverride = typeof chip.unit === "string" ? chip.unit.trim() : "";

  if (chip.mode === "count") {
    const operator = chip.count_operator || "truthy";
    const numericOperator = CUSTOM_CHIP_NUMERIC_OPERATORS.includes(operator);
    const expected = numericOperator ? parseNumber(chip.count_value) : chip.count_value;
    let count = 0;
    for (const entityId of entityIds) {
      const stateObj = hass.states[entityId];
      if (stateObj && applyOperator(operator, readRaw(stateObj), expected)) count++;
    }
    const active = count > 0;
    return {
      ...base,
      text: `${formatNumber(count, 0)}${formatChipUnit(unitOverride)}`,
      visible: !(chip.hidden_when_zero && count === 0),
      color: active ? (chip.active_color || definition.activeColor || "#43b581") : base.mutedColor,
      active,
    };
  }

  const values = [];
  let entityUnit = "";
  for (const entityId of entityIds) {
    const stateObj = hass.states[entityId];
    if (!stateObj) continue;
    const numeric = parseNumber(readRaw(stateObj));
    if (numeric === null) continue;
    values.push(numeric);
    if (!entityUnit && !chip.attribute) entityUnit = stateObj.attributes?.unit_of_measurement || "";
  }
  const aggregation = CUSTOM_CHIP_AGGREGATIONS.includes(chip.aggregation) ? chip.aggregation : "avg";
  const value = roundValue(reduceNumeric(values, aggregation), decimals);
  const match = value === null ? null : resolveThresholdEntry(value, chip.thresholds);
  const active = value !== null;
  return {
    ...base,
    icon: match?.icon || base.icon,
    text: value === null
      ? "--"
      : `${new Intl.NumberFormat(undefined, { maximumFractionDigits: decimals }).format(value)}${formatChipUnit(unitOverride || entityUnit)}`,
    visible: !(chip.hidden_when_zero && (value || 0) === 0),
    color: active ? (match?.color || chip.active_color || definition.activeColor || "#43b581") : base.mutedColor,
    active,
  };
}

function buildChipModel(hass, registry, config, chip, cachedAreaEntityIds) {
  const definition = CHIP_DEFINITIONS[chip.type] || {};
  const entityIds = pickChipEntityIds(hass, registry, getConfigAreaIds(config), chip, cachedAreaEntityIds);
  const baseIcon = chip.icon || definition.icon || "mdi:circle";
  const base = {
    id: chip.id,
    type: chip.type,
    label: (chip.type === "custom" && chip.name) || (definition.label ? translate(hass, definition.label) : chip.type),
    icon: baseIcon,
    text: "--",
    visible: true,
    color: chip.active_color || definition.activeColor || "#ffffff",
    mutedColor: chip.inactive_color || definition.inactiveColor || "rgba(255,255,255,0.38)",
    entityIds,
    tap_action: chip.tap_action,
    hold_action: chip.hold_action,
    double_tap_action: chip.double_tap_action,
    active: true,
  };

  if (chip.type === "custom") {
    return buildCustomChipModel(hass, chip, base, entityIds, definition);
  }

  if (chip.type === "lights") {
    const onCount = entityIds.filter((entityId) => hass.states[entityId]?.state === "on").length;
    const active = onCount > 0;
    let color;
    if (!active) {
      color = base.mutedColor;
    } else if (chip.use_light_color) {
      // Average the actual light colors; fall back to custom or default.
      color = averageLightColor(hass, entityIds) || chip.active_color || definition.activeColor || "#f5c542";
    } else {
      color = chip.active_color || definition.activeColor || "#f5c542";
    }
    return {
      ...base,
      text: formatNumber(onCount, 0),
      visible: !(chip.hidden_when_zero && onCount === 0),
      color,
      active,
    };
  }

  if (chip.type === "music") {
    const activeCount = entityIds.filter((entityId) => {
      const state = hass.states[entityId]?.state;
      return ["playing", "buffering", "on"].includes(state);
    }).length;
    const active = activeCount > 0;
    return {
      ...base,
      text: formatNumber(activeCount, 0),
      visible: !(chip.hidden_when_zero && activeCount === 0),
      color: active ? (chip.active_color || definition.activeColor || "#43b581") : base.mutedColor,
      active,
    };
  }

  if (chip.type === "temperature") {
    const readings = entityIds
      .map((entityId) => getTemperatureValue(hass, hass.states[entityId], entityId))
      .filter(Boolean);
    const targetUnit = getTemperatureDisplayUnit(hass, chip);
    const values = readings.map((item) => convertTemperature(item.value, item.unit, targetUnit));
    const averageValue = roundValue(average(values), 1);
    const match = resolveThresholdEntry(averageValue, effectiveThresholds(chip, targetUnit));
    return {
      ...base,
      icon: match?.icon || baseIcon,
      text: averageValue === null ? "--" : `${formatNumber(averageValue, 1)}${targetUnit}`,
      color: match?.color || "#43b581",
      active: averageValue !== null,
    };
  }

  if (chip.type === "humidity") {
    const values = entityIds
      .map((entityId) => getHumidityValue(hass.states[entityId], entityId))
      .filter((value) => value !== null);
    const averageValue = roundValue(average(values), 0);
    const match = resolveThresholdEntry(averageValue, chip.thresholds);
    return {
      ...base,
      icon: match?.icon || baseIcon,
      text: averageValue === null ? "--" : `${formatNumber(averageValue, 0)}%`,
      color: match?.color || "#43b581",
      active: averageValue !== null,
    };
  }

  if (chip.type === "lux") {
    const values = entityIds
      .map((entityId) => getLuxValue(hass.states[entityId]))
      .filter((value) => value !== null);
    const averageValue = roundValue(average(values), 0);
    const active = (averageValue || 0) > 0;
    const match = active ? resolveThresholdEntry(averageValue, chip.thresholds) : null;
    return {
      ...base,
      icon: match?.icon || baseIcon,
      text: averageValue === null ? "--" : `${formatNumber(averageValue, 0)} lx`,
      visible: !(chip.hidden_when_zero && (averageValue || 0) === 0),
      color: active ? (match?.color || "#43b581") : base.mutedColor,
      active,
    };
  }

  return base;
}

function entityLooksLikeDoor(entityId, stateObj) {
  const deviceClass = stateObj?.attributes?.device_class;
  if (["door", "garage_door", "opening"].includes(deviceClass)) {
    return true;
  }
  return /(door|garage)/i.test(entityId || "");
}

function entityLooksLikeWindow(entityId, stateObj) {
  const deviceClass = stateObj?.attributes?.device_class;
  if (deviceClass === "window") {
    return true;
  }
  return /window/i.test(entityId || "");
}

// ─────────────────────────────────────────────────────────────────────────
// Rule-based activity indicator engine
// ─────────────────────────────────────────────────────────────────────────
//
// Indicators are driven by a small tree of rule nodes:
//   { type: "state",   entity_id, attribute?, aggregation, operator, value }
//   { type: "numeric", entity_id, attribute?, aggregation, operator, value }
//   { type: "time",    after?: "HH:MM", before?: "HH:MM" }
//   { type: "and",     rules: [...] }
//   { type: "or",      rules: [...] }
//   { type: "not",     rule:  {...} }
//
// An indicator shows when its `when` rule is true AND every `and_if` rule
// is true. The optional `for_duration` on the indicator (seconds) delays
// activation until the combined result has held long enough.
//

// Truthy values used when a rule's value is boolean-ish (e.g. "on"/"off").
const RULE_TRUTHY = new Set(["on", "open", "opening", "home", "detected", "true", "active", "playing"]);

function toEntityList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter((id) => typeof id === "string" && id);
  return typeof value === "string" && value ? [value] : [];
}

function parseHHMM(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

// Reads an attribute from a state object via a dotted path, e.g.
// "hvac_action" or "light.brightness". Returns undefined if anything
// along the path is missing.
function getAttrPath(stateObj, path) {
  if (!stateObj || !path) return undefined;
  const parts = String(path).split(".");
  let cursor = stateObj.attributes;
  for (const part of parts) {
    if (cursor == null) return undefined;
    cursor = cursor[part];
  }
  return cursor;
}

function coerceForCompare(value) {
  // Match HA-style booleans so "on" == true works intuitively.
  if (value === true) return "on";
  if (value === false) return "off";
  return value;
}

function applyOperator(operator, left, right) {
  const op = operator || "eq";
  left = coerceForCompare(left);
  switch (op) {
    case "eq":
      // Loose comparison so "5" == 5 and "on" == "on" both work.
      return left == right;
    case "ne":
      return left != right;
    case "gt": return Number(left) > Number(right);
    case "gte": return Number(left) >= Number(right);
    case "lt": return Number(left) < Number(right);
    case "lte": return Number(left) <= Number(right);
    case "in": {
      const list = Array.isArray(right) ? right : String(right || "").split(",").map((x) => x.trim());
      return list.includes(String(left));
    }
    case "not_in": {
      const list = Array.isArray(right) ? right : String(right || "").split(",").map((x) => x.trim());
      return !list.includes(String(left));
    }
    case "contains":
      return String(left).toLowerCase().includes(String(right).toLowerCase());
    case "matches":
      try { return new RegExp(String(right)).test(String(left)); }
      catch (_e) { return false; }
    case "truthy":
      if (left === null || left === undefined) return false;
      if (typeof left === "number") return left !== 0;
      if (typeof left === "boolean") return left;
      return RULE_TRUTHY.has(String(left).toLowerCase());
    case "falsy":
      if (left === null || left === undefined) return true;
      if (typeof left === "number") return left === 0;
      if (typeof left === "boolean") return !left;
      return !RULE_TRUTHY.has(String(left).toLowerCase());
    default:
      return false;
  }
}

function reduceNumeric(values, aggregation) {
  if (!values.length) return null;
  switch (aggregation) {
    case "sum": return values.reduce((a, b) => a + b, 0);
    case "avg": return values.reduce((a, b) => a + b, 0) / values.length;
    case "min": return Math.min(...values);
    case "max": return Math.max(...values);
    case "count": return values.length;
    case "first": return values[0];
    default: return null;
  }
}

function evaluateStateRule(rule, hass) {
  const entityIds = toEntityList(rule.entity_id);
  if (!entityIds.length) return false;
  const operator = rule.operator || "eq";
  const value = rule.value;
  const results = [];
  for (const id of entityIds) {
    const stateObj = hass?.states?.[id];
    if (!stateObj) { results.push(false); continue; }
    const raw = rule.attribute
      ? getAttrPath(stateObj, rule.attribute)
      : stateObj.state;
    results.push(applyOperator(operator, raw, value));
  }
  const agg = rule.aggregation || "any";
  if (agg === "all") return results.every(Boolean);
  if (agg === "none") return !results.some(Boolean);
  return results.some(Boolean);
}

function evaluateNumericRule(rule, hass) {
  const entityIds = toEntityList(rule.entity_id);
  if (!entityIds.length) return false;
  const raws = [];
  for (const id of entityIds) {
    const stateObj = hass?.states?.[id];
    if (!stateObj) continue;
    const raw = rule.attribute
      ? getAttrPath(stateObj, rule.attribute)
      : stateObj.state;
    const numeric = parseNumber(raw);
    if (numeric !== null) raws.push(numeric);
  }
  const agg = rule.aggregation || "any";
  const operator = rule.operator || "gt";
  const threshold = parseNumber(rule.value) ?? rule.value;
  // Per-entity comparisons (any / all / none).
  if (agg === "any" || agg === "all" || agg === "none") {
    if (!raws.length) return agg === "none";
    const matches = raws.map((v) => applyOperator(operator, v, threshold));
    if (agg === "all") return matches.every(Boolean);
    if (agg === "none") return !matches.some(Boolean);
    return matches.some(Boolean);
  }
  // Aggregate-first comparisons (sum / avg / min / max / count).
  const aggregated = reduceNumeric(raws, agg);
  if (aggregated === null) return false;
  return applyOperator(operator, aggregated, threshold);
}

function evaluateTimeRule(rule, ctx) {
  const now = ctx?.now instanceof Date ? ctx.now : new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const after = parseHHMM(rule.after);
  const before = parseHHMM(rule.before);
  if (after === null && before === null) return true;
  if (after !== null && before !== null) {
    // Overnight windows wrap (e.g. after 23:00 AND before 07:00).
    if (after <= before) return mins >= after && mins < before;
    return mins >= after || mins < before;
  }
  if (after !== null) return mins >= after;
  return mins < before;
}

function evaluateRule(rule, hass, ctx) {
  if (!rule || typeof rule !== "object") return false;
  switch (rule.type) {
    case "state": return evaluateStateRule(rule, hass);
    case "numeric": return evaluateNumericRule(rule, hass);
    case "time": return evaluateTimeRule(rule, ctx);
    case "and": return Array.isArray(rule.rules) && rule.rules.every((r) => evaluateRule(r, hass, ctx));
    case "or": return Array.isArray(rule.rules) && rule.rules.some((r) => evaluateRule(r, hass, ctx));
    case "not": return !evaluateRule(rule.rule, hass, ctx);
    default: return false;
  }
}

// Raw truth of an indicator *before* `for_duration` delay is applied.
function evaluateIndicatorRaw(indicator, hass, ctx) {
  if (!indicator || !indicator.when) return false;
  if (!evaluateRule(indicator.when, hass, ctx)) return false;
  const conditions = Array.isArray(indicator.and_if) ? indicator.and_if : [];
  for (const condition of conditions) {
    if (!evaluateRule(condition, hass, ctx)) return false;
  }
  return true;
}

// Walks an indicator's `when` rule collecting the { id, attr } pairs used
// to resolve the representative value. Extracted so the card can cache
// the result on config change instead of re-walking on every render.
function collectIndicatorRepCandidates(indicator) {
  const bucket = [];
  const walk = (rule) => {
    if (!rule) return;
    if (rule.type === "numeric" || rule.type === "state") {
      for (const id of toEntityList(rule.entity_id)) bucket.push({ id, attr: rule.attribute });
    } else if (rule.type === "and" || rule.type === "or") {
      (rule.rules || []).forEach(walk);
    } else if (rule.type === "not") {
      walk(rule.rule);
    }
  };
  walk(indicator?.when);
  return bucket;
}

// Resolves the "representative" numeric value of an indicator for use in
// display_overrides matching, tooltips and badges. Uses the first
// numeric-typed entity from the `when` rule. Accepts an optional
// precomputed candidate list to skip the rule-tree walk on the hot path.
function getIndicatorRepresentativeValue(indicator, hass, candidates) {
  const bucket = candidates || collectIndicatorRepCandidates(indicator);
  for (const { id, attr } of bucket) {
    const stateObj = hass?.states?.[id];
    if (!stateObj) continue;
    const raw = attr ? getAttrPath(stateObj, attr) : stateObj.state;
    const numeric = parseNumber(raw);
    if (numeric !== null) return { value: numeric, raw, stateObj, entityId: id };
  }
  // No numeric — fall back to first entity's raw state.
  if (bucket.length) {
    const first = bucket[0];
    const stateObj = hass?.states?.[first.id];
    if (stateObj) {
      const raw = first.attr ? getAttrPath(stateObj, first.attr) : stateObj.state;
      return { value: null, raw, stateObj, entityId: first.id };
    }
  }
  return { value: null, raw: null, stateObj: null, entityId: null };
}

// Finds the first matching display_overrides entry. Each entry carries a
// match condition and optional display property overrides. When an entry
// specifies its own entity_id (and optional attribute), the test reads
// that entity's value instead of the representative. First match wins.
function pickDisplayOverride(overrides, representative, hass) {
  if (!Array.isArray(overrides) || !overrides.length) return null;
  const { value: repNumeric, raw: repRaw } = representative || {};
  for (const entry of overrides) {
    if (!entry || !entry.match) continue;
    const operator = entry.match.operator || "gt";
    const threshold = entry.match.value;
    let numeric = repNumeric;
    let raw = repRaw;
    if (entry.match.entity_id && hass?.states) {
      const stateObj = hass.states[entry.match.entity_id];
      if (!stateObj) continue;
      raw = entry.match.attribute
        ? getAttrPath(stateObj, entry.match.attribute)
        : stateObj.state;
      numeric = parseNumber(raw);
    }
    const isNumericOp = NUMERIC_OPS.has(operator);
    const left = isNumericOp ? numeric : raw;
    if (left === null || left === undefined) continue;
    if (applyOperator(operator, left, threshold)) return entry;
  }
  return null;
}

// Walks every rule tree on an indicator collecting referenced entity ids.
function collectRuleEntityIds(rule, out) {
  if (!rule || typeof rule !== "object") return;
  if (rule.type === "state" || rule.type === "numeric") {
    for (const id of toEntityList(rule.entity_id)) out.add(id);
    return;
  }
  if (rule.type === "and" || rule.type === "or") {
    (rule.rules || []).forEach((r) => collectRuleEntityIds(r, out));
    return;
  }
  if (rule.type === "not") {
    collectRuleEntityIds(rule.rule, out);
  }
}

function collectIndicatorEntityIds(indicator) {
  const out = new Set();
  if (indicator) {
    collectRuleEntityIds(indicator.when, out);
    (indicator.and_if || []).forEach((r) => collectRuleEntityIds(r, out));
  }
  return out;
}

function ruleHasTime(rule) {
  if (!rule || typeof rule !== "object") return false;
  if (rule.type === "time") return true;
  if (rule.type === "and" || rule.type === "or") return (rule.rules || []).some(ruleHasTime);
  if (rule.type === "not") return ruleHasTime(rule.rule);
  return false;
}

function indicatorHasTime(indicator) {
  if (!indicator) return false;
  if (ruleHasTime(indicator.when)) return true;
  return (indicator.and_if || []).some(ruleHasTime);
}

// Smart defaults: given a freshly-picked entity, return a ready-to-use
// { when, display } pair. Re-used by the editor when adding a new
// indicator and by the migration when filling in a legacy record.
const BINARY_SENSOR_PRESETS = {
  motion:     { icon: "mdi:motion-sensor",  color: "#ff9800" },
  occupancy:  { icon: "mdi:motion-sensor",  color: "#ff9800" },
  presence:   { icon: "mdi:motion-sensor",  color: "#ff9800" },
  door:       { icon: "mdi:door-open",      color: "#f5c542" },
  garage_door:{ icon: "mdi:garage-open",    color: "#f5c542" },
  window:     { icon: "mdi:window-open",    color: "#f5c542" },
  opening:    { icon: "mdi:door-open",      color: "#f5c542" },
  moisture:   { icon: "mdi:water",          color: "#4fa3ff" },
  smoke:      { icon: "mdi:smoke",          color: "#ef5350" },
  gas:        { icon: "mdi:gas-cylinder",   color: "#ef5350" },
  co:         { icon: "mdi:alert",          color: "#ef5350" },
  safety:     { icon: "mdi:alert",          color: "#ef5350" },
  problem:    { icon: "mdi:alert",          color: "#ef5350" },
  sound:      { icon: "mdi:volume-high",    color: "#43b581" },
  vibration:  { icon: "mdi:vibrate",        color: "#ff9800" },
  plug:       { icon: "mdi:power-plug",     color: "#4fa3ff" },
  power:      { icon: "mdi:flash",          color: "#f5c542" },
  running:    { icon: "mdi:play-circle",    color: "#43b581" },
  tamper:     { icon: "mdi:shield-alert",   color: "#ef5350" },
  battery:    { icon: "mdi:battery-alert",  color: "#ef5350" },
  _default:   { icon: "mdi:checkbox-marked-circle", color: "#43b581" },
};

function _mkStateWhen(entityId, spec) {
  return {
    type: "state",
    entity_id: entityId ? [entityId] : [],
    attribute: spec.attribute || null,
    aggregation: spec.aggregation || "any",
    operator: spec.operator || "eq",
    value: spec.value,
    for: 0,
  };
}

function _mkNumericWhen(entityId, spec) {
  return {
    type: "numeric",
    entity_id: entityId ? [entityId] : [],
    attribute: spec.attribute || null,
    aggregation: spec.aggregation || "any",
    operator: spec.operator || "gt",
    value: spec.value,
    for: 0,
  };
}

function _mkDisplay(icon, color, overrides) {
  return {
    icon,
    color,
    display_overrides: [],
    size: null,
    icon_size: null,
    animation: (overrides && overrides.animation) || "none",
    animation_speed: (overrides && overrides.animation_speed) ?? 1,
    inactive: (overrides && overrides.inactive) || "hide",
    dim_opacity: 0.3,
    badge: null,
    tooltip: null,
  };
}

function getIndicatorDefaults(entityId, stateObj, hass) {
  const domain = getDomain(entityId);
  const deviceClass = stateObj?.attributes?.device_class;
  const nameLower = String(entityId || "").toLowerCase();

  if (domain === "binary_sensor") {
    const preset = BINARY_SENSOR_PRESETS[deviceClass] || null;
    // device_class missing? Fall back to entity-id pattern scan.
    if (!preset) {
      if (/motion|presence|occupancy/.test(nameLower)) return getIndicatorDefaults(entityId, { attributes: { device_class: "motion" } });
      if (/window/.test(nameLower)) return getIndicatorDefaults(entityId, { attributes: { device_class: "window" } });
      if (/door|garage/.test(nameLower)) return getIndicatorDefaults(entityId, { attributes: { device_class: "door" } });
      if (/smoke/.test(nameLower)) return getIndicatorDefaults(entityId, { attributes: { device_class: "smoke" } });
      if (/moisture|leak|water/.test(nameLower)) return getIndicatorDefaults(entityId, { attributes: { device_class: "moisture" } });
    }
    const chosen = preset || BINARY_SENSOR_PRESETS._default;
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["on", "detected", "home", "open", "opening"] }),
      display: _mkDisplay(chosen.icon, chosen.color),
    };
  }

  if (domain === "light") {
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "on" }),
      display: _mkDisplay("mdi:lightbulb", "#f5c542"),
    };
  }
  if (domain === "switch" || domain === "input_boolean") {
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "on" }),
      display: _mkDisplay("mdi:toggle-switch", "#4fa3ff"),
    };
  }
  if (domain === "fan") {
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "on" }),
      display: _mkDisplay("mdi:fan", "#43b581", { animation: "spin", animation_speed: 1 }),
    };
  }
  if (domain === "media_player") {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["playing", "on", "paused"] }),
      display: _mkDisplay("mdi:speaker", "#43b581"),
    };
  }
  if (domain === "camera") {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["streaming", "recording"] }),
      display: _mkDisplay("mdi:cctv", "#4fa3ff"),
    };
  }
  if (domain === "vacuum") {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["cleaning", "returning"] }),
      display: _mkDisplay("mdi:robot-vacuum", "#4fa3ff"),
    };
  }
  if (domain === "cover") {
    const icon = /garage/.test(nameLower) ? "mdi:garage-open" : "mdi:window-open";
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "open" }),
      display: _mkDisplay(icon, "#f5c542"),
    };
  }
  if (domain === "weather") {
    // Weather is usually always-visible with state-based icon swapping.
    const display = _mkDisplay("mdi:weather-partly-cloudy", "#4fa3ff", { inactive: "show" });
    display.display_overrides = [
      { match: { operator: "eq", value: "sunny" },       icon: "mdi:weather-sunny" },
      { match: { operator: "eq", value: "clear-night" }, icon: "mdi:weather-night" },
      { match: { operator: "eq", value: "rainy" },       icon: "mdi:weather-rainy" },
      { match: { operator: "eq", value: "pouring" },     icon: "mdi:weather-pouring" },
      { match: { operator: "eq", value: "snowy" },       icon: "mdi:weather-snowy" },
      { match: { operator: "eq", value: "cloudy" },      icon: "mdi:weather-cloudy" },
      { match: { operator: "eq", value: "partlycloudy" },icon: "mdi:weather-partly-cloudy" },
      { match: { operator: "eq", value: "windy" },       icon: "mdi:weather-windy" },
      { match: { operator: "eq", value: "fog" },         icon: "mdi:weather-fog" },
    ];
    return {
      when: _mkStateWhen(entityId, { operator: "ne", value: "unavailable" }),
      display,
    };
  }
  if (domain === "climate") {
    const modes = stateObj?.attributes?.hvac_modes || [];
    if (modes.includes("heat")) {
      return {
        when: _mkStateWhen(entityId, { attribute: "hvac_action", operator: "eq", value: "heating" }),
        display: _mkDisplay("mdi:radiator", "#ef5350"),
      };
    }
    if (modes.includes("cool")) {
      return {
        when: _mkStateWhen(entityId, { attribute: "hvac_action", operator: "eq", value: "cooling" }),
        display: _mkDisplay("mdi:air-conditioner", "#4fa3ff"),
      };
    }
    return {
      when: _mkStateWhen(entityId, { operator: "ne", value: "off" }),
      display: _mkDisplay("mdi:thermostat", "#4fa3ff"),
    };
  }
  if (domain === "lock") {
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "unlocked" }),
      display: _mkDisplay("mdi:lock-open-variant", "#ef5350"),
    };
  }
  if (domain === "person" || domain === "device_tracker") {
    return {
      when: _mkStateWhen(entityId, { operator: "eq", value: "home" }),
      display: _mkDisplay("mdi:account", "#43b581"),
    };
  }
  if (domain === "sensor") {
    if (deviceClass === "temperature") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: getUnit(stateObj) === "°F" || (!getUnit(stateObj) && hass?.config?.unit_system?.temperature === "°F") ? 77 : 25 }),
        display: _mkDisplay("mdi:thermometer", "#ff9800"),
      };
    }
    if (deviceClass === "humidity") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 60 }),
        display: _mkDisplay("mdi:water-percent", "#4fa3ff"),
      };
    }
    if (deviceClass === "power" || deviceClass === "apparent_power") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 100 }),
        display: _mkDisplay("mdi:flash", "#f5c542"),
      };
    }
    if (deviceClass === "energy") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 0 }),
        display: _mkDisplay("mdi:lightning-bolt", "#f5c542"),
      };
    }
    if (deviceClass === "illuminance") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 1000 }),
        display: _mkDisplay("mdi:brightness-7", "#f5c542"),
      };
    }
    if (deviceClass === "moisture") {
      return {
        when: _mkNumericWhen(entityId, { operator: "lt", value: 60 }),
        display: _mkDisplay("mdi:water", "#4fa3ff"),
      };
    }
    if (deviceClass === "pressure") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 1015 }),
        display: _mkDisplay("mdi:gauge", "#4fa3ff"),
      };
    }
    if (deviceClass === "co2" || deviceClass === "carbon_dioxide") {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 1000 }),
        display: _mkDisplay("mdi:molecule-co2", "#ef5350"),
      };
    }
    // Generic sensor: numeric-or-state heuristic.
    if (parseNumber(stateObj?.state) !== null) {
      return {
        when: _mkNumericWhen(entityId, { operator: "gt", value: 0 }),
        display: _mkDisplay("mdi:gauge", "#43b581"),
      };
    }
    return {
      when: _mkStateWhen(entityId, { operator: "truthy" }),
      display: _mkDisplay("mdi:information-outline", "#43b581"),
    };
  }

  // Entity-id name fallbacks for anything we didn't recognize above.
  if (/motion|presence|occupancy/.test(nameLower)) {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["on", "detected", "home"] }),
      display: _mkDisplay("mdi:motion-sensor", "#ff9800"),
    };
  }
  if (/door|garage/.test(nameLower)) {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["on", "open", "opening"] }),
      display: _mkDisplay("mdi:door-open", "#f5c542"),
    };
  }
  if (/window/.test(nameLower)) {
    return {
      when: _mkStateWhen(entityId, { operator: "in", value: ["on", "open", "opening"] }),
      display: _mkDisplay("mdi:window-open", "#f5c542"),
    };
  }

  return {
    when: _mkStateWhen(entityId, { operator: "truthy" }),
    display: _mkDisplay("mdi:circle", "#43b581"),
  };
}

function normalizeRule(raw) {
  if (!raw || typeof raw !== "object") return null;
  const type = raw.type || "state";
  if (type === "and" || type === "or") {
    return {
      type,
      rules: Array.isArray(raw.rules) ? raw.rules.map(normalizeRule).filter(Boolean) : [],
    };
  }
  if (type === "not") {
    return { type: "not", rule: normalizeRule(raw.rule) };
  }
  if (type === "time") {
    return {
      type: "time",
      after: typeof raw.after === "string" ? raw.after : "",
      before: typeof raw.before === "string" ? raw.before : "",
    };
  }
  if (type === "numeric") {
    return {
      type: "numeric",
      entity_id: toEntityList(raw.entity_id),
      attribute: typeof raw.attribute === "string" && raw.attribute ? raw.attribute : null,
      aggregation: raw.aggregation || "any",
      operator: raw.operator || "gt",
      value: raw.value,
      for: parseNumber(raw.for) ?? 0,
    };
  }
  // Default to state rule.
  return {
    type: "state",
    entity_id: toEntityList(raw.entity_id),
    attribute: typeof raw.attribute === "string" && raw.attribute ? raw.attribute : null,
    aggregation: raw.aggregation || "any",
    operator: raw.operator || "eq",
    value: raw.value,
    for: parseNumber(raw.for) ?? 0,
  };
}

function normalizeDisplayOverrideMatch(m, defaultOp) {
  const out = { operator: m?.operator || defaultOp, value: m?.value };
  if (m?.entity_id) out.entity_id = m.entity_id;
  if (m?.attribute) out.attribute = m.attribute;
  if (m?.type) out.type = m.type;
  return out;
}

function normalizeDisplay(raw, fallback) {
  const source = (raw && typeof raw === "object") ? raw : {};
  const base = fallback || _mkDisplay("mdi:circle", "#43b581");
  const overrides = Array.isArray(source.display_overrides)
    ? source.display_overrides
        .filter((entry) => entry && entry.match)
        .map((entry) => {
          const o = { match: normalizeDisplayOverrideMatch(entry.match, "gt") };
          if (entry.icon) o.icon = entry.icon;
          if (entry.color) o.color = entry.color;
          if (entry.animation) o.animation = entry.animation;
          if (entry.animation_speed != null) o.animation_speed = entry.animation_speed;
          if (entry.size != null) o.size = entry.size;
          if (entry.icon_size != null) o.icon_size = entry.icon_size;
          if (entry.inactive) o.inactive = entry.inactive;
          if (entry.dim_opacity != null) o.dim_opacity = entry.dim_opacity;
          if (entry.tooltip) o.tooltip = entry.tooltip;
          if (entry.badge) o.badge = {
            text: typeof entry.badge.text === "string" ? entry.badge.text : "",
            color: typeof entry.badge.color === "string" ? entry.badge.color : "",
          };
          return o;
        })
    : [];
  const animation = ["none", "pulse", "spin", "blink", "bounce", "shake"].includes(source.animation)
    ? source.animation
    : base.animation;
  const inactive = ["hide", "dim", "show"].includes(source.inactive)
    ? source.inactive
    : base.inactive;
  const badge = source.badge && typeof source.badge === "object"
    ? {
        text: typeof source.badge.text === "string" ? source.badge.text : "",
        color: typeof source.badge.color === "string" ? source.badge.color : "",
      }
    : null;
  return {
    icon: typeof source.icon === "string" && source.icon ? source.icon : base.icon,
    color: typeof source.color === "string" ? source.color : base.color,
    display_overrides: overrides,
    size: parseNumber(source.size),
    icon_size: parseNumber(source.icon_size),
    animation,
    animation_speed: parseNumber(source.animation_speed) ?? base.animation_speed,
    inactive,
    dim_opacity: parseNumber(source.dim_opacity) ?? base.dim_opacity,
    badge,
    tooltip: typeof source.tooltip === "string" && source.tooltip ? source.tooltip : null,
  };
}

function normalizeIndicator(raw) {
  const source = (raw && typeof raw === "object") ? raw : {};
  const whenRule = normalizeRule(source.when) || _mkStateWhen("", { operator: "truthy" });
  const andIf = Array.isArray(source.and_if)
    ? source.and_if.map(normalizeRule).filter(Boolean)
    : [];
  const display = normalizeDisplay(source.display, null);
  return {
    id: source.id || makeId("indicator"),
    name: typeof source.name === "string" ? source.name : "",
    when: whenRule,
    and_if: andIf,
    display,
    tap_action: source.tap_action && typeof source.tap_action === "object"
      ? normalizeAction(source.tap_action)
      : { action: "more-info" },
    hold_action: source.hold_action && typeof source.hold_action === "object"
      ? normalizeAction(source.hold_action)
      : { action: "none" },
    double_tap_action: source.double_tap_action && typeof source.double_tap_action === "object"
      ? normalizeAction(source.double_tap_action)
      : { action: "none" },
    for_duration: parseNumber(source.for_duration) ?? 0,
    // Informational only — lets the editor show the "preset" that was used
    // to seed the indicator. Never read by the runtime.
    role: typeof source.role === "string" ? source.role : "",
    entity_id: typeof source.entity_id === "string" ? source.entity_id : "",
  };
}

function detectIndicatorRole(entityId, stateObj) {
  const domain = getDomain(entityId);
  const deviceClass = stateObj?.attributes?.device_class;

  if (deviceClass === "motion" || /motion|presence|occupancy/i.test(entityId || "")) {
    return "movement";
  }
  if (entityLooksLikeWindow(entityId, stateObj)) {
    return "window";
  }
  if (entityLooksLikeDoor(entityId, stateObj)) {
    return "door";
  }
  if (domain === "fan" || /fan/i.test(entityId || "")) {
    return "fan";
  }
  if (domain === "climate") {
    const hvacModes = stateObj?.attributes?.hvac_modes || [];
    if (hvacModes.includes("cool") && !hvacModes.includes("heat")) {
      return "cooling";
    }
    if (hvacModes.includes("heat")) {
      return "heating";
    }
  }
  if (/cool|airco|ac\b|air_condition/i.test(entityId || "")) {
    return "cooling";
  }
  if (/heat|heater|radiator|boiler/i.test(entityId || "")) {
    return "heating";
  }
  return "";
}

// Interprets simple template placeholders in tooltip / badge strings.
// Supported tokens (no eval, just text substitution):
//   {{entity}}  → first entity_id referenced by the `when` rule
//   {{state}}   → raw state of that entity
//   {{value}}   → numeric representative value, if any
//   {{attr.X}}  → attributes.X of that entity
function renderIndicatorTemplate(template, representative) {
  if (!template || typeof template !== "string") return "";
  return template.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
    if (key === "entity") return representative.entityId || "";
    if (key === "state") return representative.raw == null ? "" : String(representative.raw);
    if (key === "value") return representative.value == null ? "" : String(representative.value);
    if (key.startsWith("attr.")) {
      const path = key.slice(5);
      const v = getAttrPath(representative.stateObj, path);
      return v == null ? "" : String(v);
    }
    return "";
  });
}

function buildIndicatorModel(hass, config, indicator, ctx) {
  const display = indicator.display || normalizeDisplay(null, null);
  // Prefer the cached eval populated by `_refreshTrueSince`: it was just
  // computed seconds ago against the same hass snapshot, so re-running
  // `evaluateIndicatorRaw` + the rep-value walk here would be pure waste.
  const cached = ctx?.indicatorEval?.get(indicator.id);
  const repCandidates = ctx?.indicatorRepCandidates?.get(indicator.id);
  const representative = cached?.representative
    || getIndicatorRepresentativeValue(indicator, hass, repCandidates);
  const rawActive = cached
    ? cached.raw
    : evaluateIndicatorRaw(indicator, hass, ctx);
  // Apply `for_duration` gate using the card-level trueSince map.
  const duration = parseNumber(indicator.for_duration) ?? 0;
  let active = rawActive;
  if (rawActive && duration > 0 && ctx?.trueSince) {
    const since = ctx.trueSince.get(indicator.id);
    const now = ctx.now ? ctx.now.getTime() : Date.now();
    if (!since || (now - since) < duration * 1000) {
      active = false;
    }
  }

  // Display override precedence: first matching display_overrides entry
  // wins; unset fields fall back to the base display defaults.
  const override = pickDisplayOverride(display.display_overrides, representative, hass);
  const color = (override?.color) || display.color || "#43b581";
  const icon = (override?.icon) || display.icon || "mdi:circle";
  const iconSize = (override?.icon_size != null ? override.icon_size : display.icon_size);
  const size = (override?.size != null ? override.size : display.size);
  const animation = override?.animation || display.animation || "none";
  const animationSpeed = parseNumber(override?.animation_speed) ?? parseNumber(display.animation_speed) ?? 1;
  const inactive = override?.inactive || display.inactive || "hide";
  const dimOpacity = (override?.dim_opacity != null ? override.dim_opacity : null) ?? parseNumber(display.dim_opacity) ?? 0.3;
  const tooltipSrc = override?.tooltip || display.tooltip;
  const badgeSrc = override?.badge || display.badge;

  // Visibility rules:
  //   hide  → only show when active, otherwise drop from the DOM
  //   dim   → always render, fade when inactive
  //   show  → always render at full opacity
  const visible = active || inactive !== "hide";
  const dim = !active && inactive === "dim";

  const tooltipText = tooltipSrc
    ? renderIndicatorTemplate(tooltipSrc, representative)
    : (indicator.name || "");
  const badge = badgeSrc
    ? {
        text: renderIndicatorTemplate(badgeSrc.text || "", representative),
        color: badgeSrc.color || "",
      }
    : null;

  return {
    id: indicator.id,
    name: indicator.name || "",
    tooltip: tooltipText,
    icon,
    color,
    iconSize,
    size,
    animation,
    animationSpeed,
    inactive,
    dimOpacity,
    badge,
    active,
    visible,
    dim,
    entityId: representative.entityId || "",
    tap_action: indicator.tap_action,
    hold_action: indicator.hold_action,
    double_tap_action: indicator.double_tap_action,
  };
}

// Returns the icon to use for the card. Custom override wins; otherwise
// falls back to the first selected area's icon, then a generic default.
function getAreasIcon(areasMeta, config) {
  if (config.icon) return config.icon;
  for (const meta of areasMeta) {
    if (meta?.icon) return meta.icon;
  }
  return "mdi:home-group";
}

// Joins all selected area names with " + ". Custom title override wins.
function getAreasTitle(areasMeta, config, hass) {
  if (config.title) return config.title;
  const names = areasMeta.filter(Boolean).map((meta) => getAreaName(meta));
  return names.join(" + ") || translate(hass, "Area");
}

function buildCardModel(hass, registry, config, ctx) {
  const areaIds = getConfigAreaIds(config);
  const areasMeta = areaIds.map((id) => getAreaMeta(registry, id));
  // Compute the area entity list once and share it across all chips.
  // Prefer a precomputed list from the card (cached across renders) to
  // avoid re-scanning `hass.states` for every hass tick.
  const areaEntityIds = ctx?.areaEntityIds || getAreasEntityIds(hass, registry, areaIds);
  const chips = config.chips
    .map((chip) => buildChipModel(hass, registry, config, chip, areaEntityIds))
    .filter((chip) => chip.visible);
  const indicators = config.activity_indicators
    .map((indicator) => buildIndicatorModel(hass, config, indicator, ctx))
    .filter((indicator) => indicator.visible);
  const styling = config.styling || normalizeStyling({});
  return {
    title: getAreasTitle(areasMeta, config, hass),
    icon: getAreasIcon(areasMeta, config),
    iconStyle: config.icon_style || "plain",
    showTitle: styling.show_title !== false,
    showIcon: styling.show_icon !== false,
    styling,
    chips,
    indicators,
    tap_action: config.tap_action || { action: "none" },
    hold_action: config.hold_action || { action: "none" },
    double_tap_action: config.double_tap_action || { action: "none" },
  };
}

// Lightweight fingerprint for snapshot-based change detection. Captures
// exactly the fields that affect the rendered DOM — nothing more. Avoids
// JSON.stringify which allocates large intermediate strings and traverses
// every nested object (tap_action, hold_action, entityIds, etc.) that
// have no effect on the visual output.
function buildModelFingerprint(model) {
  let fp = `${model.title}\t${model.icon}\t${model.iconStyle}\t${model.showTitle}\t${model.showIcon}\n`;
  for (let i = 0; i < model.chips.length; i++) {
    const c = model.chips[i];
    fp += `${c.id}\t${c.icon}\t${c.text}\t${c.color}\t${c.active}\n`;
  }
  fp += "|\n";
  for (let i = 0; i < model.indicators.length; i++) {
    const ind = model.indicators[i];
    const badgeKey = ind.badge ? `${ind.badge.text}/${ind.badge.color}` : "";
    fp += `${ind.id}\t${ind.icon}\t${ind.color}\t${ind.iconSize}\t${ind.size}\t${ind.animation}\t${ind.animationSpeed}\t${ind.active}\t${ind.dim}\t${ind.tooltip}\t${badgeKey}\n`;
  }
  return fp;
}

function availableAreaEntityIds(hass, registry, areaIds) {
  return getAreasEntityIds(hass, registry, areaIds).filter((entityId) => hass.states[entityId]);
}

function getChipCandidates(hass, registry, areaIds, type) {
  return sortByLabel(availableAreaEntityIds(hass, registry, areaIds), (entityId) => getEntityLabel(hass, entityId)).filter((entityId) => {
    const stateObj = hass.states[entityId];
    if (!stateObj) {
      return false;
    }
    return type !== "custom" && chipEntityMatchesType(type, entityId, stateObj);
  });
}

// Entity selectors in the editor offer the entities of the card's areas (plus
// anything already selected) and, with the "Show all entities" switch on, all
// entities. `entityPickerList` returns the `include_entities` list for such a
// selector, or null when it should not be restricted at all.
//   areaEntityIds  Set of the entities in the card's areas, or null when unknown
//   filter         optional (entityId, stateObj, showAll) => boolean, applies in both modes
const SHOW_ALL_FIELD = "show_all_entities";

// Domains `getIndicatorDefaults` has a ready-made rule and look for. The
// "add indicator" picker offers all of them.
const INDICATOR_DOMAINS = new Set([
  "binary_sensor", "light", "switch", "input_boolean", "fan", "media_player", "camera", "vacuum",
  "cover", "weather", "climate", "lock", "person", "device_tracker", "sensor",
]);

function entityPickerList({ states, areaEntityIds, showAll, selected, filter }) {
  const keep = (entityId) => !filter || filter(entityId, states?.[entityId], Boolean(showAll));
  const chosen = (selected || []).filter(Boolean);
  if (showAll || !areaEntityIds) {
    if (!filter) return null;
    return unique([...Object.keys(states || {}).filter(keep), ...chosen]);
  }
  return unique([...Array.from(areaEntityIds).filter((entityId) => states?.[entityId] && keep(entityId)), ...chosen]);
}

class AdvancedAreaCard extends HTMLElement {
  static getConfigElement() {
    return document.createElement("advanced-area-card-editor");
  }

  _t(key, params) {
    return translate(this._hass, key, params);
  }

  _te(key, params) {
    return htmlEscape(this._t(key, params));
  }

  static getStubConfig() {
    return normalizeConfig({
      type: DEFAULT_CARD_TYPE,
      chips: [],
      activity_indicators: [],
    });
  }

  static get properties() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._registry = null;
    this._lastSnapshot = null;
    this._lastBranch = null;
    // Rule engine bookkeeping.
    this._indicatorDeps = new Map();   // entity_id -> Set<indicator_id>
    this._indicatorEntityIds = new Map(); // indicator_id -> Array<entity_id> (cached rule deps)
    this._indicatorRepCandidates = new Map(); // indicator_id -> [{id, attr}] (cached rep walk)
    this._indicatorEval = new Map();   // indicator_id -> { raw, representative } (last eval)
    this._timeIndicators = new Set();  // indicator ids whose rules depend on time-of-day
    this._trueSince = new Map();       // indicator_id -> ms timestamp since which raw rule has been true
    this._forTimers = new Map();       // indicator_id -> setTimeout id waking up when `for_duration` elapses
    this._timeTickerId = null;
    this._registryLoading = false;
    this._registryRetryTimer = null;
    this._unwatchRegistry = null;
    this._stateCount = { ref: null, n: 0 }; // memoised key count of hass.states
    // Event delegation: single set of listeners on the shadow root.
    this._modelIndex = new Map();      // "kind:id" -> modelItem
    this._delegationBound = false;
    // Persistent shadow-DOM shell. The <style>, <ha-card> and content
    // wrapper are created once and reused; re-renders only replace the
    // wrapper's innerHTML. Wiping the whole shadow root would also wipe
    // <style> nodes injected by theming tools (card-mod), which is how
    // transparent-card themes lose their background after a re-render.
    this._styleEl = null;
    this._cardEl = null;
    this._contentEl = null;
    // Perf: watched-entities cache. Only re-render / re-evaluate when
    // entities the card actually cares about changed. Invalidated only
    // when setConfig runs or the registry reference changes.
    this._watchedExplicit = new Set(); // indicator rule deps + custom chip entities
    this._watchedAreaIds = new Set();  // configured area ids
    this._watchedAreaEntities = null;  // lazy Set<entity_id> — entities in watched areas
    this._watchedAreaKey = null;       // invalidation key for the above
    this._areaEntityIdsArray = null;   // Array<entity_id> fed to buildCardModel
  }

  disconnectedCallback() {
    if (this._timeTickerId !== null) {
      clearInterval(this._timeTickerId);
      this._timeTickerId = null;
    }
    for (const id of this._forTimers.values()) clearTimeout(id);
    this._forTimers.clear();
    if (this._registryRetryTimer !== null) {
      clearTimeout(this._registryRetryTimer);
      this._registryRetryTimer = null;
    }
    this._stopRegistryWatch();
    // A press in progress must not fire its hold action after the card left
    // the DOM.
    if (this._press) {
      clearTimeout(this._press.timer);
      this._press = null;
    }
    this._pendingTap = null;
    // A tap still waiting to see whether a second one follows is dropped.
    if (this._singleTap) {
      clearTimeout(this._singleTap.timer);
      this._singleTap = null;
    }
  }

  // Follow registry changes (renamed areas, moved devices, ...) while the
  // card is attached; the subscription is shared between all instances.
  _startRegistryWatch() {
    if (this._unwatchRegistry || !this._hass || !this.isConnected) return;
    this._unwatchRegistry = watchRegistry(this._hass, (registry) => {
      this._registry = registry;
      this._watchedAreaKey = null;
      this._watchedAreaEntities = null;
      this._areaEntityIdsArray = null;
      this.render();
    });
  }

  _stopRegistryWatch() {
    if (this._unwatchRegistry) {
      this._unwatchRegistry();
      this._unwatchRegistry = null;
    }
  }

  // Load the registry once; concurrent callers share the in-flight load and
  // a failed load is retried after a delay rather than on every hass update.
  _loadRegistry() {
    if (this._registry || this._registryLoading || this._registryRetryTimer !== null || !this._hass) return;
    this._registryLoading = true;
    ensureRegistry(this._hass).then((registry) => {
      this._registryLoading = false;
      if (registry.failed) {
        if (this.isConnected) {
          this._registryRetryTimer = setTimeout(() => {
            this._registryRetryTimer = null;
            this._loadRegistry();
          }, REGISTRY_RETRY_MS);
        }
        return;
      }
      this._registry = registry;
      this._watchedAreaKey = null;
      this._watchedAreaEntities = null;
      this._areaEntityIdsArray = null;
      this.render();
    });
  }

  // Number of keys in hass.states without allocating a key array. HA swaps
  // the states object on every change, so the count of the previous event is
  // reused as "prev" for the next one and shared with render().
  _getStateCount(states) {
    if (this._stateCount.ref === states) return this._stateCount.n;
    let n = 0;
    for (const _id in states) n++;
    this._stateCount = { ref: states, n };
    return n;
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
    this._lastSnapshot = null;
    this._lastBranch = null;
    this._rebuildIndicatorDependencies();
    this._rebuildWatchedSets();
    this._pruneIndicatorState();
    this._updateTimeTicker();
    // Rebuild the cached rule evaluation (cleared above) and re-arm any
    // `for_duration` timers for the new config.
    if (this._hass) this._refreshTrueSince(null);
    this.render();
  }

  // Drop `for_duration` bookkeeping of indicators that are no longer in the
  // config, so removed indicators don't keep stale timers or timestamps.
  _pruneIndicatorState() {
    const ids = new Set((this._config?.activity_indicators || []).map((indicator) => indicator.id));
    for (const id of [...this._trueSince.keys()]) {
      if (!ids.has(id)) this._trueSince.delete(id);
    }
    for (const id of [...this._forTimers.keys()]) {
      if (!ids.has(id)) this._clearForTimer(id);
    }
  }

  set hass(hass) {
    const prevHass = this._hass;
    this._hass = hass;
    this._startRegistryWatch();
    if (!this._registry) {
      // Kick off registry load (one-time). First paint happens below.
      this._loadRegistry();
      this._refreshTrueSince(prevHass);
      this.render();
      return;
    }
    // Identify the subset of watched entities that actually changed. If
    // none changed, the rendered output cannot have changed either (time
    // rules are re-evaluated by the ticker) — skip the entire render path.
    // This turns a hot "runs on every HA state event" code path into a
    // cheap Map/Set lookup when the event doesn't touch anything we
    // care about.
    const changed = this._collectChangedWatchedEntities(prevHass, hass);
    if (changed === null) {
      // Full-refresh signal (first render, states count changed, etc.).
      this._refreshTrueSince(prevHass);
      this.render();
      return;
    }
    if (changed.size === 0) {
      return; // Nothing relevant changed; time rules are driven by the ticker.
    }
    this._refreshTrueSince(prevHass, changed);
    this.render();
  }

  // Compute the set of watched entities that changed between two hass
  // snapshots. Returns `null` to signal a full refresh is required
  // (first hass, entity added/removed, registry not yet loaded).
  _collectChangedWatchedEntities(prevHass, hass) {
    if (!prevHass || !hass?.states) return null;
    // New/removed entities in hass.states invalidate the area-entity
    // cache and force a full refresh (chip output for area-based chips
    // can change without an existing entity mutating).
    const prevStates = prevHass.states || {};
    const prevCount = this._getStateCount(prevStates);
    const nextCount = this._getStateCount(hass.states);
    if (prevCount !== nextCount) {
      this._watchedAreaKey = null;
      this._watchedAreaEntities = null;
      this._areaEntityIdsArray = null;
      return null;
    }
    const changed = new Set();
    for (const id of this._watchedExplicit) {
      if (prevStates[id] !== hass.states[id]) changed.add(id);
    }
    const areaEntities = this._ensureWatchedAreaEntities();
    if (areaEntities) {
      for (const id of areaEntities) {
        if (prevStates[id] !== hass.states[id]) changed.add(id);
      }
    }
    return changed;
  }

  // Resolve the set of entities in the configured areas. Cached by
  // (registry identity, area ids, state key-count) — rebuilt only when
  // the registry reloads, the config changes, or an entity is
  // added/removed from hass.states.
  _ensureWatchedAreaEntities() {
    if (!this._registry || !this._hass || this._watchedAreaIds.size === 0) {
      return null;
    }
    ensureRegistryMaps(this._registry);
    const map = registryMaps.entityToArea;
    if (!map) return null;
    const stateKeyCount = this._getStateCount(this._hass.states);
    const areaJoin = [...this._watchedAreaIds].sort().join(",");
    const key = `${registryMaps.ref ? "r" : "n"}:${areaJoin}:${stateKeyCount}`;
    if (this._watchedAreaKey === key && this._watchedAreaEntities) {
      return this._watchedAreaEntities;
    }
    const areaIds = this._watchedAreaIds;
    const set = new Set();
    for (const entityId in this._hass.states) {
      const areaId = map.get(entityId);
      if (areaId && areaIds.has(areaId)) set.add(entityId);
    }
    this._watchedAreaEntities = set;
    this._watchedAreaKey = key;
    this._areaEntityIdsArray = null; // derived list is stale
    return set;
  }

  // Build (and cache) the Array<entity_id> passed into buildCardModel,
  // so render() doesn't iterate `Object.keys(hass.states)` every tick.
  _getAreaEntityIdsForRender() {
    const set = this._ensureWatchedAreaEntities();
    if (!set) return [];
    if (!this._areaEntityIdsArray) {
      this._areaEntityIdsArray = Array.from(set);
    }
    return this._areaEntityIdsArray;
  }

  // Recompute the entity_id -> indicator_id dependency index and the set
  // of indicators that rely on time-of-day conditions. Called whenever
  // the config changes; cheap (O(rules)) and never runs on hot paths.
  _rebuildIndicatorDependencies() {
    this._indicatorDeps = new Map();
    this._indicatorEntityIds = new Map();
    this._indicatorRepCandidates = new Map();
    this._indicatorEval = new Map();
    this._timeIndicators = new Set();
    for (const indicator of (this._config?.activity_indicators || [])) {
      // Cache the rule-entity list per indicator so `_refreshTrueSince`
      // doesn't re-walk the rule tree on every hass tick.
      const entityIds = Array.from(collectIndicatorEntityIds(indicator));
      this._indicatorEntityIds.set(indicator.id, entityIds);
      // Cache the representative-value candidate walk for the same
      // reason — used by `buildIndicatorModel` on every render.
      this._indicatorRepCandidates.set(indicator.id, collectIndicatorRepCandidates(indicator));
      for (const entityId of entityIds) {
        if (!this._indicatorDeps.has(entityId)) {
          this._indicatorDeps.set(entityId, new Set());
        }
        this._indicatorDeps.get(entityId).add(indicator.id);
      }
      if (indicatorHasTime(indicator)) {
        this._timeIndicators.add(indicator.id);
      }
    }
  }

  // Rebuild the watched-entity sets from the current config. Called only
  // on setConfig (and implicitly when the registry ref changes via the
  // cache key in `_ensureWatchedAreaEntities`).
  _rebuildWatchedSets() {
    const cfg = this._config;
    this._watchedExplicit = new Set();
    this._watchedAreaIds = new Set();
    this._watchedAreaEntities = null;
    this._watchedAreaKey = null;
    this._areaEntityIdsArray = null;
    if (!cfg) return;
    // Every entity referenced by an indicator rule.
    for (const list of this._indicatorEntityIds.values()) {
      for (const id of list) this._watchedExplicit.add(id);
    }
    // Custom-entity chips reference explicit ids; area-based chips are
    // covered by the area-entity set computed lazily at hass time.
    for (const chip of (cfg.chips || [])) {
      if (chip?.use_custom_entities && Array.isArray(chip.entity_ids)) {
        for (const id of chip.entity_ids) this._watchedExplicit.add(id);
      }
    }
    for (const id of getConfigAreaIds(cfg)) this._watchedAreaIds.add(id);
  }

  // A single shared 30 s ticker for time-of-day rules — only armed when
  // at least one indicator actually needs it.
  _updateTimeTicker() {
    const needed = this._timeIndicators.size > 0;
    if (needed && this._timeTickerId === null) {
      this._timeTickerId = setInterval(() => {
        // Re-evaluate time rules (cached eval would otherwise go stale).
        this._refreshTrueSince(this._hass);
        this.render();
      }, 30000);
    } else if (!needed && this._timeTickerId !== null) {
      clearInterval(this._timeTickerId);
      this._timeTickerId = null;
    }
  }

  // Recompute the "raw rule has been true since ..." map, scheduling a
  // wake-up timer when the rule becomes true but has a `for_duration`
  // gate that's not yet satisfied. When `changedSet` is provided, only
  // indicators whose cached dependency list intersects that set (or
  // which depend on time-of-day) are re-evaluated.
  _refreshTrueSince(prevHass, changedSet) {
    if (!this._hass || !this._config) return;
    const indicators = this._config.activity_indicators || [];
    const now = Date.now();
    const ctx = { now: new Date(now), trueSince: this._trueSince };
    for (const indicator of indicators) {
      // Fast path: if none of its entities changed and it has no time
      // rules, skip re-evaluation. When a precomputed changedSet is
      // available we do an O(deps) intersection; otherwise we fall back
      // to comparing state object identities (HA reuses the same object
      // reference for entities whose state didn't change).
      let changed = false;
      if (prevHass) {
        if (this._timeIndicators.has(indicator.id)) {
          changed = true;
        } else {
          const deps = this._indicatorEntityIds.get(indicator.id) || [];
          if (changedSet) {
            for (const id of deps) {
              if (changedSet.has(id)) { changed = true; break; }
            }
          } else {
            for (const id of deps) {
              if (prevHass.states?.[id] !== this._hass.states?.[id]) {
                changed = true;
                break;
              }
            }
          }
        }
      } else {
        changed = true;
      }
      if (!changed) continue;
      const raw = evaluateIndicatorRaw(indicator, this._hass, ctx);
      // Cache raw + representative so the subsequent render doesn't
      // redo the same work against the same hass snapshot.
      const repCandidates = this._indicatorRepCandidates.get(indicator.id);
      const representative = getIndicatorRepresentativeValue(indicator, this._hass, repCandidates);
      this._indicatorEval.set(indicator.id, { raw, representative });
      if (raw) {
        if (!this._trueSince.has(indicator.id)) {
          this._trueSince.set(indicator.id, now);
        }
        const duration = parseNumber(indicator.for_duration) ?? 0;
        if (duration > 0) {
          const remaining = Math.max(0, (duration * 1000) - (now - this._trueSince.get(indicator.id)));
          if (remaining > 0) this._scheduleForTimer(indicator.id, remaining);
          else this._clearForTimer(indicator.id);
        }
      } else {
        this._trueSince.delete(indicator.id);
        this._clearForTimer(indicator.id);
      }
    }
  }

  _scheduleForTimer(indicatorId, ms) {
    this._clearForTimer(indicatorId);
    const timer = setTimeout(() => {
      this._forTimers.delete(indicatorId);
      this.render();
    }, ms);
    this._forTimers.set(indicatorId, timer);
  }

  _clearForTimer(indicatorId) {
    const existing = this._forTimers.get(indicatorId);
    if (existing) {
      clearTimeout(existing);
      this._forTimers.delete(indicatorId);
    }
  }

  getCardSize() {
    return 3;
  }

  // Sections dashboard: full width by default (12-column grid), height
  // follows the content because chips and indicators can wrap.
  getGridOptions() {
    return {
      columns: 12,
      rows: "auto",
      min_columns: 6,
    };
  }

  connectedCallback() {
    // disconnectedCallback cleared the ticker and `for_duration` timers;
    // re-arm them, otherwise those indicators stay stuck until a watched
    // entity changes.
    this._updateTimeTicker();
    this._startRegistryWatch();
    if (this._config && this._hass) {
      this._refreshTrueSince(null);
      this._loadRegistry();
    }
    this.render();
  }

  // Returns the persistent content wrapper inside <ha-card>, creating the
  // <style> + <ha-card> shell on first use. Nodes added to the shadow root
  // or ha-card by third parties (e.g. card-mod theme styles) are left
  // untouched across re-renders because we never rewrite their parents.
  _ensureShell() {
    if (!this._styleEl || this._styleEl.parentNode !== this.shadowRoot) {
      this._styleEl = document.createElement("style");
      this._styleEl.textContent = this.styles();
      this.shadowRoot.appendChild(this._styleEl);
    }
    if (!this._cardEl || this._cardEl.parentNode !== this.shadowRoot) {
      this._cardEl = document.createElement("ha-card");
      this.shadowRoot.appendChild(this._cardEl);
      this._contentEl = null;
    }
    if (!this._contentEl || this._contentEl.parentNode !== this._cardEl) {
      this._contentEl = document.createElement("div");
      this._cardEl.appendChild(this._contentEl);
    }
    return this._contentEl;
  }

  render() {
    if (!this.shadowRoot) {
      return;
    }
    if (!this._config) {
      if (this._lastBranch !== "empty") {
        if (this._cardEl && this._cardEl.parentNode === this.shadowRoot) {
          this.shadowRoot.removeChild(this._cardEl);
        }
        this._cardEl = null;
        this._contentEl = null;
        this._lastBranch = "empty";
        this._lastSnapshot = null;
      }
      return;
    }
    // Show the demo preview whenever no area is configured. This makes the
    // dashboard "Add card" picker render a meaningful sample, and does not
    // depend on hass being ready.
    if (!getConfigAreaIds(this._config).length) {
      const demoKey = `demo:${this._config.icon_style || "plain"}:${resolveLanguage(this._hass)}`;
      if (this._lastBranch === "demo" && this._lastSnapshot === demoKey) {
        return;
      }
      this.renderDemoPreview();
      this._lastBranch = "demo";
      this._lastSnapshot = demoKey;
      return;
    }
    if (!this._hass) {
      if (this._lastBranch !== "wait-hass") {
        this._ensureShell().innerHTML = `<div class="state">Waiting for Home Assistant state.</div>`;
        this._lastBranch = "wait-hass";
        this._lastSnapshot = null;
      }
      return;
    }
    if (!this._registry) {
      if (this._lastBranch !== "wait-registry") {
        this._ensureShell().innerHTML = `<div class="state">${this._te("Loading area registry…")}</div>`;
        this._lastBranch = "wait-registry";
        this._lastSnapshot = null;
      }
      return;
    }

    const model = buildCardModel(this._hass, this._registry, this._config, {
      now: new Date(),
      trueSince: this._trueSince,
      areaEntityIds: this._getAreaEntityIdsForRender(),
      indicatorEval: this._indicatorEval,
      indicatorRepCandidates: this._indicatorRepCandidates,
    });
    // Snapshot diffing: most state events from Home Assistant don't touch
    // anything we render. Build a lightweight fingerprint of the visible
    // model and skip the entire innerHTML rebuild when nothing has changed.
    // A targeted string concat is vastly cheaper than JSON.stringify on the
    // full model object (which also allocates many intermediate strings).
    const snapshot = buildModelFingerprint(model);
    if (this._lastBranch === "card" && this._lastSnapshot === snapshot) {
      return;
    }
    this._lastBranch = "card";
    this._lastSnapshot = snapshot;
    const chipMarkup = model.chips.length
      ? model.chips
          .map((chip) => `
            <button
              class="chip ${chip.active ? "chip-active" : "chip-inactive"}"
              data-interactive="true"
              data-kind="chip"
              data-id="${htmlEscape(chip.id)}"
              title="${htmlEscape(chip.label)}"
              aria-label="${htmlEscape(`${chip.label}: ${chip.text}`)}"
            >
              <ha-icon class="chip-icon" icon="${htmlEscape(chip.icon)}"></ha-icon>
              <span class="chip-text">${htmlEscape(chip.text)}</span>
            </button>
          `)
          .join("")
      : `<div class="state-empty">${this._te("No visible chips configured for this area.")}</div>`;

    const indicatorMarkup = model.indicators
      .map((indicator) => {
        const styleParts = [`--indicator-color:${resolveColor(indicator.color)}`];
        if (indicator.iconSize) {
          styleParts.push(`--aac-indicator-icon-size:${indicator.iconSize}px`);
        }
        if (indicator.size) {
          styleParts.push(`--aac-indicator-size:${indicator.size}px`);
        }
        // Animation speed is a multiplier — 1 = base, 0.5 = twice as fast.
        const speed = indicator.animationSpeed || 1;
        styleParts.push(`--aac-indicator-anim-duration:${(2.4 / Math.max(speed, 0.1)).toFixed(2)}s`);
        if (!indicator.active && indicator.dim) {
          styleParts.push(`--aac-indicator-dim-opacity:${indicator.dimOpacity}`);
        }
        const classList = ["indicator"];
        if (indicator.animation && indicator.animation !== "none" && indicator.active) {
          classList.push(`indicator--anim-${indicator.animation}`);
        }
        if (indicator.dim) classList.push("indicator--dim");
        if (!indicator.active && indicator.inactive === "show") classList.push("indicator--inactive-show");
        const badgeMarkup = indicator.badge && indicator.badge.text
          ? `<span class="indicator__badge" style="${indicator.badge.color ? `background:${htmlEscape(resolveColor(indicator.badge.color))}` : ""}">${htmlEscape(indicator.badge.text)}</span>`
          : "";
        const tooltip = indicator.tooltip || indicator.name || "";
        return `
        <button
          class="${classList.join(" ")}"
          data-interactive="true"
          data-kind="indicator"
          data-id="${htmlEscape(indicator.id)}"
          style="${htmlEscape(styleParts.join(";"))}"
          title="${htmlEscape(tooltip)}"
          ${tooltip ? `aria-label="${htmlEscape(tooltip)}"` : ""}
        >
          <ha-icon class="indicator-icon" icon="${htmlEscape(indicator.icon)}"></ha-icon>
          ${badgeMarkup}
        </button>
      `;
      })
      .join("");

    const hasAction = (action) => !!(action && action.action && action.action !== "none");
    const cardHasAction = hasAction(model.tap_action) || hasAction(model.hold_action)
      || hasAction(model.double_tap_action);

    const styleVars = buildStyleVars(model.styling);
    const titleGroup = (model.showIcon || model.showTitle)
      ? `
            <div class="title-group" ${cardHasAction ? `data-card-action="true" tabindex="0" role="button" aria-label="${htmlEscape(model.title)}"` : ""}>
              ${model.showIcon ? `
                <div class="area-icon area-icon-${htmlEscape(model.iconStyle)}">
                  <ha-icon icon="${htmlEscape(model.icon)}"></ha-icon>
                </div>
              ` : ""}
              ${model.showTitle ? `<div class="title-text">${htmlEscape(model.title)}</div>` : ""}
            </div>
          `
      : "";

    this._ensureShell().innerHTML = `
      <div class="card-shell ${cardHasAction ? "card-clickable" : ""}" style="${htmlEscape(styleVars)}" ${cardHasAction ? `data-interactive="true" data-kind="card"` : ""}>
        <div class="header-row">
          ${titleGroup}
          <div class="indicator-row">${indicatorMarkup}</div>
        </div>
        <div class="chip-row">${chipMarkup}</div>
      </div>
    `;

    // Update the shared action-index: a single Map<"kind:id", modelItem>
    // consulted by the delegated listeners on the shadow root. Avoids
    // allocating three closures per interactive element on every render.
    this._modelIndex.clear();
    for (const chip of model.chips) this._modelIndex.set(`chip:${chip.id}`, chip);
    for (const ind of model.indicators) this._modelIndex.set(`indicator:${ind.id}`, ind);
    if (cardHasAction) {
      this._modelIndex.set("card:", {
        tap_action: model.tap_action,
        hold_action: model.hold_action,
        double_tap_action: model.double_tap_action,
      });
    }
    this._bindDelegation();
    // Chips still need per-element CSS vars applied after the
    // innerHTML rebuild — this is cheap and targeted.
    this.shadowRoot.querySelectorAll(".chip[data-kind='chip']").forEach((element) => {
      const chip = this._modelIndex.get(`chip:${element.dataset.id}`);
      if (!chip) return;
      element.style.setProperty("--chip-color", resolveColor(chip.color));
      element.style.setProperty("--chip-muted-color", resolveColor(chip.mutedColor));
    });
  }

  // After a hold action the finger is still down, and the click that follows
  // the release would land on whatever the action opened (a navigate shows
  // another page under the finger). Eat exactly that click. A new press
  // (pointerdown) or a timeout ends the guard so a real click is never lost.
  _swallowNextClick() {
    if (this._unswallow) this._unswallow();
    const eat = (event) => {
      event.stopImmediatePropagation();
      event.preventDefault();
      done();
    };
    const done = () => {
      window.removeEventListener("click", eat, true);
      window.removeEventListener("pointerdown", done, true);
      clearTimeout(timer);
      this._unswallow = null;
    };
    const timer = window.setTimeout(done, SWALLOW_CLICK_MAX_MS);
    window.addEventListener("click", eat, true);
    window.addEventListener("pointerdown", done, true);
    this._unswallow = done;
  }

  // Whether a press on `cfg` has an action for `gesture`: its own, or the
  // card's for the same gesture (see _runGesture).
  _hasGesture(cfg, gesture) {
    const isNone = (action) => !action || !action.action || action.action === "none";
    if (!isNone(cfg[gesture])) return true;
    const cardCfg = this._modelIndex.get("card:");
    return !!cardCfg && cardCfg !== cfg && !isNone(cardCfg[gesture]);
  }

  // Runs the tap, hold or double tap action of a chip / indicator / the
  // card. A chip or indicator whose action is "none" has no action of its
  // own, so the press goes to the card's action for the same gesture (like a
  // click that bubbles up to the card).
  _runGesture(cfg, gesture) {
    const isNone = (action) => !action || !action.action || action.action === "none";
    const own = cfg[gesture];
    if (!isNone(own)) {
      this.handleAction(own, cfg.entityIds?.[0] || cfg.entityId);
      return;
    }
    const cardCfg = this._modelIndex.get("card:");
    if (cardCfg && cardCfg !== cfg && !isNone(cardCfg[gesture])) {
      this.handleAction(cardCfg[gesture]);
    }
  }

  // A single tap on the card: its tap action, or its hold action when it
  // only has that one. Keyboard and assistive technology also fall back to
  // the double tap action, so a card with only that one stays reachable.
  _runCardKeyboardAction(cardCfg, gestures = ["tap_action", "hold_action", "double_tap_action"]) {
    const isNone = (action) => !action || !action.action || action.action === "none";
    this._runGesture(cardCfg, gestures.find((g) => !isNone(cardCfg[g])) || "tap_action");
  }

  // Runs a tap that waits for a possible second tap now, without waiting.
  _flushSingleTap() {
    const single = this._singleTap;
    if (!single) return;
    clearTimeout(single.timer);
    this._singleTap = null;
    single.run();
  }

  // A pointer tap (finger or mouse click) on the chip / indicator / card
  // `key`. Without a double tap action it runs the tap action at once. With
  // one, the tap waits DOUBLE_TAP_MS: a second tap on the same element in
  // that time runs the double tap action instead, otherwise the tap action
  // runs when the time is up. Both run from a click, so (as for a plain tap)
  // nothing that follows lands on what the action opened.
  _pointerTap(key) {
    const single = this._singleTap;
    if (single && single.key === key) {
      clearTimeout(single.timer);
      this._singleTap = null;
      const cfg = this._modelIndex.get(key);
      if (cfg) this._runGesture(cfg, "double_tap_action");
      return;
    }
    // A tap on another element: the waiting one was a single tap.
    this._flushSingleTap();
    const run = () => {
      // Look the config up again: a re-render may have replaced the model.
      const cfg = this._modelIndex.get(key);
      if (!cfg) return;
      if (key.startsWith("card:")) this._runCardKeyboardAction(cfg, ["tap_action", "hold_action"]);
      else this._runGesture(cfg, "tap_action");
    };
    const cfg = this._modelIndex.get(key);
    if (!cfg) return;
    if (!this._hasGesture(cfg, "double_tap_action")) {
      run();
      return;
    }
    this._singleTap = { key, run, timer: window.setTimeout(() => this._flushSingleTap(), DOUBLE_TAP_MS) };
  }

  // Attach one set of pointer listeners to the shadow root; they dispatch
  // to the interactive element found by walking the composed path. Runs
  // once per card lifetime — no per-render closure allocation.
  _bindDelegation() {
    if (this._delegationBound) return;
    this._delegationBound = true;
    const root = this.shadowRoot;
    const findTarget = (event) => {
      const path = event.composedPath();
      for (const node of path) {
        if (node.nodeType === 1 && node.dataset?.interactive === "true") return node;
      }
      return null;
    };
    // One press at a time, remembered by what the finger went DOWN on.
    //
    // The TAP action runs from the `click` that follows the press, not from
    // pointerup. A tap on a touch screen produces pointerup first and a click
    // a moment later at the same screen position. If the tap action navigates
    // on pointerup, the new page is already showing when that click arrives,
    // so it lands on whatever sits under the finger there (a light card, a
    // lock dialog, ...). Running the action from the click itself means
    // nothing follows it.
    //
    // The HOLD action runs from a timer while the finger is still down. The
    // click that follows the release would hit the new page in the same way,
    // so that one click is swallowed (see _swallowNextClick).
    const clearPress = () => {
      if (this._press) clearTimeout(this._press.timer);
      this._press = null;
    };
    root.addEventListener("pointerdown", (event) => {
      if (event.isPrimary === false) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const element = findTarget(event);
      if (!element) return;
      const kind = element.dataset.kind;
      const key = `${kind}:${element.dataset.id || ""}`;
      if (!this._modelIndex.get(key)) return;
      event.preventDefault();
      if (kind === "chip" || kind === "indicator") event.stopPropagation();
      clearPress();
      this._pendingTap = null;
      const press = { key, kind, held: false, cancelled: false, x: event.clientX, y: event.clientY, id: event.pointerId, timer: 0 };
      press.timer = window.setTimeout(() => {
        press.held = true;
        // A tap just before this hold was a single tap.
        this._flushSingleTap();
        // Look the config up again: a re-render may have replaced the model.
        const cfg = this._modelIndex.get(key);
        if (!cfg) return;
        const hold = cfg.hold_action;
        const own = hold && hold.action && hold.action !== "none";
        const cardCfg = this._modelIndex.get("card:");
        const cardHold = cardCfg && cardCfg !== cfg ? cardCfg.hold_action : null;
        if (own || (cardHold && cardHold.action && cardHold.action !== "none")) this._swallowNextClick();
        this._runGesture(cfg, "hold_action");
      }, ACTION_HOLD_DELAY);
      this._press = press;
    });
    // A finger that travels (scrolling, a sloppy tap) is not a tap or a hold.
    root.addEventListener("pointermove", (event) => {
      const press = this._press;
      if (!press || press.cancelled || event.pointerId !== press.id) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > PRESS_MOVE_TOLERANCE) {
        press.cancelled = true;
        clearTimeout(press.timer);
      }
    });
    root.addEventListener("pointerup", (event) => {
      const press = this._press;
      if (!press || event.pointerId !== press.id) return;
      clearPress();
      if (press.kind === "chip" || press.kind === "indicator") event.stopPropagation();
      // Remember what was pressed; the click that follows runs the tap.
      this._pendingTap = press.held || press.cancelled ? null : { key: press.key, at: Date.now() };
    });
    const cancel = (event) => {
      const press = this._press;
      if (!press || event.pointerId !== press.id) return;
      clearPress();
      this._pendingTap = null;
    };
    root.addEventListener("pointercancel", cancel);
    // Tap action. Keyboard (Enter/Space) and assistive technology send a click
    // with detail 0; a finger or mouse sends detail >= 1 after pointerup.
    root.addEventListener("click", (event) => {
      const element = findTarget(event);
      if (!element) return;
      const pending = this._pendingTap;
      this._pendingTap = null;
      if (event.detail !== 0) {
        // Pointer click: only valid right after a press that was a plain tap
        // (not a hold, not a scroll).
        if (!pending || Date.now() - pending.at > PENDING_TAP_MS) return;
        if (!this._modelIndex.get(pending.key)) return;
        event.stopPropagation();
        this._pointerTap(pending.key);
        return;
      }
      const cfg = this._modelIndex.get(`${element.dataset.kind}:${element.dataset.id || ""}`);
      if (!cfg) return;
      event.stopPropagation();
      this._flushSingleTap();
      if (element.dataset.kind === "card") this._runCardKeyboardAction(cfg);
      else this._runGesture(cfg, "tap_action");
    });
    // Keyboard. Enter / Space on a chip or indicator is a click (tap action).
    // The card's own action: the header (icon and name) is the focus target
    // when the card has an action; Enter / Space runs its tap action.
    // Hold action: Shift+Enter, Shift+Space, the context-menu key or
    // Shift+F10 on a chip, indicator or the header.
    let holdKeyDown = false;
    root.addEventListener("keydown", (event) => {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
      const path = event.composedPath();
      const header = path.find((node) => node.nodeType === 1 && node.dataset?.cardAction === "true");
      const holdKey = ((event.key === "Enter" || event.key === " ") && event.shiftKey)
        || event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
      if (holdKey) {
        const element = findTarget(event);
        if (!element) return;
        // The card shell is only a target through its focusable header.
        if (element.dataset.kind === "card" && !header) return;
        const cfg = this._modelIndex.get(`${element.dataset.kind}:${element.dataset.id || ""}`);
        if (!cfg) return;
        // Stops the browser from also sending a click (the tap action) and,
        // for the context-menu keys, from opening its own menu.
        event.preventDefault();
        holdKeyDown = event.key === " ";
        this._flushSingleTap();
        this._runGesture(cfg, "hold_action");
        return;
      }
      if ((event.key !== "Enter" && event.key !== " ") || !header) return;
      event.preventDefault(); // Space would scroll the page
      const cardCfg = this._modelIndex.get("card:");
      this._flushSingleTap();
      if (cardCfg) this._runCardKeyboardAction(cardCfg);
    });
    // A button is clicked when Space is released; swallow that click after a
    // Shift+Space hold (Shift may already be up by then).
    root.addEventListener("keyup", (event) => {
      if (event.key === " " && holdKeyDown) {
        holdKeyDown = false;
        event.preventDefault();
      }
    });
    root.addEventListener("contextmenu", (event) => {
      if (findTarget(event)) event.preventDefault();
    });
  }

  // Renders a hard-coded "Living Room" sample card so the dashboard's
  // "Add card" picker shows a meaningful preview before the user has
  // selected an area.
  renderDemoPreview() {
    const demoModel = {
      title: this._t("Living Room"),
      icon: "mdi:sofa",
      chips: [
        {
          id: "demo-lights", type: "lights", label: "Lights",
          icon: "mdi:lightbulb", text: "3", active: true, visible: true,
          color: "#f5c542", mutedColor: "rgba(255,255,255,0.38)",
        },
        {
          id: "demo-temperature", type: "temperature", label: "Temperature",
          icon: "mdi:thermometer", text: "18°C", active: true, visible: true,
          color: "#4fa3ff", mutedColor: "rgba(255,255,255,0.38)",
        },
        {
          id: "demo-humidity", type: "humidity", label: "Humidity",
          icon: "mdi:water-percent", text: "47%", active: true, visible: true,
          color: "#43b581", mutedColor: "rgba(255,255,255,0.38)",
        },
        {
          id: "demo-music", type: "music", label: "Music",
          icon: "mdi:speaker", text: "1", active: true, visible: true,
          color: "#43b581", mutedColor: "rgba(255,255,255,0.38)",
        },
      ],
      indicators: [
        { id: "demo-movement", label: this._t("Movement"), icon: "mdi:motion-sensor", color: "#ff9800" },
        { id: "demo-door", label: this._t("Door"), icon: "mdi:door-open", color: "#f5c542" },
      ],
    };

    const chipMarkup = demoModel.chips
      .map((chip) => `
        <button class="chip chip-active" tabindex="-1">
          <ha-icon class="chip-icon" icon="${htmlEscape(chip.icon)}"></ha-icon>
          <span class="chip-text">${htmlEscape(chip.text)}</span>
        </button>
      `)
      .join("");

    const indicatorMarkup = demoModel.indicators
      .map((indicator) => `
        <button
          class="indicator"
          tabindex="-1"
          style="--indicator-color:${htmlEscape(resolveColor(indicator.color))};"
          title="${htmlEscape(indicator.label || "")}"
        >
          <ha-icon class="indicator-icon" icon="${htmlEscape(indicator.icon)}"></ha-icon>
        </button>
      `)
      .join("");

    const iconStyle = this._config?.icon_style || "plain";
    this._ensureShell().innerHTML = `
      <div class="card-shell preview-shell">
        <div class="preview-banner">${this._te("Preview")}</div>
        <div class="header-row">
          <div class="title-group">
            <div class="area-icon area-icon-${htmlEscape(iconStyle)}">
              <ha-icon icon="${htmlEscape(demoModel.icon)}"></ha-icon>
            </div>
            <div class="title-text">${htmlEscape(demoModel.title)}</div>
          </div>
          <div class="indicator-row">${indicatorMarkup}</div>
        </div>
        <div class="chip-row">${chipMarkup}</div>
      </div>
    `;

    this.shadowRoot.querySelectorAll(".chip").forEach((element, index) => {
      const chip = demoModel.chips[index];
      if (!chip) return;
      element.style.setProperty("--chip-color", resolveColor(chip.color));
      element.style.setProperty("--chip-muted-color", resolveColor(chip.mutedColor));
    });
  }

  styles() {
    // Cache the CSS string — it's static per class and never changes.
    if (AdvancedAreaCard._stylesCache) return AdvancedAreaCard._stylesCache;
    const css = `
      :host {
        display: block;
      }
      ha-card {
        overflow: hidden;
        border-radius: var(--ha-card-border-radius, 12px);
        background: var(--ha-card-background, var(--card-background-color));
        color: var(--primary-text-color);
        box-shadow: var(--ha-card-box-shadow);
      }
      .card-shell {
        position: relative;
        padding: 20px;
      }
      .card-shell.card-clickable {
        cursor: pointer;
      }
      /* A double tap is a card gesture, not the browser's zoom. */
      [data-interactive="true"] {
        touch-action: manipulation;
      }
      .header-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      .title-group {
        display: flex;
        align-items: center;
        gap: 16px;
        min-width: 0;
      }
      /* Focusable header (card action by keyboard): a little padding so the
         focus ring does not hug the text, cancelled by the negative margin so
         the layout does not move, and the theme's card corner radius so the
         ring is rounded like the rest of the dashboard. */
      .title-group[data-card-action] {
        padding: 4px 8px;
        margin: -4px -8px;
        border-radius: var(--ha-card-border-radius, 12px);
      }
      .area-icon {
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .area-icon-boxed {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: var(--secondary-background-color);
        color: var(--aac-icon-color, var(--primary-color));
      }
      .area-icon-boxed ha-icon {
        --mdc-icon-size: var(--aac-icon-size, 24px);
      }
      .area-icon-plain {
        color: var(--aac-icon-color, var(--primary-text-color));
      }
      .area-icon-plain ha-icon {
        --mdc-icon-size: var(--aac-icon-size, ${DEFAULT_ICON_SIZE});
      }
      .title-text {
        font-size: var(--aac-title-size, ${DEFAULT_TITLE_SIZE});
        font-weight: 600;
        line-height: 1.2;
        color: var(--aac-title-color, var(--primary-text-color));
      }
      .indicator-row {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: var(--aac-indicator-gap, 8px);
        min-height: 40px;
        flex-wrap: wrap;
        margin-left: auto;
      }
      .indicator {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--aac-indicator-size, 32px);
        height: var(--aac-indicator-size, 32px);
        border: none;
        border-radius: var(--aac-indicator-radius, 999px);
        background: color-mix(in srgb, var(--indicator-color) 18%, var(--secondary-background-color));
        color: var(--indicator-color);
        box-shadow: inset 0 0 0 1px var(--divider-color);
        cursor: pointer;
        transition: opacity 180ms ease;
      }
      .indicator-icon {
        --mdc-icon-size: var(--aac-indicator-icon-size, 16px);
      }
      .indicator--dim {
        opacity: var(--aac-indicator-dim-opacity, 0.3);
        filter: grayscale(30%);
      }
      .indicator--inactive-show {
        opacity: 1;
      }
      .indicator__badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 14px;
        height: 14px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--primary-color);
        color: var(--text-primary-color, #fff);
        font-size: 9px;
        line-height: 14px;
        font-weight: 700;
        text-align: center;
        box-sizing: border-box;
        pointer-events: none;
      }
      .indicator--anim-spin .indicator-icon {
        animation: aac-spin var(--aac-indicator-anim-duration, 2.4s) linear infinite;
      }
      .indicator--anim-pulse {
        animation: aac-pulse var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      .indicator--anim-blink {
        animation: aac-blink var(--aac-indicator-anim-duration, 2.4s) steps(2, start) infinite;
      }
      .indicator--anim-bounce {
        animation: aac-bounce var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      .indicator--anim-shake .indicator-icon {
        animation: aac-shake var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      .chip-row {
        display: flex;
        gap: var(--aac-chips-gap, 5px);
        flex-wrap: wrap;
        margin-top: var(--aac-chips-margin, ${DEFAULT_CHIPS_MARGIN});
      }
      .chip {
        display: inline-flex;
        align-items: center;
        gap: var(--aac-chip-gap, 5px);
        border: none;
        border-radius: var(--aac-chip-radius, 15px);
        padding: var(--aac-chip-pt, 5px) var(--aac-chip-pr, 10px) var(--aac-chip-pb, 5px) var(--aac-chip-pl, 7px);
        min-width: var(--aac-chip-min-width, 30px);
        background: var(--secondary-background-color);
        color: var(--primary-text-color);
        cursor: pointer;
        box-shadow: inset 0 0 0 1px var(--divider-color);
      }
      .chip-active {
        background: color-mix(in srgb, var(--chip-color) 14%, var(--secondary-background-color));
      }
      .chip-inactive {
        opacity: 0.78;
      }
      .chip-icon {
        --mdc-icon-size: var(--aac-chip-icon-size, 20px);
        color: var(--chip-color, var(--state-icon-color));
      }
      .chip-inactive .chip-icon {
        color: var(--chip-muted-color, var(--disabled-text-color));
      }
      .chip-text {
        font-size: var(--aac-chip-text-size, 0.85714286rem);
        font-weight: 600;
        letter-spacing: 0.01em;
      }
      .state,
      .state-empty {
        padding: 20px;
        color: var(--secondary-text-color);
      }
      .preview-banner {
        display: inline-block;
        font-size: 0.68rem;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        padding: 2px 10px;
        border-radius: 999px;
        background: var(--secondary-background-color);
        color: var(--secondary-text-color);
        margin-bottom: 14px;
      }
      .chip:focus-visible,
      .indicator:focus-visible,
      .title-group[data-card-action]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
      }
      @keyframes aac-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes aac-pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.14); }
      }
      @keyframes aac-blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.25; }
      }
      @keyframes aac-bounce {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-3px); }
      }
      @keyframes aac-shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-2px) rotate(-6deg); }
        75% { transform: translateX(2px) rotate(6deg); }
      }
      @media (prefers-reduced-motion: reduce) {
        .indicator--anim-spin .indicator-icon,
        .indicator--anim-shake .indicator-icon,
        .indicator--anim-pulse,
        .indicator--anim-blink,
        .indicator--anim-bounce {
          animation: none;
        }
      }
      @media (max-width: 640px) {
        .card-shell {
          padding: 16px;
        }
      }
    `;
    AdvancedAreaCard._stylesCache = css;
    return css;
  }

  // Runs the action through Home Assistant's own action handler (the
  // documented `hass-action` event), so every action type, targets and
  // data, confirmations and the assist dialog behave exactly like they do
  // on built-in cards.
  handleAction(actionConfig, fallbackEntityId) {
    const action = normalizeAction(actionConfig);
    if (!this._hass || !action?.action || action.action === "none") {
      return;
    }
    // More-info and toggle act on the chip's / indicator's own entity unless
    // the action names another one.
    const entity = action.entity || fallbackEntityId;
    fireEvent(this, "hass-action", { config: { entity, tap_action: action }, action: "tap" });
  }
}

class AdvancedAreaCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = normalizeConfig({ type: DEFAULT_CARD_TYPE });
    this._hass = null;
    this._registry = null;
    this._registryLoaded = false;
    this._registryLoading = false;
    this._registryRetryTimer = null;
    this._previewTimer = null;
    this._pendingIndicatorCandidate = "";
    this._rendering = false;
    this._suppressEvents = false;
    this._selfEmitting = false;
    this._addingArea = false;
    this._resetArmed = null;         // pending "Click again to reset" of a threshold table
    this._showAllKeys = new Set();   // entity selectors with "Show all entities" on (editor session only)
    this._areaSetCache = null;
    this._boundClick = this.handleClick.bind(this);
    this._emittedJsons = [];
    this._unwatchRegistry = null;
    this._language = "";             // language key of the last hass (see resolveLanguage)
  }

  connectedCallback() {
    if (!this._listenersBound) {
      this._listenersBound = true;
      this.shadowRoot.addEventListener("click", this._boundClick);
    }
    this._startRegistryWatch();
    this.render();
  }

  disconnectedCallback() {
    if (this._renderRAF) {
      cancelAnimationFrame(this._renderRAF);
      this._renderRAF = null;
    }
    if (this._listenersBound) {
      this.shadowRoot.removeEventListener("click", this._boundClick);
      this._listenersBound = false;
    }
    if (this._registryRetryTimer !== null) {
      clearTimeout(this._registryRetryTimer);
      this._registryRetryTimer = null;
    }
    if (this._previewTimer !== null) {
      clearTimeout(this._previewTimer);
      this._previewTimer = null;
    }
    if (this._unwatchRegistry) {
      this._unwatchRegistry();
      this._unwatchRegistry = null;
    }
    this._disarmReset();
    // Release references for GC; they'll be repopulated on reconnect.
    // `_registry` is kept together with `_registryLoaded` (it is the shared
    // module-level cache anyway); clearing only one left the editor with
    // an empty area list after a reattach.
    this._hass = null;
  }

  _t(key, params) {
    return translate(this._hass, key, params);
  }

  // Same, escaped for use inside HTML markup.
  _te(key, params) {
    return htmlEscape(this._t(key, params));
  }

  // Plural: `one` / `other` are the English singular / plural forms.
  _tn(one, other, count, params) {
    return htmlEscape(translatePlural(this._hass, one, other, count, params));
  }

  setConfig(config) {
    const normalized = normalizeConfig(config);
    // Avoid re-rendering when HA bounces our own emitted config back at us.
    // Without this, every keystroke in a text field triggers a full DOM rebuild,
    // which destroys the field mid-typing and causes focus/popup glitches.
    // Keep our own config object in both bounce cases: replacing it with the
    // normalized copy would re-sort the threshold table behind the user's
    // back (and shift which row an open field edits).
    if (this._selfEmitting) {
      return;
    }
    // Fast-path: HA bounces our own emit asynchronously. If we just
    // fired config-changed within the bounce window, treat this call as
    // the bounce and skip the full re-render. Cheaper than a deep
    // serialize+compare on every keystroke.
    if (this._configEmittedAt && (performance.now() - this._configEmittedAt) < 150) {
      return;
    }
    // External change (YAML edit, etc.). Fall back to serialized compare
    // so we don't rebuild when nothing actually changed.
    const serialized = JSON.stringify(normalized);
    if (this._emittedJsons.includes(serialized)) return;
    if (this._lastConfigJson === serialized) {
      this._config = normalized;
      return;
    }
    this._lastConfigJson = serialized;
    this._config = normalized;
    this.render();
  }

  set hass(hass) {
    this._hass = hass;
    this._startRegistryWatch();
    // The texts follow the language of hass; rebuild when it becomes known
    // or changes.
    const language = resolveLanguage(hass);
    const languageChanged = language !== this._language;
    this._language = language;
    if (!this._registryLoaded) {
      this.render();
      this._loadRegistry();
    } else if (languageChanged) {
      this.render();
    } else if (this._previewTimer === null) {
      // Post-registry: don't re-render the whole editor (would clobber
      // focus/scroll). Only refresh the indicator preview panels — those
      // are the only parts whose content depends on live hass state. HA
      // sends hass on every state event, so coalesce the refreshes.
      this._previewTimer = setTimeout(() => {
        this._previewTimer = null;
        this._refreshIndicatorPreviews();
      }, EDITOR_PREVIEW_THROTTLE_MS);
    }
  }

  _startRegistryWatch() {
    if (this._unwatchRegistry || !this._hass || !this.isConnected) return;
    this._unwatchRegistry = watchRegistry(this._hass, (registry) => {
      this._registry = registry;
      this._registryLoaded = true;
      this.render();
    });
  }

  _loadRegistry() {
    if (this._registryLoaded || this._registryLoading || this._registryRetryTimer !== null || !this._hass) return;
    this._registryLoading = true;
    ensureRegistry(this._hass).then((registry) => {
      this._registryLoading = false;
      if (registry.failed) {
        if (this.isConnected) {
          this._registryRetryTimer = setTimeout(() => {
            this._registryRetryTimer = null;
            this._loadRegistry();
          }, REGISTRY_RETRY_MS);
        }
        return;
      }
      this._registry = registry;
      this._registryLoaded = true;
      this.render();
    });
  }

  _refreshIndicatorPreviews() {
    if (!this.shadowRoot || !this._config || !Array.isArray(this._config.activity_indicators)) return;
    const panels = Array.from(this.shadowRoot.querySelectorAll("ha-expansion-panel"));
    this._config.activity_indicators.forEach((indicator, i) => {
      // Build the header and inline preview markup fresh and swap them
      // into their containers. We identify containers by position because
      // each indicator panel is uniquely indexed — no IDs needed.
      // Indicator panels sit after chip panels in render order; find by
      // querying all panels and skipping the ones whose content isn't a
      // `.panel-content > [id^="indicator-"]` match.
      const panel = panels.find((p) =>
        p.querySelector(`#indicator-${i}-basic-form`)
      );
      if (!panel) return;
      const headerWrap = panel.querySelector(".panel-header");
      if (headerWrap) {
        // Replace just the previous preview wrap, if any.
        const existing = headerWrap.querySelector(".indicator-preview-wrap");
        const fresh = this.renderIndicatorPreview(indicator);
        if (existing) {
          const tpl = document.createElement("template");
          tpl.innerHTML = fresh.trim();
          existing.replaceWith(tpl.content.firstChild);
        }
      }
      const inline = panel.querySelector(".indicator-preview-inline");
      if (inline) {
        const tpl = document.createElement("template");
        tpl.innerHTML = this.renderIndicatorPreviewInline(indicator).trim();
        inline.replaceWith(tpl.content.firstChild);
      }
    });
  }

  emitConfig() {
    // Stamp the emit time so the next (asynchronous) setConfig bounce
    // from HA can be recognised within the bounce window without a deep
    // JSON compare. `_lastConfigJson` is only used for external
    // changes (YAML edits) now, so we don't need to keep it fresh here.
    this._configEmittedAt = performance.now();
    // Remember what we emitted (in the normalized shape setConfig sees) so a
    // late echo from HA, arriving after the 150 ms window or after newer
    // edits, is still recognised and doesn't replace the editor's config.
    this._emittedJsons.push(JSON.stringify(normalizeConfig(this._config)));
    if (this._emittedJsons.length > 20) this._emittedJsons.shift();
    this._selfEmitting = true;
    try {
      // Hand HA a copy: it freezes the config it receives, which would make
      // our own (still edited) object read-only.
      fireEvent(this, "config-changed", { config: clone(this._config) });
    } finally {
      this._selfEmitting = false;
    }
  }

  getAreaOptions() {
    if (!this._registry) {
      return [];
    }
    return sortByLabel(this._registry.areas, (area) => getAreaName(area));
  }

  renderChipPreview(chip) {
    const areaIds = getConfigAreaIds(this._config);
    if (!this._hass || !this._registry || !areaIds.length) {
      return `<span class="panel-meta">${this._te("Preview unavailable")}</span>`;
    }
    const preview = buildChipModel(this._hass, this._registry, { areas: areaIds }, chip);
    return `
      <div class="chip-preview ${preview.active ? "chip-preview-active" : "chip-preview-inactive"}">
        <ha-icon icon="${htmlEscape(preview.icon)}"></ha-icon>
        <span>${htmlEscape(preview.text)}</span>
      </div>
    `;
  }

  // Compact panel-header preview: the rendered indicator button exactly as
  // it would appear on the card, plus a status pill. We ignore for_duration
  // here (pass an empty trueSince map) so users see the immediate rule
  // match rather than waiting out the hold timer.
  renderIndicatorPreview(indicator) {
    if (!this._hass) return "";
    const model = buildIndicatorModel(this._hass, this._config, indicator, {
      now: new Date(),
      trueSince: new Map(),
    });
    const rawActive = evaluateIndicatorRaw(indicator, this._hass, { now: new Date(), trueSince: new Map() });
    const styleParts = [`--indicator-color:${resolveColor(model.color)}`];
    if (model.iconSize) styleParts.push(`--aac-indicator-icon-size:${model.iconSize}px`);
    if (model.size) styleParts.push(`--aac-indicator-size:${model.size}px`);
    const speed = model.animationSpeed || 1;
    styleParts.push(`--aac-indicator-anim-duration:${(2.4 / Math.max(speed, 0.1)).toFixed(2)}s`);
    if (!rawActive && model.dim) {
      styleParts.push(`--aac-indicator-dim-opacity:${model.dimOpacity}`);
    }
    const classList = ["indicator", "indicator-preview"];
    if (model.animation && model.animation !== "none" && rawActive) {
      classList.push(`indicator--anim-${model.animation}`);
    }
    if (!rawActive && model.inactive === "dim") classList.push("indicator--dim");
    if (!rawActive && model.inactive === "show") classList.push("indicator--inactive-show");
    const badgeMarkup = model.badge && model.badge.text
      ? `<span class="indicator__badge" style="${model.badge.color ? `background:${htmlEscape(resolveColor(model.badge.color))}` : ""}">${htmlEscape(model.badge.text)}</span>`
      : "";
    const statusLabel = rawActive
      ? this._t("Active")
      : (model.inactive === "hide" ? this._t("Hidden") : (model.inactive === "dim" ? this._t("Dim") : this._t("Inactive")));
    const statusClass = rawActive ? "status-active" : "status-inactive";
    return `
      <div class="indicator-preview-wrap">
        <div
          class="${classList.join(" ")}"
          style="${htmlEscape(styleParts.join(";"))}"
        >
          <ha-icon class="indicator-icon" icon="${htmlEscape(model.icon)}"></ha-icon>
          ${badgeMarkup}
        </div>
        <span class="indicator-status-pill ${statusClass}">${htmlEscape(statusLabel)}</span>
      </div>
    `;
  }

  // Expanded-panel preview strip: shows which entity the rule resolves to
  // plus the live state so users can verify their rule at a glance.
  renderIndicatorPreviewInline(indicator) {
    if (!this._hass) {
      return `<p class="secondary panel-meta">${this._te("Preview unavailable — waiting for Home Assistant state.")}</p>`;
    }
    const representative = getIndicatorRepresentativeValue(indicator, this._hass);
    const rawActive = evaluateIndicatorRaw(indicator, this._hass, { now: new Date(), trueSince: new Map() });
    const duration = parseNumber(indicator.for_duration) ?? 0;
    const holdHint = duration > 0
      ? ` · ${this._te("hold {seconds}s before activating", { seconds: duration })}`
      : "";
    const entityLine = representative.entityId
      ? `<code>${htmlEscape(representative.entityId)}</code> = <code>${htmlEscape(String(representative.state ?? "—"))}</code>`
      : `<span class="panel-meta">${this._te("No entity resolved from the rule")}</span>`;
    const numericLine = representative.value !== undefined && representative.value !== null && representative.value !== ""
      ? ` (${this._te("numeric: {value}", { value: String(representative.value) })})`
      : "";
    return `
      <div class="indicator-preview-inline">
        <span class="indicator-preview-dot ${rawActive ? "dot-active" : "dot-inactive"}"></span>
        <span>${entityLine}${numericLine}</span>
        <span class="panel-meta">${rawActive ? this._te("rule matches") : this._te("rule does not match")}${holdHint}</span>
      </div>
    `;
  }

  _computeLabel(schemaItem) {
    const LABELS = {
      area: N_("Area"),
      title: N_("Title text"),
      icon: N_("Icon override"),
      icon_style: N_("Icon style"),
      entity_ids: N_("Entities"),
      hidden_when_zero: N_("Hide when zero/inactive"),
      use_light_color: N_("Use actual light colors"),
      temperature_unit: N_("Temperature unit"),
      active_color: N_("Active color"),
      entity_id: N_("Entity"),
      add_entity: N_("Select an entity to add"),
      show_all_entities: N_("Show all entities"),
      entity: N_("Entity (optional, default: the first entity)"),
      mode: N_("Show"),
      count_operator: N_("Count entities whose value"),
      count_value: N_("Value"),
      unit: N_("Unit (optional)"),
      decimals: N_("Decimals"),
      role: N_("Role"),
      color: N_("Color"),
      fan_speed_min: N_("Fast spin (seconds)"),
      fan_speed_max: N_("Slow spin (seconds)"),
      action: N_("Action"),
      navigation_path: N_("Navigation path"),
      url_path: N_("URL"),
      service: N_("Service"),
      service_data: N_("Service data"),
      value_threshold: N_("Min active value"),
      show_title: N_("Show title"),
      show_icon: N_("Show icon"),
      title_font_size: N_("Title size (px)"),
      icon_size: N_("Icon size (px)"),
      chips_margin: N_("Chips top margin (px)"),
      chips_gap: N_("Chips gap (px)"),
      chip_padding_top: N_("Chip padding top (px)"),
      chip_padding_right: N_("Chip padding right (px)"),
      chip_padding_bottom: N_("Chip padding bottom (px)"),
      chip_padding_left: N_("Chip padding left (px)"),
      chip_min_width: N_("Chip min width (px)"),
      chip_radius: N_("Chip radius (px)"),
      chip_gap: N_("Chip inner gap (px)"),
      chip_icon_size: N_("Chip icon (px)"),
      chip_text_size: N_("Chip text (px)"),
      indicator_gap: N_("Indicator gap (px)"),
      indicator_size: N_("Indicator size (px)"),
      indicator_radius: N_("Indicator radius (px)"),
      indicator_icon_size: N_("Indicator icon (px)"),
      name: N_("Name (optional)"),
      for_duration: N_("Must hold for (seconds)"),
      type: N_("Value type"),
      attribute: N_("Attribute (optional)"),
      aggregation: N_("Aggregation"),
      operator: N_("Operator"),
      value: N_("Value"),
      after: N_("After (HH:MM)"),
      before: N_("Before (HH:MM)"),
      inactive: N_("When inactive"),
      dim_opacity: N_("Dim opacity (0–1)"),
      animation: N_("Animation"),
      animation_speed: N_("Animation speed (x)"),
      tooltip: N_("Tooltip (supports {{state}}, {{value}}, {{attr.X}})"),
      size: N_("Indicator size (px)"),
      badge_text: N_("Badge text (supports {{state}}, {{value}}, {{attr.X}})"),
      badge_color: N_("Badge color"),
    };
    const label = LABELS[schemaItem.name];
    return label ? this._t(label) : schemaItem.name;
  }

  _getStylingTitleSchema(styling) {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    if (!styling.show_title) {
      return [{ name: "show_title", selector: { boolean: {} } }];
    }
    return [
      { name: "show_title", selector: { boolean: {} } },
      { type: "grid", name: "", schema: [
        { name: "title", selector: { text: {} } },
        { name: "title_font_size", selector: px(8, 80) },
      ]},
    ];
  }

  _getStylingIconSchema(styling) {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    if (!styling.show_icon) {
      return [{ name: "show_icon", selector: { boolean: {} } }];
    }
    return [
      { name: "show_icon", selector: { boolean: {} } },
      { type: "grid", name: "", schema: [
        { name: "icon_style", selector: { select: { mode: "dropdown", options: [
          { value: "plain", label: this._t("Plain (large, no background)") },
          { value: "boxed", label: this._t("Boxed (square, primary color)") },
        ] } } },
        { name: "icon_size", selector: px(12, 120) },
      ]},
      { name: "icon", selector: { icon: {} } },
    ];
  }

  _getStylingChipsSchema() {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    return [
      { type: "grid", name: "", schema: [
        { name: "chips_margin", selector: px(0, 80) },
        { name: "chips_gap", selector: px(0, 60) },
      ]},
      { type: "grid", name: "", schema: [
        { name: "chip_padding_top", selector: px(0, 60) },
        { name: "chip_padding_right", selector: px(0, 60) },
        { name: "chip_padding_bottom", selector: px(0, 60) },
        { name: "chip_padding_left", selector: px(0, 60) },
      ]},
      { type: "grid", name: "", schema: [
        { name: "chip_min_width", selector: px(0, 400) },
        { name: "chip_radius", selector: px(0, 999) },
        { name: "chip_gap", selector: px(0, 40) },
      ]},
      { type: "grid", name: "", schema: [
        { name: "chip_icon_size", selector: px(8, 80) },
        { name: "chip_text_size", selector: px(8, 60) },
      ]},
    ];
  }

  _getStylingIndicatorsSchema() {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    return [
      { type: "grid", name: "", schema: [
        { name: "indicator_gap", selector: px(0, 40) },
        { name: "indicator_size", selector: px(16, 120) },
        { name: "indicator_radius", selector: px(0, 999) },
        { name: "indicator_icon_size", selector: px(8, 80) },
      ]},
    ];
  }

  _getChipSchema(chip) {
    if (chip.type === "custom") return this._getCustomChipSchema(chip);
    const schema = [
      ...this._entityPickerItems(`${chip.id}:entities`, "entity_ids", {
        multiple: true,
        selected: chip.entity_ids,
        filter: (entityId, stateObj) => chipEntityMatchesType(chip.type, entityId, stateObj),
      }),
      { name: "icon", selector: { icon: {} } },
    ];
    if (["lights", "music", "lux"].includes(chip.type)) {
      schema.push({ name: "hidden_when_zero", selector: { boolean: {} } });
    }
    if (chip.type === "lights") {
      schema.push({ name: "use_light_color", selector: { boolean: {} } });
    }
    if (chip.type === "temperature") {
      const homeUnit = getTemperatureDisplayUnit(this._hass, null);
      schema.push({ name: "temperature_unit", selector: { select: { mode: "dropdown", options: [
        { value: "auto", label: this._t("Follow Home Assistant ({unit})", { unit: homeUnit }) },
        { value: "°C", label: this._t("Celsius (°C)") },
        { value: "°F", label: this._t("Fahrenheit (°F)") },
      ] } } });
    }
    return schema;
  }

  // Schema of a custom chip. Any entity can be chosen (the area's entities
  // are offered first, "Show all entities" lists everything); the attribute
  // and value pickers follow the first selected entity.
  _getCustomChipSchema(chip) {
    const first = (chip.entity_ids || [])[0] || "";
    const operator = chip.count_operator || "truthy";
    const schema = [
      ...this._entityPickerItems(`${chip.id}:entities`, "entity_ids", { multiple: true, selected: chip.entity_ids }),
      { type: "grid", name: "", schema: [
        { name: "name", selector: { text: {} } },
        { name: "icon", selector: { icon: {} } },
      ]},
      { name: "mode", selector: { select: { mode: "dropdown", options: [
        { value: "numeric", label: this._t("A number (average, sum, …)") },
        { value: "count",   label: this._t("A count of entities matching a condition") },
      ] } } },
      { name: "attribute", selector: first ? { attribute: { entity_id: first } } : { text: {} } },
    ];
    if (chip.mode === "count") {
      schema.push({ name: "count_operator", selector: { select: { mode: "dropdown", options: [
        { value: "truthy",   label: this._t("Is on / open / active") },
        { value: "falsy",    label: this._t("Is off / closed / inactive") },
        { value: "eq",       label: this._t("Equals") },
        { value: "ne",       label: this._t("Not equals") },
        { value: "in",       label: this._t("Is one of") },
        { value: "not_in",   label: this._t("Is not one of") },
        { value: "contains", label: this._t("Contains") },
        { value: "gt",       label: this._t("Greater than") },
        { value: "gte",      label: this._t("Greater or equal") },
        { value: "lt",       label: this._t("Less than") },
        { value: "lte",      label: this._t("Less or equal") },
      ] } } });
      if (CUSTOM_CHIP_NUMERIC_OPERATORS.includes(operator)) {
        schema.push({ name: "count_value", selector: { number: { mode: "box", step: 0.1 } } });
      } else {
        const valueSelector = this._getStateValueSelector({
          entity_id: first, attribute: chip.attribute, operator,
        });
        if (valueSelector) schema.push({ name: "count_value", selector: valueSelector });
      }
    } else {
      schema.push({ type: "grid", name: "", schema: [
        { name: "aggregation", selector: { select: { mode: "dropdown", options: [
          { value: "avg",   label: this._t("Average") },
          { value: "sum",   label: this._t("Sum") },
          { value: "min",   label: this._t("Minimum") },
          { value: "max",   label: this._t("Maximum") },
          { value: "first", label: this._t("First entity") },
        ] } } },
        { name: "decimals", selector: { number: { mode: "box", min: 0, max: 4, step: 1 } } },
      ]});
    }
    schema.push(
      { name: "unit", selector: { text: {} } },
      { name: "hidden_when_zero", selector: { boolean: {} } },
    );
    return schema;
  }

  // What the custom chip schema depends on; when it changes the chip form
  // is rebuilt so the right fields show up.
  _customChipKey(chip) {
    const first = (chip.entity_ids || [])[0] || "";
    return `${chip.mode}|${chip.count_operator}|${first}|${first ? chip.attribute || "" : ""}`;
  }

  // Keep `count_value` in the shape its operator needs (number, list or text).
  _coerceCustomChipValue(chip) {
    const operator = chip.count_operator || "truthy";
    const value = chip.count_value;
    if (CUSTOM_CHIP_NUMERIC_OPERATORS.includes(operator)) {
      chip.count_value = parseNumber(Array.isArray(value) ? value[0] : value) ?? "";
    } else if (operator === "in" || operator === "not_in") {
      chip.count_value = Array.isArray(value)
        ? value
        : String(value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
    } else if (operator === "truthy" || operator === "falsy") {
      chip.count_value = "";
    } else {
      chip.count_value = Array.isArray(value) ? value.join(", ") : (value ?? "");
    }
  }

  // Cancels a pending "Click again to reset" and restores the button label.
  _disarmReset() {
    if (!this._resetArmed) return;
    clearTimeout(this._resetArmed.timer);
    if (this._resetArmed.label) this._resetArmed.label.textContent = this._t("Reset to defaults");
    this._resetArmed = null;
  }

  // A temperature table that is still a built-in one follows the displayed
  // unit, so the rows show what the card really uses. Only the editor's own
  // copy changes here (nothing is emitted); the config is saved with the new
  // rows on the next edit.
  _syncTemperatureThresholds() {
    for (const chip of this._config?.chips || []) {
      if (chip.type !== "temperature") continue;
      const unit = getTemperatureDisplayUnit(this._hass, chip);
      if (thresholdsAreDefault("temperature", chip.thresholds) && !thresholdsAreDefault("temperature", chip.thresholds, unit)) {
        chip.thresholds = defaultThresholds("temperature", unit);
      }
    }
  }

  // Flags rows that are out of order and shows the hint, and shows the reset
  // button while the table differs from the built-in one, without touching
  // the DOM structure (the row being edited must keep its focus).
  _markThresholdOrder(chipIndex) {
    const section = this.shadowRoot.getElementById(`chip-${chipIndex}-threshold-section`);
    const chip = this._config.chips[chipIndex];
    const thresholds = chip?.thresholds;
    if (!section || !Array.isArray(thresholds)) return;
    const unit = chip.type === "temperature" ? getTemperatureDisplayUnit(this._hass, chip) : undefined;
    section.classList.toggle("threshold-section--modified", !thresholdsAreDefault(chip.type, thresholds, unit));
    let unsorted = false;
    section.querySelectorAll(".threshold-row").forEach((row) => {
      const index = Number(row.dataset.thresholdIndex);
      const outOfOrder = index > 0 && thresholds[index].value < thresholds[index - 1].value;
      row.classList.toggle("threshold-row--unsorted", outOfOrder);
      if (outOfOrder) unsorted = true;
    });
    section.classList.toggle("threshold-section--unsorted", unsorted);
  }

  // Schema of the "add indicator" picker. Entities that already have an
  // indicator are left out. In the area view every entity of a domain that has
  // ready-made indicator defaults is offered (plus anything whose name or
  // device class suggests a role); "Show all entities" offers everything.
  _getAddIndicatorSchema() {
    const used = new Set((this._config.activity_indicators || []).flatMap((ind) => toEntityList(ind.when?.entity_id)));
    return this._entityPickerItems("add-indicator", "add_entity", {
      filter: (entityId, stateObj, showAll) => {
        if (used.has(entityId)) return false;
        if (showAll) return true;
        return INDICATOR_DOMAINS.has(getDomain(entityId)) || Boolean(stateObj && detectIndicatorRole(entityId, stateObj));
      },
    });
  }

  // ── entity selectors scoped to the card's areas ─────────────────────────

  // Set of the entities in the card's areas, or null when that is unknown
  // (no area chosen, or the registry has not loaded yet).
  _areaEntitySet() {
    const areaIds = getConfigAreaIds(this._config);
    if (!this._hass || !this._registry || !areaIds.length) return null;
    let count = 0;
    for (const _id in this._hass.states) count++;
    const areaKey = areaIds.join(",");
    const cache = this._areaSetCache;
    if (cache && cache.registry === this._registry && cache.areaKey === areaKey && cache.count === count) {
      return cache.set;
    }
    const set = new Set(getAreasEntityIds(this._hass, this._registry, areaIds));
    this._areaSetCache = { registry: this._registry, areaKey, count, set };
    return set;
  }

  // Schema items for an entity selector plus its "Show all entities" switch.
  // `scopeKey` identifies the selector; the switch state is kept per key for
  // the editor session and is never saved in the card config.
  _entityPickerItems(scopeKey, name, { multiple = false, selected = [], filter } = {}) {
    const list = entityPickerList({
      states: this._hass?.states,
      areaEntityIds: this._areaEntitySet(),
      showAll: this._showAllKeys.has(scopeKey),
      selected,
      filter,
    });
    const entity = {};
    if (multiple) entity.multiple = true;
    if (list) entity.include_entities = list;
    return [
      { name, selector: { entity } },
      { name: SHOW_ALL_FIELD, selector: { boolean: {} } },
    ];
  }

  _withShowAll(scopeKey, data) {
    return { ...data, [SHOW_ALL_FIELD]: this._showAllKeys.has(scopeKey) };
  }

  _stripShowAll(value) {
    const { [SHOW_ALL_FIELD]: _switch, ...rest } = value || {};
    return rest;
  }

  // Handles a flip of the switch in a form: updates the state, swaps the
  // selector's list in place (no re-render, so focus stays) and returns true.
  // Returns false when the change was something else.
  _applyShowAllChange(form, scopeKey, value, rebuildSchema) {
    const on = Boolean(value?.[SHOW_ALL_FIELD]);
    if (on === this._showAllKeys.has(scopeKey)) return false;
    if (on) this._showAllKeys.add(scopeKey); else this._showAllKeys.delete(scopeKey);
    form.schema = rebuildSchema();
    form.data = { ...value, [SHOW_ALL_FIELD]: on };
    return true;
  }

  // Returns the ha-form schema for a single rule node (state / numeric /
  // time / group). The `rule.type` drives which fields show up so that
  // changing the type rebuilds the form on the next render.
  _getRuleSchema(rule, scopeKey) {
    const RULE_TYPES = [
      { value: "state",   label: this._t("Text") },
      { value: "numeric", label: this._t("Number") },
      { value: "time",    label: this._t("Time of day") },
      { value: "and",     label: this._t("Group: all of (AND)") },
      { value: "or",      label: this._t("Group: any of (OR)") },
      { value: "not",     label: this._t("Group: NOT") },
    ];
    const schema = [
      { name: "type", selector: { select: { mode: "dropdown", options: RULE_TYPES } } },
    ];
    // Attribute picker lists the real attributes of the first selected
    // entity; free text only until an entity is chosen.
    const firstEntity = toEntityList(rule.entity_id)[0] || "";
    const attributeSelector = firstEntity
      ? { attribute: { entity_id: firstEntity } }
      : { text: {} };
    if (rule.type === "state") {
      schema.push(
        ...this._entityPickerItems(scopeKey, "entity_id", { multiple: true, selected: toEntityList(rule.entity_id) }),
        { name: "attribute", selector: attributeSelector },
        { name: "aggregation", selector: { select: { mode: "dropdown", options: [
          { value: "any",  label: this._t("Any entity matches") },
          { value: "all",  label: this._t("All entities match") },
          { value: "none", label: this._t("No entity matches") },
        ] } } },
        { name: "operator", selector: { select: { mode: "dropdown", options: [
          { value: "eq",       label: this._t("Equals") },
          { value: "ne",       label: this._t("Not equals") },
          { value: "in",       label: this._t("Is one of (comma-sep)") },
          { value: "not_in",   label: this._t("Is not one of (comma-sep)") },
          { value: "contains", label: this._t("Contains") },
          { value: "matches",  label: this._t("Matches regex") },
          { value: "truthy",   label: this._t("Is truthy (on / open / …)") },
          { value: "falsy",    label: this._t("Is falsy (off / closed / …)") },
        ] } } },
      );
      const valueSelector = this._getStateValueSelector(rule);
      if (valueSelector) schema.push({ name: "value", selector: valueSelector });
    } else if (rule.type === "numeric") {
      schema.push(
        ...this._entityPickerItems(scopeKey, "entity_id", { multiple: true, selected: toEntityList(rule.entity_id) }),
        { name: "attribute", selector: attributeSelector },
        { name: "aggregation", selector: { select: { mode: "dropdown", options: [
          { value: "any",   label: this._t("Any entity matches") },
          { value: "all",   label: this._t("All entities match") },
          { value: "none",  label: this._t("No entity matches") },
          { value: "sum",   label: this._t("Sum of all") },
          { value: "avg",   label: this._t("Average of all") },
          { value: "min",   label: this._t("Minimum") },
          { value: "max",   label: this._t("Maximum") },
          { value: "count", label: this._t("Count") },
        ] } } },
        { name: "operator", selector: { select: { mode: "dropdown", options: [
          { value: "gt",  label: this._t("Greater than") },
          { value: "gte", label: this._t("Greater or equal") },
          { value: "lt",  label: this._t("Less than") },
          { value: "lte", label: this._t("Less or equal") },
          { value: "eq",  label: this._t("Equals") },
          { value: "ne",  label: this._t("Not equals") },
        ] } } },
        { name: "value", selector: { number: { mode: "box", step: 0.1 } } },
      );
    } else if (rule.type === "time") {
      schema.push(
        { name: "after",  selector: { text: { type: "time" } } },
        { name: "before", selector: { text: { type: "time" } } },
      );
    }
    // Groups (and/or/not) are edited through their nested rules list,
    // which is rendered separately; the schema for the parent group
    // itself only carries the type selector.
    return schema;
  }

  // Selector for the `value` of a text (state) rule. With an entity chosen
  // the native state picker offers that entity's real states (free text is
  // still allowed); `is one of` uses its multi-select. Truthy / falsy need
  // no value, and regex / contains stay plain text.
  _getStateValueSelector(rule) {
    const operator = rule.operator || "eq";
    if (operator === "truthy" || operator === "falsy") return null;
    const firstEntity = toEntityList(rule.entity_id)[0] || "";
    if (!firstEntity || !["eq", "ne", "in", "not_in"].includes(operator)) {
      return { text: {} };
    }
    const state = { entity_id: firstEntity };
    if (rule.attribute) state.attribute = rule.attribute;
    if (operator === "in" || operator === "not_in") state.multiple = true;
    return { state };
  }

  // Everything the rule schema depends on besides the rule type; when it
  // changes, the open form needs a new schema (and a re-shaped value).
  _ruleSchemaKey(rule) {
    const first = toEntityList(rule.entity_id)[0] || "";
    return `${rule.type}|${first}|${rule.operator || ""}|${first ? rule.attribute || "" : ""}`;
  }

  // Flat ha-form value for a rule. `in` / `not_in` values are arrays when
  // the multi-select state picker is used, comma-separated text otherwise.
  _ruleToFormData(rule) {
    const operator = rule.operator || (rule.type === "numeric" ? "gt" : "eq");
    let value = this._serializeRuleValue(rule);
    if (rule.type === "state" && (operator === "in" || operator === "not_in")
      && this._getStateValueSelector({ ...rule, operator })?.state) {
      value = Array.isArray(rule.value)
        ? rule.value
        : this._parseRuleValue(value, operator);
    }
    return {
      type: rule.type || "state",
      entity_id: toEntityList(rule.entity_id),
      attribute: rule.attribute || "",
      aggregation: rule.aggregation || "any",
      operator,
      value,
      after: rule.after || "",
      before: rule.before || "",
    };
  }

  // Schema for a display_overrides entry condition (value type + entity
  // + optional attribute + operator + value). Mirrors the rule schema but
  // without aggregation / time / group options.
  _getMapEntrySchema(type, entityId, scopeKey) {
    const VALUE_TYPES = [
      { value: "numeric", label: this._t("Number") },
      { value: "state",   label: this._t("Text") },
    ];
    const schema = [
      { name: "type", selector: { select: { mode: "dropdown", options: VALUE_TYPES } } },
      ...this._entityPickerItems(scopeKey, "entity_id", { selected: [entityId] }),
      { name: "attribute", selector: entityId
        ? { attribute: { entity_id: entityId } }
        : { text: {} } },
    ];
    if (type === "numeric") {
      schema.push(
        { name: "operator", selector: { select: { mode: "dropdown", options: [
          { value: "gt",  label: this._t("Greater than") },
          { value: "gte", label: this._t("Greater or equal") },
          { value: "lt",  label: this._t("Less than") },
          { value: "lte", label: this._t("Less or equal") },
          { value: "eq",  label: this._t("Equals") },
          { value: "ne",  label: this._t("Not equals") },
        ] } } },
        { name: "value", selector: { number: { mode: "box", step: 0.1 } } },
      );
    } else {
      schema.push(
        { name: "operator", selector: { select: { mode: "dropdown", options: [
          { value: "eq",       label: this._t("Equals") },
          { value: "ne",       label: this._t("Not equals") },
          { value: "in",       label: this._t("Is one of (comma-sep)") },
          { value: "not_in",   label: this._t("Is not one of (comma-sep)") },
          { value: "contains", label: this._t("Contains") },
          { value: "matches",  label: this._t("Matches regex") },
          { value: "truthy",   label: this._t("Is truthy (on / open / …)") },
          { value: "falsy",    label: this._t("Is falsy (off / closed / …)") },
        ] } } },
        { name: "value", selector: { text: {} } },
      );
    }
    return schema;
  }

  // Schema for a conditional display override — same fields as the base
  // display but every field is optional (empty = use default). The
  // "inactive" dropdown includes an empty option to mean "use default".
  _getOverrideDisplaySchema() {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    return [
      { type: "grid", name: "", schema: [
        { name: "icon", selector: { icon: {} } },
        { name: "inactive", selector: { select: { mode: "dropdown", options: [
          { value: "",     label: this._t("(default)") },
          { value: "hide", label: this._t("Hide when inactive") },
          { value: "dim",  label: this._t("Dim when inactive") },
          { value: "show", label: this._t("Always show") },
        ] } } },
      ]},
      { type: "grid", name: "", schema: [
        { name: "size",      selector: px(12, 120) },
        { name: "icon_size", selector: px(8, 80) },
        { name: "dim_opacity", selector: { number: { mode: "box", min: 0, max: 1, step: 0.05 } } },
      ]},
      { type: "grid", name: "", schema: [
        { name: "animation", selector: { select: { mode: "dropdown", options: [
          { value: "",       label: this._t("(default)") },
          { value: "none",   label: this._t("None") },
          { value: "pulse",  label: this._t("Pulse") },
          { value: "spin",   label: this._t("Spin") },
          { value: "blink",  label: this._t("Blink") },
          { value: "bounce", label: this._t("Bounce") },
          { value: "shake",  label: this._t("Shake") },
        ] } } },
        { name: "animation_speed", selector: { number: { mode: "box", min: 0.25, max: 4, step: 0.05 } } },
      ]},
      { name: "tooltip", selector: { text: {} } },
    ];
  }

  // Schema for the "Display" panel of an indicator.
  _getIndicatorDisplaySchema() {
    const px = (min, max) => ({ number: { mode: "box", min, max, step: 1 } });
    return [
      { type: "grid", name: "", schema: [
        { name: "icon", selector: { icon: {} } },
        { name: "inactive", selector: { select: { mode: "dropdown", options: [
          { value: "hide", label: this._t("Hide when inactive") },
          { value: "dim",  label: this._t("Dim when inactive") },
          { value: "show", label: this._t("Always show") },
        ] } } },
      ]},
      { type: "grid", name: "", schema: [
        { name: "size",      selector: px(12, 120) },
        { name: "icon_size", selector: px(8, 80) },
        { name: "dim_opacity", selector: { number: { mode: "box", min: 0, max: 1, step: 0.05 } } },
      ]},
      { type: "grid", name: "", schema: [
        { name: "animation", selector: { select: { mode: "dropdown", options: [
          { value: "none",   label: this._t("None") },
          { value: "pulse",  label: this._t("Pulse") },
          { value: "spin",   label: this._t("Spin") },
          { value: "blink",  label: this._t("Blink") },
          { value: "bounce", label: this._t("Bounce") },
          { value: "shake",  label: this._t("Shake") },
        ] } } },
        { name: "animation_speed", selector: { number: { mode: "box", min: 0.25, max: 4, step: 0.05 } } },
      ]},
      { name: "tooltip", selector: { text: {} } },
    ];
  }

  // Markup for one action field: HA's native action editor, plus an
  // optional entity picker for the actions that act on an entity but have no
  // field for it in the native editor.
  // `gesture` ("tap_action" / "hold_action" / "double_tap_action") is only given for chips and
  // indicators: with action "none" they use the card's action, which gets a
  // hint when the card has one.
  _actionFormMarkup(id, action, gesture) {
    const needsEntity = ENTITY_ACTIONS.includes(action?.action);
    const cardAction = gesture ? this._config?.[gesture]?.action : "";
    const inherits = gesture && (!action?.action || action.action === "none")
      && cardAction && cardAction !== "none";
    return `<ha-form id="${id}"></ha-form>${needsEntity ? `<ha-form id="${id}-entity"></ha-form>` : ""}${
      inherits ? `<span class="secondary">${{
        tap_action: this._te("None: the card's tap action is used."),
        hold_action: this._te("None: the card's hold action is used."),
        double_tap_action: this._te("None: the card's double tap action is used."),
      }[gesture]}</span>` : ""
    }`;
  }

  // Wires an action field to HA's `ui_action` selector (the same editor the
  // built-in cards use). `getAction` / `setAction` read and store the
  // action object; the editor rebuilds when the action type changes.
  _setupActionForm(id, getAction, setAction) {
    this._setupForm(id, { action: getAction() }, [{ name: "action", selector: { ui_action: {} } }], (data) => {
      const prev = getAction();
      let next = data.action || { action: "none" };
      // Keep a chosen entity when switching between more-info and toggle
      // (the native editor drops keys it does not know).
      if (ENTITY_ACTIONS.includes(next.action) && ENTITY_ACTIONS.includes(prev?.action)
        && prev.entity && !next.entity) {
        next = { ...next, entity: prev.entity };
      }
      setAction(next);
      if (prev?.action !== next.action) this.render();
    });
    const scopeKey = `${id}:entity`;
    const entitySchema = () => this._entityPickerItems(scopeKey, "entity", { selected: [getAction()?.entity] });
    this._setupForm(`${id}-entity`, { entity: getAction()?.entity || "" }, entitySchema(), (data) => {
      const next = { ...getAction() };
      if (data.entity) next.entity = data.entity; else delete next.entity;
      setAction(next);
    }, { key: scopeKey, rebuild: entitySchema });
  }

  // `scope` ({ key, rebuild }) is given for forms with an entity selector
  // that has a "Show all entities" switch: `key` identifies the selector and
  // `rebuild()` returns the current schema.
  _setupForm(id, data, schema, onChange, scope) {
    const form = this.shadowRoot.getElementById(id);
    if (!form) return;
    form.hass = this._hass;
    form.data = scope ? this._withShowAll(scope.key, data) : data;
    form.schema = schema;
    form.computeLabel = (s) => this._computeLabel(s);
    form.addEventListener("value-changed", (e) => {
      if (this._suppressEvents) return;
      e.stopPropagation();
      if (scope) {
        if (this._applyShowAllChange(form, scope.key, e.detail.value, scope.rebuild)) return;
        onChange(this._stripShowAll(e.detail.value));
        return;
      }
      onChange(e.detail.value);
    });
  }

  // Wires one rule-sub-editor form. The caller passes the current rule;
  // onChange receives the normalized new rule object. Handles type changes
  // (e.g. state → numeric) by re-rendering so the schema updates.
  _bindRuleForm(formId, rule, scopeKey, onChange) {
    const form = this.shadowRoot.getElementById(formId);
    if (!form) return;
    const baseRule = rule || { type: "state" };
    let currentRule = baseRule;
    const schema = this._getRuleSchema(baseRule, scopeKey);
    // Flat form shape: the ha-form works in flat keys, so we serialize a
    // few rule fields into flat keys and round-trip them.
    const formValue = this._withShowAll(scopeKey, this._ruleToFormData(baseRule));
    let schemaKey = this._ruleSchemaKey({ ...baseRule, operator: formValue.operator });
    form.hass = this._hass;
    form.data = formValue;
    form.schema = schema;
    form.computeLabel = (s) => this._computeLabel(s);
    form.addEventListener("value-changed", (e) => {
      if (this._suppressEvents) return;
      e.stopPropagation();
      if (this._applyShowAllChange(form, scopeKey, e.detail.value, () => this._getRuleSchema(currentRule, scopeKey))) return;
      const data = this._stripShowAll(e.detail.value);
      const prevType = baseRule.type || "state";
      const newType = data.type || prevType;
      let newRule;
      if (newType === "time") {
        newRule = { type: "time", after: data.after || "", before: data.before || "" };
      } else if (newType === "numeric") {
        newRule = {
          type: "numeric",
          entity_id: toEntityList(data.entity_id),
          attribute: data.attribute || null,
          aggregation: data.aggregation || "any",
          operator: data.operator || "gt",
          value: parseNumber(data.value),
          for: parseNumber(baseRule.for) ?? 0,
        };
      } else if (newType === "and" || newType === "or") {
        newRule = { type: newType, rules: Array.isArray(baseRule.rules) ? baseRule.rules : [] };
      } else if (newType === "not") {
        newRule = { type: "not", rule: baseRule.rule || null };
      } else {
        newRule = {
          type: "state",
          entity_id: toEntityList(data.entity_id),
          attribute: data.attribute || null,
          aggregation: data.aggregation || "any",
          operator: data.operator || "eq",
          value: this._parseRuleValue(data.value, data.operator),
          for: parseNumber(baseRule.for) ?? 0,
        };
      }
      // Entity / operator / attribute changes alter which selectors apply
      // (attribute list, state picker, value field); refresh in place.
      const nextKey = this._ruleSchemaKey(newRule);
      if (nextKey !== schemaKey && newType === prevType) {
        schemaKey = nextKey;
        form.schema = this._getRuleSchema(newRule, scopeKey);
        form.data = this._withShowAll(scopeKey, this._ruleToFormData(newRule));
      }
      currentRule = newRule;
      onChange(newRule);
    });
  }

  // Serialize a rule's `value` into a text-field-friendly string. Arrays
  // become comma-separated. Used for state rules where `in`/`not_in` carry
  // list values.
  _serializeRuleValue(rule) {
    if (!rule) return "";
    const v = rule.value;
    if (Array.isArray(v)) return v.join(", ");
    if (v === null || v === undefined) return "";
    return String(v);
  }

  // Parse a text-field value back into the shape the rule expects.
  _parseRuleValue(raw, operator) {
    if (raw === null || raw === undefined) return "";
    const isList = operator === "in" || operator === "not_in";
    if (Array.isArray(raw)) {
      const items = raw.map((item) => String(item).trim()).filter(Boolean);
      return isList ? items : items.join(", ");
    }
    const text = String(raw).trim();
    if (!text) return "";
    if (isList) {
      return text.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return text;
  }

  // Color fields use HA's `ui_color` selector through ha-form, so they get
  // the native picker (theme colors, state color, none) and keep working
  // when the underlying component changes.
  _setupColorPicker(id, currentValue, defaultColor, onChange) {
    const form = this.shadowRoot.getElementById(id);
    if (!form) return;
    const options = { include_state: true, include_none: true };
    if (defaultColor) options.default_color = defaultColor;
    const label = form.dataset.label || this._t("Color");
    form.hass = this._hass;
    form.data = { color: currentValue || "" };
    form.schema = [{ name: "color", selector: { ui_color: options } }];
    form.computeLabel = () => label;
    form.addEventListener("value-changed", (e) => {
      if (this._suppressEvents) return;
      e.stopPropagation();
      onChange(e.detail.value?.color || "");
    });
  }

  renderChipButtons() {
    const areaIds = getConfigAreaIds(this._config);
    if (!areaIds.length || !this._hass || !this._registry) {
      return `<p class="secondary">${this._te("Select an area to see available chip types.")}</p>`;
    }
    // Custom chips can be added any number of times; presets only once.
    const available = Object.keys(CHIP_DEFINITIONS).filter(
      (type) => type === "custom" || !this._config.chips.some((chip) => chip.type === type)
    );
    return available
      .map((type) => `
        <ha-button appearance="filled" size="s" data-action="add-chip" data-type="${htmlEscape(type)}">
          <ha-icon icon="mdi:plus" slot="start"></ha-icon>
          ${htmlEscape(type === "custom" ? this._t("Custom chip") : this._t(CHIP_DEFINITIONS[type].label))}
        </ha-button>
      `)
      .join("");
  }

  renderThresholdRows(chip, chipIndex) {
    const supportsThresholds = ["temperature", "humidity", "lux"].includes(chip.type)
      || (chip.type === "custom" && chip.mode !== "count");
    if (!supportsThresholds) {
      return "";
    }
    return `
      <div class="threshold-section" id="chip-${chipIndex}-threshold-section">
        <div class="threshold-header">
          <span class="section-label">${this._te("Threshold colors")}${chip.type === "temperature" ? ` (${htmlEscape(getTemperatureDisplayUnit(this._hass, chip))})` : ""}</span>
          <span class="threshold-hint">${this._te("Rows are out of order")}</span>
          <ha-button class="threshold-sort" appearance="filled" size="s" data-action="sort-thresholds" data-chip-index="${chipIndex}">
            <ha-icon icon="mdi:sort-ascending" slot="start"></ha-icon>
            ${this._te("Sort by value")}
          </ha-button>
          ${DEFAULT_THRESHOLDS[chip.type] ? `
          <ha-button class="threshold-reset" appearance="plain" size="s" data-action="reset-thresholds" data-chip-index="${chipIndex}">
            <ha-icon icon="mdi:restore" slot="start"></ha-icon>
            <span class="reset-label">${this._te("Reset to defaults")}</span>
          </ha-button>` : ""}
          <ha-button appearance="filled" size="s" data-action="add-threshold" data-chip-index="${chipIndex}">
            <ha-icon icon="mdi:plus" slot="start"></ha-icon>
            ${this._te("Add row")}
          </ha-button>
        </div>
        ${(chip.thresholds || []).map((threshold, thresholdIndex) => `
          <div class="threshold-row" data-threshold-index="${thresholdIndex}">
            <div class="threshold-fields">
              <ha-form id="chip-${chipIndex}-threshold-${thresholdIndex}-value"></ha-form>
              <ha-form id="chip-${chipIndex}-threshold-${thresholdIndex}-color"></ha-form>
              <ha-form id="chip-${chipIndex}-threshold-${thresholdIndex}-icon" class="threshold-icon"></ha-form>
            </div>
            <ha-icon-button
              class="icon-button-danger"
              label="${this._te("Remove threshold")}"
              data-action="remove-threshold"
              data-chip-index="${chipIndex}"
              data-threshold-index="${thresholdIndex}"
              path="${MDI_PATH.delete}"
            ></ha-icon-button>
          </div>
        `).join("")}
      </div>
    `;
  }

  renderChipEditor(chip, chipIndex) {
    const isCustom = chip.type === "custom";
    const supportsCustomColor = isCustom || (chip.type === "music") || (chip.type === "lights" && !chip.use_light_color);
    const areaIds = getConfigAreaIds(this._config);
    const candidateIds = this._hass && this._registry && areaIds.length
      ? getChipCandidates(this._hass, this._registry, areaIds, chip.type)
      : [];
    const unselectedCount = candidateIds.filter((id) => !(chip.entity_ids || []).includes(id)).length;
    return `
      <ha-expansion-panel outlined>
        <div slot="header" class="panel-header">
          <div class="panel-heading">
            <span class="panel-title">${htmlEscape((isCustom && chip.name) || (CHIP_DEFINITIONS[chip.type]?.label ? this._t(CHIP_DEFINITIONS[chip.type].label) : chip.type))}</span>
            <span class="secondary">${this._tn("{count} entity", "{count} entities", chip.entity_ids.length)}</span>
          </div>
          ${this.renderChipPreview(chip)}
        </div>
        <div class="panel-content">
          <div class="toolbar">
            ${isCustom ? "" : `
            <ha-button appearance="filled" size="s" data-action="add-all-entities" data-chip-index="${chipIndex}" ${unselectedCount === 0 ? "disabled" : ""}>
              <ha-icon icon="mdi:playlist-plus" slot="start"></ha-icon>
              ${this._te("Add all entities")}${unselectedCount > 0 ? ` (${unselectedCount})` : ""}
            </ha-button>`}
            <span class="toolbar-spacer"></span>
            <ha-icon-button
              label="${this._te("Move up")}"
              data-action="move-chip-up"
              data-chip-index="${chipIndex}"
              ${chipIndex === 0 ? "disabled" : ""}
              path="${MDI_PATH.arrowUp}"
            ></ha-icon-button>
            <ha-icon-button
              label="${this._te("Move down")}"
              data-action="move-chip-down"
              data-chip-index="${chipIndex}"
              ${chipIndex === this._config.chips.length - 1 ? "disabled" : ""}
              path="${MDI_PATH.arrowDown}"
            ></ha-icon-button>
            <ha-icon-button
              class="icon-button-danger"
              label="${this._te("Remove chip")}"
              data-action="remove-chip"
              data-chip-index="${chipIndex}"
              path="${MDI_PATH.delete}"
            ></ha-icon-button>
          </div>
          <ha-form id="chip-${chipIndex}-form"></ha-form>
          ${supportsCustomColor ? `
            <ha-form id="chip-${chipIndex}-color" class="color-form" data-label="${this._te("Active color")}"></ha-form>
          ` : ""}
          ${this.renderThresholdRows(chip, chipIndex)}
          <div class="action-section">
            <span class="section-label">${this._te("Tap action")}</span>
            ${this._actionFormMarkup(`chip-${chipIndex}-tap-form`, chip.tap_action, "tap_action")}
          </div>
          <div class="action-section">
            <span class="section-label">${this._te("Hold action")}</span>
            ${this._actionFormMarkup(`chip-${chipIndex}-hold-form`, chip.hold_action, "hold_action")}
          </div>
          <div class="action-section">
            <span class="section-label">${this._te("Double tap action")}</span>
            ${this._actionFormMarkup(`chip-${chipIndex}-double-tap-form`, chip.double_tap_action, "double_tap_action")}
          </div>
        </div>
      </ha-expansion-panel>
    `;
  }

  renderIndicatorEditor(indicator, indicatorIndex) {
    // Title: explicit name > first entity friendly name > "Indicator N".
    const firstEntity = toEntityList(indicator.when?.entity_id)[0] || indicator.entity_id || "";
    const displayTitle = indicator.name
      || (firstEntity ? getEntityLabel(this._hass, firstEntity) : this._t("Indicator {number}", { number: indicatorIndex + 1 }));
    const conditionCount = (indicator.and_if || []).length;
    const iconHint = indicator.display?.icon || "mdi:circle";

    const whenSection = this._renderRuleNodeEditor(`indicator-${indicatorIndex}-when`, indicator.when, {
      heading: this._t("When (trigger)"),
      path: `when`,
    });
    const andIfSection = (indicator.and_if || []).map((rule, ri) =>
      this._renderRuleNodeEditor(`indicator-${indicatorIndex}-andif-${ri}`, rule, {
        heading: this._t("Condition {number}", { number: ri + 1 }),
        path: `and_if.${ri}`,
        removable: true,
        removeAction: "remove-indicator-condition",
        removeData: { indicatorIndex, conditionIndex: ri },
      })
    ).join("");

    const overridesMarkup = (indicator.display?.display_overrides || []).map((entry, oi) => `
      <ha-expansion-panel outlined class="override-panel">
        <div slot="header" class="override-header">
          <span class="override-title">${this._te("Override {number}", { number: oi + 1 })}</span>
          <ha-icon-button
            class="icon-button-danger"
            label="${this._te("Remove override")}"
            data-action="remove-display-override"
            data-indicator-index="${indicatorIndex}"
            data-entry-index="${oi}"
            path="${MDI_PATH.delete}"
          ></ha-icon-button>
        </div>
        <div class="override-content">
          <span class="section-sublabel">${this._te("Condition")}</span>
          <ha-form id="indicator-${indicatorIndex}-override-${oi}-match-form"></ha-form>
          <span class="section-sublabel">${this._te("Display overrides (leave empty to use defaults)")}</span>
          <ha-form id="indicator-${indicatorIndex}-override-${oi}-display-form"></ha-form>
          <ha-form id="indicator-${indicatorIndex}-override-${oi}-color" class="color-form" data-label="${this._te("Color override")}"></ha-form>
          <ha-form id="indicator-${indicatorIndex}-override-${oi}-badge-form"></ha-form>
          <ha-form id="indicator-${indicatorIndex}-override-${oi}-badge-color" class="color-form" data-label="${this._te("Badge color override")}"></ha-form>
        </div>
      </ha-expansion-panel>
    `).join("");

    return `
      <ha-expansion-panel outlined>
        <div slot="header" class="panel-header">
          <div class="panel-heading">
            <span class="panel-title">
              <ha-icon icon="${htmlEscape(iconHint)}"></ha-icon>
              ${htmlEscape(displayTitle)}
            </span>
            <span class="secondary">
              ${conditionCount ? this._tn("{count} extra condition", "{count} extra conditions", conditionCount) : this._te("No extra conditions")}
            </span>
          </div>
          ${this.renderIndicatorPreview(indicator)}
        </div>
        <div class="panel-content">
          ${this.renderIndicatorPreviewInline(indicator)}
          <div class="toolbar">
            <span class="toolbar-spacer"></span>
            <ha-icon-button
              label="${this._te("Move up")}"
              data-action="move-indicator-up"
              data-indicator-index="${indicatorIndex}"
              ${indicatorIndex === 0 ? "disabled" : ""}
              path="${MDI_PATH.arrowUp}"
            ></ha-icon-button>
            <ha-icon-button
              label="${this._te("Move down")}"
              data-action="move-indicator-down"
              data-indicator-index="${indicatorIndex}"
              ${indicatorIndex === this._config.activity_indicators.length - 1 ? "disabled" : ""}
              path="${MDI_PATH.arrowDown}"
            ></ha-icon-button>
            <ha-icon-button
              class="icon-button-danger"
              label="${this._te("Remove indicator")}"
              data-action="remove-indicator"
              data-indicator-index="${indicatorIndex}"
              path="${MDI_PATH.delete}"
            ></ha-icon-button>
          </div>

          <ha-form id="indicator-${indicatorIndex}-basic-form"></ha-form>

          <div class="rule-section">
            <span class="section-label">${this._te("When")}</span>
            <p class="secondary">${this._te("The primary trigger — the indicator shows when this rule is true.")}</p>
            ${whenSection}
          </div>

          <div class="rule-section">
            <div class="threshold-header">
              <span class="section-label">${this._te("And if (optional)")}</span>
              <ha-button appearance="filled" size="s" data-action="add-indicator-condition" data-indicator-index="${indicatorIndex}">
                <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                ${this._te("Add condition")}
              </ha-button>
            </div>
            <p class="secondary">${this._te("Every extra condition must also be true for the indicator to show.")}</p>
            ${andIfSection}
          </div>

          <div class="rule-section">
            <span class="section-label">${this._te("Display (defaults)")}</span>
            <ha-form id="indicator-${indicatorIndex}-display-form"></ha-form>
            <ha-form id="indicator-${indicatorIndex}-color" class="color-form" data-label="${this._te("Base color")}"></ha-form>
            <ha-form id="indicator-${indicatorIndex}-badge-form"></ha-form>
            <ha-form id="indicator-${indicatorIndex}-badge-color" class="color-form" data-label="${this._te("Badge color")}"></ha-form>
          </div>

          <div class="rule-section">
            <div class="threshold-header">
              <span class="section-label">${this._te("Conditional display (optional)")}</span>
              <ha-button appearance="filled" size="s" data-action="add-display-override" data-indicator-index="${indicatorIndex}">
                <ha-icon icon="mdi:plus" slot="start"></ha-icon>
                ${this._te("Add override")}
              </ha-button>
            </div>
            <p class="secondary">${this._te("Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.")}</p>
            ${overridesMarkup}
          </div>

          <div class="action-section">
            <span class="section-label">${this._te("Tap action")}</span>
            ${this._actionFormMarkup(`indicator-${indicatorIndex}-tap-form`, indicator.tap_action, "tap_action")}
          </div>
          <div class="action-section">
            <span class="section-label">${this._te("Hold action")}</span>
            ${this._actionFormMarkup(`indicator-${indicatorIndex}-hold-form`, indicator.hold_action, "hold_action")}
          </div>
          <div class="action-section">
            <span class="section-label">${this._te("Double tap action")}</span>
            ${this._actionFormMarkup(`indicator-${indicatorIndex}-double-tap-form`, indicator.double_tap_action, "double_tap_action")}
          </div>
        </div>
      </ha-expansion-panel>
    `;
  }

  // Renders a single rule-node editor (used by When and by each And-if
  // condition). Produces the DOM skeleton — bindings are attached
  // separately in the render() pass.
  _renderRuleNodeEditor(id, rule, opts) {
    const removeBtn = opts && opts.removable ? `
      <ha-icon-button
        class="icon-button-danger"
        label="${this._te("Remove")}"
        data-action="${htmlEscape(opts.removeAction)}"
        data-indicator-index="${opts.removeData.indicatorIndex}"
        data-condition-index="${opts.removeData.conditionIndex}"
        path="${MDI_PATH.delete}"
      ></ha-icon-button>
    ` : "";
    // Group rules (and/or/not) need their own nested editors; we show a
    // hint for now so the card never silently drops them. Users who want
    // the full power of nested groups can still edit via YAML.
    const isGroup = rule && (rule.type === "and" || rule.type === "or" || rule.type === "not");
    const groupHint = isGroup
      ? `<p class="secondary">${this._te("Nested group — edit child rules via YAML for now.")}</p>`
      : "";
    return `
      <div class="rule-row">
        <div class="rule-row-header">
          <span class="section-sublabel">${htmlEscape(opts?.heading || this._t("Rule"))}</span>
          ${removeBtn}
        </div>
        <ha-form id="${htmlEscape(id)}-form"></ha-form>
        ${groupHint}
      </div>
    `;
  }

  // Coalesce multiple synchronous render() calls (setConfig + several
  // form-change handlers in the same tick) into a single DOM rebuild via
  // requestAnimationFrame. Keeps the editor responsive under rapid
  // interaction without the ping-pong of repeated innerHTML rewrites.
  render() {
    if (!this.shadowRoot || this._rendering) return;
    if (this._renderRAF) return;
    this._renderRAF = requestAnimationFrame(() => {
      this._renderRAF = null;
      this._doRender();
    });
  }

  _doRender() {
    if (!this.shadowRoot || this._rendering) {
      return;
    }
    this._rendering = true;
    this._syncTemperatureThresholds();

    // Preserve focus + selection across the innerHTML rebuild so typing
    // in an override / badge / tooltip input doesn't blur and scroll the
    // modal on every keystroke-triggered re-render.
    const focusInfo = this._saveFocus();

    const expandedPanels = new Set();
    this.shadowRoot.querySelectorAll("ha-expansion-panel").forEach((panel, index) => {
      if (panel.expanded) {
        expandedPanels.add(index);
      }
    });

    const selectedAreaIds = getConfigAreaIds(this._config);
    const areaSelected = selectedAreaIds.length > 0;
    // Each slot is rendered as its own <ha-form> area selector so the user
    // can swap the value any time. When no area is selected yet we still show
    // one empty slot so the user has somewhere to pick an area. When the
    // "Add area" button was clicked we append an extra empty slot.
    const areaSlots = selectedAreaIds.length === 0
      ? [""]
      : (this._addingArea ? [...selectedAreaIds, ""] : [...selectedAreaIds]);
    const showAddButton = areaSelected && !this._addingArea;

    const areaRowsMarkup = areaSlots.map((value, index) => {
      const showRemove = areaSlots.length > 1;
      return `
        <div class="area-row">
          <ha-form id="area-form-${index}" class="area-row-form"></ha-form>
          ${showRemove ? `
            <ha-icon-button
              class="icon-button-danger"
              label="${this._te("Remove area")}"
              data-action="remove-area"
              data-area-index="${index}"
              path="${MDI_PATH.delete}"
            ></ha-icon-button>
          ` : ""}
        </div>
      `;
    }).join("");

    this.shadowRoot.innerHTML = `
      <style>${this.styles()}</style>
      <div class="card-config">
        <div class="area-list">${areaRowsMarkup}</div>
        ${showAddButton ? `
          <div class="area-add-row">
            <ha-button appearance="filled" size="s" data-action="show-add-area">
              <ha-icon icon="mdi:plus" slot="start"></ha-icon>
              ${this._te("Add area")}
            </ha-button>
          </div>
        ` : ""}
        <p class="secondary">
          ${this._registryLoaded
            ? (areaSelected
                ? this._te("The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.")
                : this._te("Choose an area first. The remaining settings will appear after selection."))
            : this._te("Loading the Home Assistant area registry…")}
        </p>

        ${areaSelected ? `
          <ha-expansion-panel outlined>
            <div slot="header" class="panel-header">
              <div class="panel-heading">
                <span class="panel-title">${this._te("Card actions")}</span>
                <span class="secondary">${this._te("Tap, hold & double tap actions for the whole card")}</span>
              </div>
            </div>
            <div class="panel-content">
              <div class="action-section">
                <span class="section-label">${this._te("Tap action")}</span>
                ${this._actionFormMarkup("card-tap-form", this._config.tap_action)}
              </div>
              <div class="action-section">
                <span class="section-label">${this._te("Hold action")}</span>
                ${this._actionFormMarkup("card-hold-form", this._config.hold_action)}
              </div>
              <div class="action-section">
                <span class="section-label">${this._te("Double tap action")}</span>
                ${this._actionFormMarkup("card-double-tap-form", this._config.double_tap_action)}
              </div>
            </div>
          </ha-expansion-panel>

          <ha-expansion-panel outlined>
            <div slot="header" class="panel-header">
              <div class="panel-heading">
                <span class="panel-title">${this._te("Advanced styling")}</span>
                <span class="secondary">${this._te("Customize sizes, colors and spacing")}</span>
              </div>
            </div>
            <div class="panel-content">
              <p class="secondary">${this._te("Leave a value empty to use the built-in default.")}</p>

              <ha-form id="styling-title-form"></ha-form>
              ${this._config.styling.show_title ? `
                <ha-form id="styling-title-color" class="color-form" data-label="${this._te("Title color")}"></ha-form>
              ` : ""}

              <ha-form id="styling-icon-form"></ha-form>
              ${this._config.styling.show_icon ? `
                <ha-form id="styling-icon-color" class="color-form" data-label="${this._te("Icon color")}"></ha-form>
              ` : ""}

              <div class="styling-group">
                <span class="section-label">${this._te("Chips")}</span>
              </div>
              <ha-form id="styling-chips-form"></ha-form>

              <div class="styling-group">
                <span class="section-label">${this._te("Activity indicators")}</span>
              </div>
              <ha-form id="styling-indicators-form"></ha-form>
            </div>
          </ha-expansion-panel>

          <div class="section-header">
            <span class="section-label">${this._te("Chips")}</span>
            <div class="button-row">${this.renderChipButtons()}</div>
          </div>
          <p class="secondary">${this._te("Chip order controls the visual order on the card. Each chip type can be added once.")}</p>
        ` : ""}

        ${areaSelected ? (this._config.chips || []).map((chip, i) => this.renderChipEditor(chip, i)).join("") : ""}

        ${areaSelected ? `
          <div class="section-header">
            <span class="section-label">${this._te("Activity Indicators")}</span>
          </div>
          <p class="secondary">${this._te("Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.")}</p>
        ` : ""}

        ${areaSelected ? (this._config.activity_indicators || []).map((ind, i) => this.renderIndicatorEditor(ind, i)).join("") : ""}

        ${areaSelected ? `
          <div class="add-indicator-row">
            <ha-form id="add-indicator-form"></ha-form>
          </div>
        ` : ""}
      </div>
    `;

    // Listeners are bound once in connectedCallback — no need to
    // remove/re-add on every render.

    this._suppressEvents = true;

    areaSlots.forEach((value, index) => {
      this._setupForm(`area-form-${index}`, { area: value || "" }, [
        { name: "area", selector: { area: {} } },
      ], (data) => {
        this.handleAreaSlotChange(index, data.area || "");
      });
    });

    if (areaSelected) {
      const applyStylingNumericData = (data) => {
        for (const key of STYLING_NUMERIC_KEYS) {
          if (key in data) this._config.styling[key] = parseNumber(data[key]);
        }
      };

      // Title group: show/hide toggle + title text + title size.
      this._setupForm("styling-title-form",
        {
          show_title: this._config.styling.show_title !== false,
          title: this._config.title || "",
          title_font_size: this._config.styling.title_font_size,
        },
        this._getStylingTitleSchema(this._config.styling),
        (data) => {
          const prevShowTitle = this._config.styling.show_title;
          if ("show_title" in data) this._config.styling.show_title = data.show_title !== false;
          if ("title" in data) this._config.title = data.title || "";
          applyStylingNumericData(data);
          this.emitConfig();
          if (prevShowTitle !== this._config.styling.show_title) this.render();
        },
      );

      if (this._config.styling.show_title) {
        this._setupColorPicker("styling-title-color", this._config.styling.title_color, "", (value) => {
          this._config.styling.title_color = value;
          this.emitConfig();
        });
      }

      // Icon group: show/hide toggle + style + size + icon override.
      this._setupForm("styling-icon-form",
        {
          show_icon: this._config.styling.show_icon !== false,
          icon_style: this._config.icon_style || "plain",
          icon_size: this._config.styling.icon_size,
          icon: this._config.icon || "",
        },
        this._getStylingIconSchema(this._config.styling),
        (data) => {
          const prevShowIcon = this._config.styling.show_icon;
          if ("show_icon" in data) this._config.styling.show_icon = data.show_icon !== false;
          if ("icon_style" in data) this._config.icon_style = data.icon_style || "plain";
          if ("icon" in data) this._config.icon = data.icon || "";
          applyStylingNumericData(data);
          this.emitConfig();
          if (prevShowIcon !== this._config.styling.show_icon) this.render();
        },
      );

      if (this._config.styling.show_icon) {
        this._setupColorPicker("styling-icon-color", this._config.styling.icon_color, "", (value) => {
          this._config.styling.icon_color = value;
          this.emitConfig();
        });
      }

      // Chips styling group.
      this._setupForm("styling-chips-form",
        { ...this._config.styling },
        this._getStylingChipsSchema(),
        (data) => {
          applyStylingNumericData(data);
          this.emitConfig();
        },
      );

      // Activity indicators styling group.
      this._setupForm("styling-indicators-form",
        { ...this._config.styling },
        this._getStylingIndicatorsSchema(),
        (data) => {
          applyStylingNumericData(data);
          this.emitConfig();
        },
      );

      for (const kind of ["tap", "hold", "double-tap"]) {
        const key = `${kind.replace("-", "_")}_action`;
        this._setupActionForm(`card-${kind}-form`, () => this._config[key], (next) => {
          this._config[key] = next;
          this.emitConfig();
        });
      }

      this._config.chips.forEach((chip, i) => {
        this._setupForm(`chip-${i}-form`, chip, this._getChipSchema(chip), (data) => {
          const target = this._config.chips[i];
          const prevUseLightColor = target.use_light_color;
          const prevCustomKey = target.type === "custom" ? this._customChipKey(target) : "";
          const prevUnit = target.temperature_unit;
          Object.assign(target, data);
          // Re-render when the toggle flips so the color picker appears/disappears.
          let rebuild = data.use_light_color !== undefined && data.use_light_color !== prevUseLightColor;
          // A new unit changes the built-in threshold rows and the header.
          if (target.type === "temperature" && target.temperature_unit !== prevUnit) rebuild = true;
          if (target.type === "custom") {
            this._coerceCustomChipValue(target);
            // Mode / condition / entity changes alter which fields apply.
            if (this._customChipKey(target) !== prevCustomKey) rebuild = true;
          }
          this.emitConfig();
          if (rebuild) this.render();
        }, { key: `${chip.id}:entities`, rebuild: () => this._getChipSchema(this._config.chips[i]) });
        if ((chip.type === "custom") || (chip.type === "music") || (chip.type === "lights" && !chip.use_light_color)) {
          const def = CHIP_DEFINITIONS[chip.type]?.activeColor || "#43b581";
          this._setupColorPicker(`chip-${i}-color`, chip.active_color, def, (value) => {
            this._config.chips[i].active_color = value;
            this.emitConfig();
          });
        }
        if (Array.isArray(chip.thresholds)) {
          chip.thresholds.forEach((threshold, ti) => {
            // Value and color side by side, icon below; the CSS grid keeps
            // the spacing equal and wraps on narrow screens. Each field only
            // writes its own property.
            this._setupForm(
              `chip-${i}-threshold-${ti}-value`,
              { value: threshold.value },
              [{ name: "value", selector: { number: { mode: "box", step: 0.1 } } }],
              (data) => {
                // No sorting or re-render while typing (that would drop the
                // field's focus and make the row jump); the "Sort by value"
                // button applies the order. An empty field keeps the last
                // valid number.
                const numeric = parseNumber(data.value);
                if (numeric === null) return;
                this._config.chips[i].thresholds[ti].value = numeric;
                this.emitConfig();
                this._markThresholdOrder(i);
              },
            );
            this._setupForm(
              `chip-${i}-threshold-${ti}-color`,
              { color: threshold.color || "" },
              [{ name: "color", selector: { ui_color: { include_state: true, include_none: true, default_color: "#43b581" } } }],
              (data) => {
                this._config.chips[i].thresholds[ti].color = data.color || "";
                this.emitConfig();
                this._markThresholdOrder(i);
              },
            );
            this._setupForm(
              `chip-${i}-threshold-${ti}-icon`,
              { icon: threshold.icon || "" },
              [{ name: "icon", selector: { icon: {} } }],
              (data) => {
                this._config.chips[i].thresholds[ti].icon = data.icon || "";
                this.emitConfig();
                this._markThresholdOrder(i);
              },
            );
          });
          this._markThresholdOrder(i);
        }
        this._setupActionForm(`chip-${i}-tap-form`, () => this._config.chips[i].tap_action, (next) => {
          this._config.chips[i].tap_action = next;
          this.emitConfig();
        });
        this._setupActionForm(`chip-${i}-hold-form`, () => this._config.chips[i].hold_action, (next) => {
          this._config.chips[i].hold_action = next;
          this.emitConfig();
        });
        this._setupActionForm(`chip-${i}-double-tap-form`, () => this._config.chips[i].double_tap_action, (next) => {
          this._config.chips[i].double_tap_action = next;
          this.emitConfig();
        });
      });

      const addIndicatorSchema = () => this._getAddIndicatorSchema();
      this._setupForm("add-indicator-form",
        { add_entity: "" },
        addIndicatorSchema(),
        (data) => {
          const entityId = data.add_entity || "";
          if (!entityId) return;
          if (!this._hass?.states?.[entityId]) return;
          const alreadyUsed = this._config.activity_indicators.some((ind) =>
            toEntityList(ind.when?.entity_id).includes(entityId)
          );
          if (alreadyUsed) return;
          const stateObj = this._hass.states[entityId];
          const defaults = getIndicatorDefaults(entityId, stateObj, this._hass);
          const newIndicator = normalizeIndicator({
            name: "",
            when: defaults.when,
            and_if: [],
            display: defaults.display,
            tap_action: { action: "more-info", entity: entityId },
            hold_action: { action: "none" },
            double_tap_action: { action: "none" },
            for_duration: 0,
            role: detectIndicatorRole(entityId, stateObj) || "movement",
            entity_id: entityId,
          });
          this._config.activity_indicators = [
            ...this._config.activity_indicators,
            newIndicator,
          ];
          this.emitConfig();
          this.render();
        },
        { key: "add-indicator", rebuild: addIndicatorSchema },
      );

      this._config.activity_indicators.forEach((indicator, i) => {
        // Basic: name + for_duration.
        this._setupForm(`indicator-${i}-basic-form`,
          {
            name: indicator.name || "",
            for_duration: parseNumber(indicator.for_duration) ?? 0,
          },
          [
            { name: "name", selector: { text: {} } },
            { name: "for_duration", selector: { number: { mode: "box", min: 0, max: 86400, step: 1 } } },
          ],
          (data) => {
            this._config.activity_indicators[i].name = data.name || "";
            this._config.activity_indicators[i].for_duration = parseNumber(data.for_duration) ?? 0;
            this.emitConfig();
          },
        );

        // When: rule node editor.
        {
          const prevType = (indicator.when?.type) || "state";
          this._bindRuleForm(`indicator-${i}-when-form`, indicator.when, `${indicator.id}:when`, (newRule) => {
            this._config.activity_indicators[i].when = newRule;
            this.emitConfig();
            if (newRule.type !== prevType) this.render();
          });
        }

        // And-if: one form per condition.
        (indicator.and_if || []).forEach((condRule, ri) => {
          const prevType = (condRule?.type) || "state";
          this._bindRuleForm(`indicator-${i}-andif-${ri}-form`, condRule, `${indicator.id}:andif:${ri}`, (newRule) => {
            this._config.activity_indicators[i].and_if[ri] = newRule;
            this.emitConfig();
            if (newRule.type !== prevType) this.render();
          });
        });

        // Display: icon/inactive/size/anim/tooltip.
        const display = indicator.display || {};
        this._setupForm(`indicator-${i}-display-form`,
          {
            icon: display.icon || "",
            inactive: display.inactive || "hide",
            size: parseNumber(display.size) ?? "",
            icon_size: parseNumber(display.icon_size) ?? "",
            dim_opacity: parseNumber(display.dim_opacity) ?? 0.3,
            animation: display.animation || "none",
            animation_speed: parseNumber(display.animation_speed) ?? 1,
            tooltip: display.tooltip || "",
          },
          this._getIndicatorDisplaySchema(),
          (data) => {
            const d = this._config.activity_indicators[i].display || {};
            d.icon = data.icon || "";
            d.inactive = data.inactive || "hide";
            d.size = parseNumber(data.size);
            d.icon_size = parseNumber(data.icon_size);
            d.dim_opacity = parseNumber(data.dim_opacity) ?? 0.3;
            d.animation = data.animation || "none";
            d.animation_speed = parseNumber(data.animation_speed) ?? 1;
            d.tooltip = data.tooltip || null;
            this._config.activity_indicators[i].display = d;
            this.emitConfig();
          },
        );

        this._setupColorPicker(`indicator-${i}-color`, display.color, "#43b581", (value) => {
          this._config.activity_indicators[i].display.color = value;
          this.emitConfig();
        });

        // Conditional display overrides.
        (display.display_overrides || []).forEach((entry, oi) => {
          // Match condition form.
          const matchType = entry.match?.type || "numeric";
          const matchScopeKey = `${indicator.id}:override:${oi}`;
          const matchSchema = this._getMapEntrySchema(matchType, entry.match?.entity_id || "", matchScopeKey);
          const matchFormId = `indicator-${i}-override-${oi}-match-form`;
          let matchEntity = entry.match?.entity_id || "";
          const prevMatchType = matchType;
          this._setupForm(matchFormId,
            {
              type: matchType,
              entity_id: entry.match?.entity_id || "",
              attribute: entry.match?.attribute || "",
              operator: entry.match?.operator || (matchType === "numeric" ? "gt" : "eq"),
              value: entry.match?.value ?? "",
            },
            matchSchema,
            (data) => {
              const e = this._config.activity_indicators[i].display.display_overrides[oi];
              if (!e) return;
              const m = e.match = e.match || {};
              m.type = data.type || "numeric";
              m.operator = data.operator || "gt";
              // Only set optional keys when they have values, so shape stays
              // identical after normalizeDisplay strips empty/missing fields.
              if (data.entity_id) m.entity_id = data.entity_id; else delete m.entity_id;
              if (data.attribute) m.attribute = data.attribute; else delete m.attribute;
              const numeric = parseNumber(data.value);
              m.value = numeric !== null && String(numeric) === String(data.value).trim()
                ? numeric
                : data.value;
              this.emitConfig();
              if (data.type !== prevMatchType) {
                this.render();
              } else if ((data.entity_id || "") !== matchEntity) {
                // New entity: the attribute picker must list its attributes.
                matchEntity = data.entity_id || "";
                const matchForm = this.shadowRoot.getElementById(matchFormId);
                if (matchForm) matchForm.schema = this._getMapEntrySchema(m.type, matchEntity, matchScopeKey);
              }
            },
            {
              key: matchScopeKey,
              rebuild: () => {
                const current = this._config.activity_indicators[i].display.display_overrides[oi]?.match || {};
                return this._getMapEntrySchema(current.type || "numeric", current.entity_id || "", matchScopeKey);
              },
            },
          );
          // Display override fields.
          this._setupForm(`indicator-${i}-override-${oi}-display-form`,
            {
              icon: entry.icon || "",
              inactive: entry.inactive || "",
              size: entry.size != null ? entry.size : "",
              icon_size: entry.icon_size != null ? entry.icon_size : "",
              dim_opacity: entry.dim_opacity != null ? entry.dim_opacity : "",
              animation: entry.animation || "",
              animation_speed: entry.animation_speed != null ? entry.animation_speed : "",
              tooltip: entry.tooltip || "",
            },
            this._getOverrideDisplaySchema(),
            (data) => {
              const e = this._config.activity_indicators[i].display.display_overrides[oi];
              if (!e) return;
              // Only persist meaningful values; delete empty/null keys so the
              // config stays in sync with normalizeDisplay's output (which
              // strips unset fields). Keeping this shape-stable prevents the
              // bounced-back config from differing and triggering a re-render
              // that would kill focus mid-typing.
              const setOrDelete = (key, value) => {
                if (value === null || value === undefined || value === "") delete e[key];
                else e[key] = value;
              };
              setOrDelete("icon", data.icon || "");
              setOrDelete("inactive", data.inactive || "");
              setOrDelete("size", parseNumber(data.size));
              setOrDelete("icon_size", parseNumber(data.icon_size));
              setOrDelete("dim_opacity", parseNumber(data.dim_opacity));
              setOrDelete("animation", data.animation || "");
              setOrDelete("animation_speed", parseNumber(data.animation_speed));
              setOrDelete("tooltip", data.tooltip || "");
              this.emitConfig();
            },
          );
          // Color override picker.
          this._setupColorPicker(`indicator-${i}-override-${oi}-color`, entry.color || "", "", (value) => {
            const e = this._config.activity_indicators[i].display.display_overrides[oi];
            if (!e) return;
            if (value) e.color = value;
            else delete e.color;
            this.emitConfig();
          });
          // Badge override.
          const oBadge = entry.badge || { text: "", color: "" };
          this._setupForm(`indicator-${i}-override-${oi}-badge-form`,
            { badge_text: oBadge.text || "" },
            [{ name: "badge_text", selector: { text: {} } }],
            (data) => {
              const e = this._config.activity_indicators[i].display.display_overrides[oi];
              if (!e) return;
              const text = (data.badge_text || "").trim();
              const color = e.badge?.color || "";
              e.badge = (text || color) ? { text, color } : null;
              this.emitConfig();
            },
          );
          this._setupColorPicker(`indicator-${i}-override-${oi}-badge-color`, oBadge.color || "", "", (value) => {
            const e = this._config.activity_indicators[i].display.display_overrides[oi];
            if (!e) return;
            const text = e.badge?.text || "";
            e.badge = (text || value) ? { text, color: value } : null;
            this.emitConfig();
          });
        });

        // Badge (optional).
        const badge = display.badge || { text: "", color: "" };
        this._setupForm(`indicator-${i}-badge-form`,
          { badge_text: badge.text || "" },
          [
            { name: "badge_text", selector: { text: {} } },
          ],
          (data) => {
            const text = (data.badge_text || "").trim();
            const color = this._config.activity_indicators[i].display.badge?.color || "";
            this._config.activity_indicators[i].display.badge = (text || color)
              ? { text, color }
              : null;
            this.emitConfig();
          },
        );
        this._setupColorPicker(`indicator-${i}-badge-color`, badge.color, "", (value) => {
          const d = this._config.activity_indicators[i].display;
          const text = d.badge?.text || "";
          d.badge = (text || value) ? { text, color: value } : null;
          this.emitConfig();
        });

        this._setupActionForm(`indicator-${i}-tap-form`, () => this._config.activity_indicators[i].tap_action, (next) => {
          this._config.activity_indicators[i].tap_action = next;
          this.emitConfig();
        });
        this._setupActionForm(`indicator-${i}-hold-form`, () => this._config.activity_indicators[i].hold_action, (next) => {
          this._config.activity_indicators[i].hold_action = next;
          this.emitConfig();
        });
        this._setupActionForm(`indicator-${i}-double-tap-form`, () => this._config.activity_indicators[i].double_tap_action, (next) => {
          this._config.activity_indicators[i].double_tap_action = next;
          this.emitConfig();
        });
      });
    }

    this._suppressEvents = false;

    this.shadowRoot.querySelectorAll("ha-expansion-panel").forEach((panel, index) => {
      if (expandedPanels.has(index)) {
        panel.expanded = true;
      }
    });

    this._rendering = false;
    this._restoreFocus(focusInfo);
  }

  // Best-effort capture of the currently focused input inside this
  // editor's shadow tree. We record the id of the nearest ancestor
  // element in our shadow root (usually an `<ha-form id="...">`) plus
  // the field name inside the form and the text-selection range, so the
  // rebuilt DOM can re-focus the equivalent input.
  _saveFocus() {
    const info = { formId: null, fieldName: null, selStart: null, selEnd: null };
    try {
      let el = document.activeElement;
      const seen = new Set();
      while (el?.shadowRoot?.activeElement && !seen.has(el)) {
        seen.add(el);
        el = el.shadowRoot.activeElement;
      }
      if (!el) return info;
      if ("selectionStart" in el) {
        info.selStart = el.selectionStart;
        info.selEnd = el.selectionEnd;
      }
      // Walk up through shadow hosts to find the nearest element in our
      // own shadow root that carries an id (forms are the usual anchor).
      let node = el;
      while (node) {
        if (node.getAttribute && !info.fieldName) {
          const name = node.getAttribute("name");
          if (name) info.fieldName = name;
        }
        const root = node.getRootNode && node.getRootNode();
        if (root === this.shadowRoot && node.id) {
          info.formId = node.id;
          break;
        }
        node = node.parentNode || (root && root.host) || null;
      }
    } catch (_) { /* ignore — focus is best-effort */ }
    return info;
  }

  _restoreFocus(info) {
    if (!info?.formId) return;
    // Defer a frame so ha-form has mounted its internal inputs.
    requestAnimationFrame(() => {
      try {
        const form = this.shadowRoot.getElementById(info.formId);
        if (!form) return;
        const byName = info.fieldName
          ? form.shadowRoot?.querySelector?.(`[name="${info.fieldName}"]`)
          : null;
        const target = byName
          || form.shadowRoot?.querySelector?.("input, textarea, ha-input, ha-select")
          || null;
        if (!target) return;
        if (typeof target.focus === "function") target.focus();
        const inner = ("selectionStart" in target)
          ? target
          : target.shadowRoot?.querySelector?.("input, textarea");
        if (inner && info.selStart != null && "setSelectionRange" in inner) {
          try { inner.setSelectionRange(info.selStart, info.selEnd); } catch (_) {}
        }
      } catch (_) { /* ignore */ }
    });
  }

  styles() {
    if (AdvancedAreaCardEditor._stylesCache) return AdvancedAreaCardEditor._stylesCache;
    const css = `
      :host {
        display: block;
        color: var(--primary-text-color);
      }
      .card-config {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .area-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .area-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .area-row-form {
        flex: 1;
        min-width: 0;
      }
      .area-row .icon-button-danger {
        color: var(--error-color, #ef5350);
        flex-shrink: 0;
      }
      .area-add-row {
        display: flex;
        justify-content: flex-start;
      }
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .section-label {
        font-size: 1rem;
        font-weight: 500;
        color: var(--primary-text-color);
      }
      .secondary {
        color: var(--secondary-text-color);
        font-size: 0.875rem;
        margin: 0;
      }
      ha-expansion-panel {
        --expansion-panel-summary-padding: 12px 16px;
        --expansion-panel-content-padding: 0;
        display: block;
      }
      .panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;
        padding: 4px 0;
      }
      .panel-heading {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .panel-title {
        font-size: 1rem;
        font-weight: 500;
        color: var(--primary-text-color);
      }
      .panel-content {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 16px;
        padding-top: 20px;
        border-top: 1px solid var(--divider-color);
      }
      .chip-preview {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border-radius: 18px;
        padding: 4px 10px;
        background: var(--secondary-background-color);
        font-size: 0.85rem;
        font-weight: 500;
      }
      .chip-preview ha-icon {
        --mdc-icon-size: 18px;
      }
      .chip-preview-active {
        color: var(--primary-text-color);
      }
      .chip-preview-inactive {
        color: var(--disabled-text-color, var(--secondary-text-color));
      }

      /* Indicator preview — mirrors the runtime indicator styling so
         users see exactly what will render on the card. Self-contained
         because the editor lives in its own shadow DOM. */
      .indicator-preview-wrap {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .indicator-preview {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: var(--aac-indicator-size, 32px);
        height: var(--aac-indicator-size, 32px);
        border-radius: var(--aac-indicator-radius, 999px);
        background: color-mix(in srgb, var(--indicator-color) 18%, var(--secondary-background-color));
        color: var(--indicator-color);
        --mdc-icon-size: var(--aac-indicator-icon-size, 16px);
        transition: opacity 180ms ease;
      }
      .indicator-preview.indicator--dim {
        opacity: var(--aac-indicator-dim-opacity, 0.3);
      }
      .indicator-preview .indicator__badge {
        position: absolute;
        top: -4px;
        right: -4px;
        min-width: 14px;
        height: 14px;
        padding: 0 4px;
        border-radius: 999px;
        background: var(--indicator-color);
        color: white;
        font-size: 10px;
        line-height: 14px;
        text-align: center;
      }
      .indicator-preview.indicator--anim-spin .indicator-icon {
        animation: aac-spin var(--aac-indicator-anim-duration, 2.4s) linear infinite;
      }
      .indicator-preview.indicator--anim-pulse {
        animation: aac-pulse var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      .indicator-preview.indicator--anim-blink {
        animation: aac-blink var(--aac-indicator-anim-duration, 2.4s) steps(2, start) infinite;
      }
      .indicator-preview.indicator--anim-bounce {
        animation: aac-bounce var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      .indicator-preview.indicator--anim-shake .indicator-icon {
        animation: aac-shake var(--aac-indicator-anim-duration, 2.4s) ease-in-out infinite;
      }
      @keyframes aac-spin  { to { transform: rotate(360deg); } }
      @keyframes aac-pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.15); } }
      @keyframes aac-blink { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }
      @keyframes aac-bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
      @keyframes aac-shake { 0%,100% { transform: translateX(0); } 25% { transform: translateX(-3px); } 75% { transform: translateX(3px); } }
      .indicator-status-pill {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        text-transform: uppercase;
        letter-spacing: 0.02em;
      }
      .indicator-status-pill.status-active {
        background: color-mix(in srgb, var(--success-color, #43b581) 22%, transparent);
        color: var(--success-color, #43b581);
      }
      .indicator-status-pill.status-inactive {
        background: var(--secondary-background-color);
        color: var(--secondary-text-color);
      }
      .indicator-preview-inline {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 8px;
        background: var(--secondary-background-color);
        font-size: 0.85rem;
        flex-wrap: wrap;
      }
      .indicator-preview-inline code {
        font-size: 0.85rem;
        padding: 1px 4px;
        border-radius: 4px;
        background: var(--primary-background-color);
      }
      .indicator-preview-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        flex-shrink: 0;
      }
      .indicator-preview-dot.dot-active {
        background: var(--success-color, #43b581);
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--success-color, #43b581) 25%, transparent);
      }
      .indicator-preview-dot.dot-inactive {
        background: var(--disabled-text-color, var(--secondary-text-color));
      }
      .button-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .toolbar-spacer {
        flex: 1;
      }
      .add-indicator-row {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        flex-wrap: wrap;
      }
      .add-indicator-row ha-form {
        flex: 1;
        min-width: 200px;
      }
      .threshold-section {
        display: flex;
        flex-direction: column;
        gap: 12px;
        border-top: 1px solid var(--divider-color);
        padding-top: 16px;
      }
      .threshold-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .threshold-row {
        display: flex;
        align-items: center;
        gap: 8px;
        border-left: 3px solid transparent;
        padding-left: 6px;
      }
      .threshold-row--unsorted {
        border-left-color: var(--warning-color, #ff9800);
      }
      .threshold-hint {
        display: none;
        flex: 1 1 auto;
        font-size: 12px;
        color: var(--warning-color, #ff9800);
      }
      .threshold-sort,
      .threshold-reset {
        display: none;
      }
      .threshold-section--modified .threshold-reset {
        display: inline-flex;
      }
      .threshold-section--unsorted .threshold-hint {
        display: block;
      }
      .threshold-section--unsorted .threshold-sort {
        display: inline-flex;
      }
      .threshold-row + .threshold-row {
        margin-top: 12px;
      }
      .threshold-fields {
        flex: 1 1 auto;
        min-width: 0;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px;
      }
      .threshold-fields .threshold-icon {
        grid-column: 1 / -1;
      }
      .threshold-row ha-icon-button {
        flex: 0 0 auto;
      }
      .override-panel {
        margin-bottom: 8px;
      }
      .override-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 100%;
      }
      .override-title {
        font-weight: 500;
        font-size: 14px;
      }
      .override-content {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 8px 0;
      }
      .rule-section {
        display: flex;
        flex-direction: column;
        gap: 10px;
        border-top: 1px solid var(--divider-color);
        padding-top: 16px;
      }
      .rule-row {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px 12px;
        border: 1px solid var(--divider-color);
        border-radius: 8px;
      }
      .rule-row-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .section-sublabel {
        font-weight: 500;
        font-size: 13px;
        color: var(--secondary-text-color);
      }
      .color-form {
        display: block;
      }
      .action-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        border-top: 1px solid var(--divider-color);
        padding-top: 16px;
      }
      .styling-group {
        margin-top: 8px;
        padding-top: 16px;
        border-top: 1px solid var(--divider-color);
      }
      .styling-group .section-label {
        display: block;
      }
      ha-button {
        cursor: pointer;
      }
      ha-button[disabled] {
        cursor: default;
      }
      ha-icon-button {
        --mdc-icon-button-size: 36px;
        --mdc-icon-size: 20px;
        color: var(--secondary-text-color);
        cursor: pointer;
      }
      ha-icon-button[disabled] {
        opacity: 0.4;
        cursor: default;
        pointer-events: none;
      }
      ha-icon-button.icon-button-danger {
        color: var(--error-color);
        --icon-primary-color: var(--error-color);
      }
      /* Fallback so ha-icon-button still looks like a button before upgrade. */
      ha-icon-button:not(:defined) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: var(--secondary-text-color);
        cursor: pointer;
        box-sizing: border-box;
      }
      ha-icon-button.icon-button-danger:not(:defined) {
        color: var(--error-color);
      }
      /* Fallback styling so buttons still look like buttons before the
         ha-button custom element has upgraded (or if it isn't registered). */
      ha-button:not(:defined) {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 36px;
        padding: 0 16px;
        border-radius: 18px;
        border: 1px solid var(--primary-color);
        background: var(--primary-color);
        color: var(--text-primary-color, #fff);
        font-family: var(--mdc-typography-button-font-family, var(--paper-font-body1_-_font-family, inherit));
        font-size: 0.875rem;
        font-weight: 500;
        cursor: pointer;
        user-select: none;
        box-sizing: border-box;
      }
      ha-button[size="s"]:not(:defined) {
        height: 32px;
        padding: 0 12px;
        font-size: 0.8125rem;
      }
      ha-button[appearance="filled"]:not(:defined) {
        background: var(--primary-color);
        color: var(--text-primary-color, #fff);
        border-color: var(--primary-color);
      }
      ha-button[appearance="outlined"]:not(:defined) {
        background: transparent;
        color: var(--primary-color);
        border-color: var(--primary-color);
      }
      ha-button[appearance="plain"]:not(:defined) {
        background: transparent;
        color: var(--primary-color);
        border-color: transparent;
      }
      ha-button[variant="danger"]:not(:defined) {
        color: var(--error-color);
      }
      ha-button[appearance="filled"][variant="danger"]:not(:defined) {
        background: var(--error-color);
        color: var(--text-primary-color, #fff);
        border-color: var(--error-color);
      }
      ha-button[appearance="outlined"][variant="danger"]:not(:defined) {
        background: transparent;
        color: var(--error-color);
        border-color: var(--error-color);
      }
      ha-button[disabled]:not(:defined) {
        opacity: 0.5;
        cursor: default;
        pointer-events: none;
      }
      ha-form {
        display: block;
      }
    `;
    AdvancedAreaCardEditor._stylesCache = css;
    return css;
  }

  // Called when an area selector changes. index is the slot index within
  // the rendered area list — it may be past the end of config.areas when it
  // refers to the pending "new" slot added by the Add area button (or the
  // initial empty slot shown before any area has been chosen).
  handleAreaSlotChange(index, newArea) {
    const existing = getConfigAreaIds(this._config);

    // Adding a new area (initial empty slot, or the pending "add" slot).
    if (index >= existing.length) {
      if (!newArea) return;
      if (existing.includes(newArea)) {
        // Duplicate — just collapse the pending slot.
        this._addingArea = false;
        this.render();
        return;
      }
      if (existing.length === 0) {
        // First area ever: start from a freshly normalized config so chips,
        // indicators, title and icon all reset cleanly.
        this._config = normalizeConfig({ type: DEFAULT_CARD_TYPE, areas: [newArea] });
        this._pendingIndicatorCandidate = "";
      } else {
        this._config.areas = [...existing, newArea];
        this._config.area = this._config.areas[0];
      }
      this._addingArea = false;
      this.emitConfig();
      this.render();
      return;
    }

    // Editing an existing slot.
    const current = existing[index];
    if (current === newArea) return;

    if (!newArea) {
      // User cleared the selector — drop that slot.
      const next = existing.filter((_, i) => i !== index);
      if (next.length === 0) {
        this._config = normalizeConfig({ type: DEFAULT_CARD_TYPE, areas: [] });
        this._pendingIndicatorCandidate = "";
        this._addingArea = false;
      } else {
        this._config.areas = next;
        this._config.area = next[0];
      }
      this.emitConfig();
      this.render();
      return;
    }

    if (existing.includes(newArea)) {
      // Duplicate — revert the UI to the current value.
      this.render();
      return;
    }

    const next = [...existing];
    next[index] = newArea;
    this._config.areas = next;
    this._config.area = next[0];
    this.emitConfig();
    this.render();
  }

  handleClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;

    if (action === "show-add-area") {
      if (this._addingArea) return;
      this._addingArea = true;
      this.render();
      return;
    }
    if (action === "remove-area") {
      const index = Number(button.dataset.areaIndex);
      if (!Number.isFinite(index) || index < 0) return;
      const existing = getConfigAreaIds(this._config);
      // Pending "new" slot sits just past the committed area list.
      if (this._addingArea && index === existing.length) {
        this._addingArea = false;
        this.render();
        return;
      }
      if (index >= existing.length) return;
      const next = existing.filter((_, i) => i !== index);
      if (next.length === 0) {
        // Removing the last committed area resets the editor entirely.
        this._config = normalizeConfig({ type: DEFAULT_CARD_TYPE, areas: [] });
        this._pendingIndicatorCandidate = "";
        this._addingArea = false;
      } else {
        this._config.areas = next;
        this._config.area = next[0];
      }
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "add-chip") {
      const type = button.dataset.type;
      if (type && CHIP_DEFINITIONS[type] && (type === "custom" || !this._config.chips.some((c) => c.type === type))) {
        this._config.chips = [...this._config.chips, createDefaultChip(type)];
        this.emitConfig();
        this.render();
      }
      return;
    }
    if (action === "remove-chip") {
      this._config.chips = this._config.chips.filter((_, i) => i !== Number(button.dataset.chipIndex));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "move-chip-up" || action === "move-chip-down") {
      const i = Number(button.dataset.chipIndex);
      this.moveItem(this._config.chips, i, i + (action === "move-chip-up" ? -1 : 1));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "add-all-entities") {
      const chipIndex = Number(button.dataset.chipIndex);
      const chip = this._config.chips[chipIndex];
      const areaIds = getConfigAreaIds(this._config);
      if (!chip || !this._hass || !this._registry || !areaIds.length) return;
      const candidates = getChipCandidates(this._hass, this._registry, areaIds, chip.type);
      chip.entity_ids = unique([...(chip.entity_ids || []), ...candidates]);
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "reset-thresholds") {
      const chipIndex = Number(button.dataset.chipIndex);
      const chip = this._config.chips[chipIndex];
      if (!chip) return;
      const label = button.querySelector(".reset-label");
      // First click arms the button, the second one (within a few seconds) resets.
      if (this._resetArmed?.button !== button) {
        this._disarmReset();
        if (label) label.textContent = this._t("Click again to reset");
        this._resetArmed = {
          button,
          label,
          timer: setTimeout(() => this._disarmReset(), RESET_CONFIRM_MS),
        };
        return;
      }
      this._disarmReset();
      chip.thresholds = defaultThresholds(chip.type, getTemperatureDisplayUnit(this._hass, chip));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "sort-thresholds") {
      const chip = this._config.chips[Number(button.dataset.chipIndex)];
      if (!chip || !Array.isArray(chip.thresholds)) return;
      chip.thresholds = [...chip.thresholds].sort((a, b) => a.value - b.value);
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "add-threshold") {
      const chip = this._config.chips[Number(button.dataset.chipIndex)];
      chip.thresholds = [...(chip.thresholds || []), { value: 0, color: "#43b581" }];
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "remove-threshold") {
      const chip = this._config.chips[Number(button.dataset.chipIndex)];
      chip.thresholds = chip.thresholds.filter((_, i) => i !== Number(button.dataset.thresholdIndex));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "remove-indicator") {
      this._config.activity_indicators = this._config.activity_indicators.filter((_, i) => i !== Number(button.dataset.indicatorIndex));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "move-indicator-up" || action === "move-indicator-down") {
      const i = Number(button.dataset.indicatorIndex);
      this.moveItem(this._config.activity_indicators, i, i + (action === "move-indicator-up" ? -1 : 1));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "add-indicator-condition") {
      const indicator = this._config.activity_indicators[Number(button.dataset.indicatorIndex)];
      if (!indicator) return;
      indicator.and_if = [...(indicator.and_if || []), { type: "state", entity_id: [], attribute: null, aggregation: "any", operator: "eq", value: "", for: 0 }];
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "remove-indicator-condition") {
      const indicator = this._config.activity_indicators[Number(button.dataset.indicatorIndex)];
      if (!indicator) return;
      indicator.and_if = (indicator.and_if || []).filter((_, i) => i !== Number(button.dataset.conditionIndex));
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "add-display-override") {
      const indicator = this._config.activity_indicators[Number(button.dataset.indicatorIndex)];
      if (!indicator) return;
      indicator.display = indicator.display || {};
      indicator.display.display_overrides = [
        ...(indicator.display.display_overrides || []),
        { match: { type: "numeric", operator: "gt", value: 0 } },
      ];
      this.emitConfig();
      this.render();
      return;
    }
    if (action === "remove-display-override") {
      const indicator = this._config.activity_indicators[Number(button.dataset.indicatorIndex)];
      if (!indicator || !indicator.display) return;
      indicator.display.display_overrides = (indicator.display.display_overrides || []).filter((_, i) => i !== Number(button.dataset.entryIndex));
      this.emitConfig();
      this.render();
      return;
    }
  }

  moveItem(list, from, to) {
    if (to < 0 || to >= list.length || from === to) {
      return;
    }
    const items = [...list];
    const [entry] = items.splice(from, 1);
    items.splice(to, 0, entry);
    list.length = 0;
    list.push(...items);
  }
}

// <translations-begin>
const TRANSLATIONS = {
  nl: {
    "Lights": "Lampen",
    "Temperature": "Temperatuur",
    "Humidity": "Luchtvochtigheid",
    "Music": "Muziek",
    "Lux": "Lux",
    "Custom": "Aangepast",
    "Area": "Gebied",
    "Title text": "Titeltekst",
    "Icon override": "Pictogram overschrijven",
    "Icon style": "Pictogramstijl",
    "Entities": "Entiteiten",
    "Hide when zero/inactive": "Verbergen bij nul/inactief",
    "Use actual light colors": "Werkelijke lichtkleuren gebruiken",
    "Temperature unit": "Temperatuureenheid",
    "Active color": "Actieve kleur",
    "Entity": "Entiteit",
    "Select an entity to add": "Selecteer een entiteit om toe te voegen",
    "Show all entities": "Alle entiteiten tonen",
    "Entity (optional, default: the first entity)": "Entiteit (optioneel, standaard: de eerste entiteit)",
    "Show": "Tonen",
    "Count entities whose value": "Tel entiteiten waarvan de waarde",
    "Value": "Waarde",
    "Unit (optional)": "Eenheid (optioneel)",
    "Decimals": "Decimalen",
    "Role": "Rol",
    "Color": "Kleur",
    "Fast spin (seconds)": "Snel draaien (seconden)",
    "Slow spin (seconds)": "Langzaam draaien (seconden)",
    "Action": "Actie",
    "Navigation path": "Navigatiepad",
    "URL": "URL",
    "Service": "Service",
    "Service data": "Servicegegevens",
    "Min active value": "Minimale actieve waarde",
    "Show title": "Titel tonen",
    "Show icon": "Pictogram tonen",
    "Title size (px)": "Titelgrootte (px)",
    "Icon size (px)": "Pictogramgrootte (px)",
    "Chips top margin (px)": "Bovenmarge chips (px)",
    "Chips gap (px)": "Tussenruimte chips (px)",
    "Chip padding top (px)": "Chipopvulling boven (px)",
    "Chip padding right (px)": "Chipopvulling rechts (px)",
    "Chip padding bottom (px)": "Chipopvulling onder (px)",
    "Chip padding left (px)": "Chipopvulling links (px)",
    "Chip min width (px)": "Minimale chipbreedte (px)",
    "Chip radius (px)": "Chipafronding (px)",
    "Chip inner gap (px)": "Binnenruimte chip (px)",
    "Chip icon (px)": "Chippictogram (px)",
    "Chip text (px)": "Chiptekst (px)",
    "Indicator gap (px)": "Tussenruimte indicatoren (px)",
    "Indicator size (px)": "Indicatorgrootte (px)",
    "Indicator radius (px)": "Indicatorafronding (px)",
    "Indicator icon (px)": "Indicatorpictogram (px)",
    "Name (optional)": "Naam (optioneel)",
    "Must hold for (seconds)": "Moet aanhouden (seconden)",
    "Value type": "Waardetype",
    "Attribute (optional)": "Attribuut (optioneel)",
    "Aggregation": "Samenvoeging",
    "Operator": "Operator",
    "After (HH:MM)": "Na (UU:MM)",
    "Before (HH:MM)": "Voor (UU:MM)",
    "When inactive": "Wanneer inactief",
    "Dim opacity (0–1)": "Dimdekking (0–1)",
    "Animation": "Animatie",
    "Animation speed (x)": "Animatiesnelheid (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Tooltip (ondersteunt {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Badgetekst (ondersteunt {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Badgekleur",
    "Loading area registry…": "Gebiedenregister laden…",
    "No visible chips configured for this area.": "Geen zichtbare chips ingesteld voor dit gebied.",
    "Living Room": "Woonkamer",
    "Movement": "Beweging",
    "Door": "Deur",
    "Preview": "Voorbeeld",
    "Preview unavailable": "Voorbeeld niet beschikbaar",
    "Active": "Actief",
    "Hidden": "Verborgen",
    "Dim": "Gedimd",
    "Inactive": "Inactief",
    "Preview unavailable — waiting for Home Assistant state.": "Voorbeeld niet beschikbaar — wachten op de status van Home Assistant.",
    "hold {seconds}s before activating": "{seconds} s aanhouden voor activering",
    "No entity resolved from the rule": "Geen entiteit gevonden voor de regel",
    "numeric: {value}": "numeriek: {value}",
    "rule matches": "regel komt overeen",
    "rule does not match": "regel komt niet overeen",
    "Plain (large, no background)": "Eenvoudig (groot, zonder achtergrond)",
    "Boxed (square, primary color)": "Omkaderd (vierkant, primaire kleur)",
    "Follow Home Assistant ({unit})": "Home Assistant volgen ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Een getal (gemiddelde, som, …)",
    "A count of entities matching a condition": "Een aantal entiteiten dat aan een voorwaarde voldoet",
    "Is on / open / active": "Is aan / open / actief",
    "Is off / closed / inactive": "Is uit / gesloten / inactief",
    "Equals": "Is gelijk aan",
    "Not equals": "Is niet gelijk aan",
    "Is one of": "Is een van",
    "Is not one of": "Is geen van",
    "Contains": "Bevat",
    "Greater than": "Groter dan",
    "Greater or equal": "Groter dan of gelijk aan",
    "Less than": "Kleiner dan",
    "Less or equal": "Kleiner dan of gelijk aan",
    "Average": "Gemiddelde",
    "Sum": "Som",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Eerste entiteit",
    "Reset to defaults": "Standaardwaarden herstellen",
    "Text": "Tekst",
    "Number": "Getal",
    "Time of day": "Tijdstip",
    "Group: all of (AND)": "Groep: alle van (EN)",
    "Group: any of (OR)": "Groep: een van (OF)",
    "Group: NOT": "Groep: NIET",
    "Any entity matches": "Een entiteit komt overeen",
    "All entities match": "Alle entiteiten komen overeen",
    "No entity matches": "Geen entiteit komt overeen",
    "Is one of (comma-sep)": "Is een van (kommagescheiden)",
    "Is not one of (comma-sep)": "Is geen van (kommagescheiden)",
    "Matches regex": "Komt overeen met regex",
    "Is truthy (on / open / …)": "Is waar (aan / open / …)",
    "Is falsy (off / closed / …)": "Is onwaar (uit / gesloten / …)",
    "Sum of all": "Som van alle",
    "Average of all": "Gemiddelde van alle",
    "Count": "Aantal",
    "(default)": "(standaard)",
    "Hide when inactive": "Verbergen wanneer inactief",
    "Dim when inactive": "Dimmen wanneer inactief",
    "Always show": "Altijd tonen",
    "None": "Geen",
    "Pulse": "Pulseren",
    "Spin": "Draaien",
    "Blink": "Knipperen",
    "Bounce": "Stuiteren",
    "Shake": "Schudden",
    "None: the card's tap action is used.": "Geen: de tikactie van de kaart wordt gebruikt.",
    "None: the card's hold action is used.": "Geen: de vasthoudactie van de kaart wordt gebruikt.",
    "None: the card's double tap action is used.": "Geen: de dubbeltikactie van de kaart wordt gebruikt.",
    "Select an area to see available chip types.": "Selecteer een gebied om de beschikbare chiptypen te zien.",
    "Custom chip": "Aangepaste chip",
    "Threshold colors": "Drempelkleuren",
    "Rows are out of order": "Rijen staan niet op volgorde",
    "Sort by value": "Sorteren op waarde",
    "Add row": "Rij toevoegen",
    "Remove threshold": "Drempel verwijderen",
    "Add all entities": "Alle entiteiten toevoegen",
    "Move up": "Omhoog verplaatsen",
    "Move down": "Omlaag verplaatsen",
    "Remove chip": "Chip verwijderen",
    "Tap action": "Tikactie",
    "Hold action": "Vasthoudactie",
    "Double tap action": "Dubbeltikactie",
    "Indicator {number}": "Indicator {number}",
    "When (trigger)": "Wanneer (trigger)",
    "Condition {number}": "Voorwaarde {number}",
    "Override {number}": "Overschrijving {number}",
    "Remove override": "Overschrijving verwijderen",
    "Condition": "Voorwaarde",
    "Display overrides (leave empty to use defaults)": "Weergave-overschrijvingen (leeg laten voor standaardwaarden)",
    "Color override": "Kleur overschrijven",
    "Badge color override": "Badgekleur overschrijven",
    "No extra conditions": "Geen extra voorwaarden",
    "Remove indicator": "Indicator verwijderen",
    "When": "Wanneer",
    "The primary trigger — the indicator shows when this rule is true.": "De primaire trigger — de indicator wordt getoond wanneer deze regel waar is.",
    "And if (optional)": "En als (optioneel)",
    "Add condition": "Voorwaarde toevoegen",
    "Every extra condition must also be true for the indicator to show.": "Elke extra voorwaarde moet ook waar zijn om de indicator te tonen.",
    "Display (defaults)": "Weergave (standaardwaarden)",
    "Base color": "Basiskleur",
    "Conditional display (optional)": "Voorwaardelijke weergave (optioneel)",
    "Add override": "Overschrijving toevoegen",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Overschrijf een weergave-eigenschap wanneer een voorwaarde overeenkomt. De eerste overeenkomst wint. Lege velden vallen terug op de standaardwaarden hierboven.",
    "Remove": "Verwijderen",
    "Nested group — edit child rules via YAML for now.": "Geneste groep — bewerk de onderliggende regels voorlopig via YAML.",
    "Rule": "Regel",
    "Remove area": "Gebied verwijderen",
    "Add area": "Gebied toevoegen",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "De kaart gebruikt automatisch het pictogram van het eerste gebied en voegt alle gebiedsnamen samen met “+”. Beide kun je overschrijven via Geavanceerde opmaak.",
    "Choose an area first. The remaining settings will appear after selection.": "Kies eerst een gebied. De overige instellingen verschijnen na de selectie.",
    "Loading the Home Assistant area registry…": "Het gebiedenregister van Home Assistant laden…",
    "Card actions": "Kaartacties",
    "Tap, hold & double tap actions for the whole card": "Tik-, vasthoud- en dubbeltikacties voor de hele kaart",
    "Advanced styling": "Geavanceerde opmaak",
    "Customize sizes, colors and spacing": "Pas formaten, kleuren en afstanden aan",
    "Leave a value empty to use the built-in default.": "Laat een waarde leeg om de ingebouwde standaardwaarde te gebruiken.",
    "Title color": "Titelkleur",
    "Icon color": "Pictogramkleur",
    "Chips": "Chips",
    "Activity indicators": "Activiteitsindicatoren",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "De volgorde van de chips bepaalt de volgorde op de kaart. Elk chiptype kan één keer worden toegevoegd.",
    "Activity Indicators": "Activiteitsindicatoren",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Kies een entiteit om die als activiteitsindicator toe te voegen. De editor detecteert automatisch een rol, die je daarna kunt aanpassen.",
    "Click again to reset": "Klik nogmaals om te herstellen",
    "{count} entity": { one: "{count} entiteit", other: "{count} entiteiten" },
    "{count} extra condition": { one: "{count} extra voorwaarde", other: "{count} extra voorwaarden" },
  },
  de: {
    "Lights": "Lichter",
    "Temperature": "Temperatur",
    "Humidity": "Luftfeuchtigkeit",
    "Music": "Musik",
    "Lux": "Lux",
    "Custom": "Benutzerdefiniert",
    "Area": "Bereich",
    "Title text": "Titeltext",
    "Icon override": "Symbol überschreiben",
    "Icon style": "Symbolstil",
    "Entities": "Entitäten",
    "Hide when zero/inactive": "Ausblenden bei null/inaktiv",
    "Use actual light colors": "Tatsächliche Lichtfarben verwenden",
    "Temperature unit": "Temperatureinheit",
    "Active color": "Farbe, wenn aktiv",
    "Entity": "Entität",
    "Select an entity to add": "Entität zum Hinzufügen auswählen",
    "Show all entities": "Alle Entitäten anzeigen",
    "Entity (optional, default: the first entity)": "Entität (optional, Standard: erste Entität)",
    "Show": "Anzeigen",
    "Count entities whose value": "Entitäten zählen, deren Wert",
    "Value": "Wert",
    "Unit (optional)": "Einheit (optional)",
    "Decimals": "Dezimalstellen",
    "Role": "Rolle",
    "Color": "Farbe",
    "Fast spin (seconds)": "Schnelle Drehung (Sekunden)",
    "Slow spin (seconds)": "Langsame Drehung (Sekunden)",
    "Action": "Aktion",
    "Navigation path": "Navigationspfad",
    "URL": "URL",
    "Service": "Dienst",
    "Service data": "Dienstdaten",
    "Min active value": "Mindestwert für aktiv",
    "Show title": "Titel anzeigen",
    "Show icon": "Symbol anzeigen",
    "Title size (px)": "Titelgröße (px)",
    "Icon size (px)": "Symbolgröße (px)",
    "Chips top margin (px)": "Chips: Abstand oben (px)",
    "Chips gap (px)": "Abstand zwischen Chips (px)",
    "Chip padding top (px)": "Chip-Innenabstand oben (px)",
    "Chip padding right (px)": "Chip-Innenabstand rechts (px)",
    "Chip padding bottom (px)": "Chip-Innenabstand unten (px)",
    "Chip padding left (px)": "Chip-Innenabstand links (px)",
    "Chip min width (px)": "Chip-Mindestbreite (px)",
    "Chip radius (px)": "Chip-Radius (px)",
    "Chip inner gap (px)": "Abstand im Chip (px)",
    "Chip icon (px)": "Chip-Symbol (px)",
    "Chip text (px)": "Chip-Text (px)",
    "Indicator gap (px)": "Abstand zwischen Indikatoren (px)",
    "Indicator size (px)": "Indikatorgröße (px)",
    "Indicator radius (px)": "Indikator-Radius (px)",
    "Indicator icon (px)": "Indikator-Symbol (px)",
    "Name (optional)": "Name (optional)",
    "Must hold for (seconds)": "Muss gelten für (Sekunden)",
    "Value type": "Werttyp",
    "Attribute (optional)": "Attribut (optional)",
    "Aggregation": "Aggregation",
    "Operator": "Operator",
    "After (HH:MM)": "Nach (HH:MM)",
    "Before (HH:MM)": "Vor (HH:MM)",
    "When inactive": "Wenn inaktiv",
    "Dim opacity (0–1)": "Deckkraft gedimmt (0–1)",
    "Animation": "Animation",
    "Animation speed (x)": "Animationsgeschwindigkeit (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Tooltip (unterstützt {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Badge-Text (unterstützt {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Badge-Farbe",
    "Loading area registry…": "Bereichsregister wird geladen …",
    "No visible chips configured for this area.": "Für diesen Bereich sind keine sichtbaren Chips konfiguriert.",
    "Living Room": "Wohnzimmer",
    "Movement": "Bewegung",
    "Door": "Tür",
    "Preview": "Vorschau",
    "Preview unavailable": "Vorschau nicht verfügbar",
    "Active": "Aktiv",
    "Hidden": "Ausgeblendet",
    "Dim": "Gedimmt",
    "Inactive": "Inaktiv",
    "Preview unavailable — waiting for Home Assistant state.": "Vorschau nicht verfügbar – warte auf den Home-Assistant-Zustand.",
    "hold {seconds}s before activating": "{seconds} s halten, bevor aktiviert wird",
    "No entity resolved from the rule": "Aus der Regel wurde keine Entität ermittelt",
    "numeric: {value}": "numerisch: {value}",
    "rule matches": "Regel trifft zu",
    "rule does not match": "Regel trifft nicht zu",
    "Plain (large, no background)": "Schlicht (groß, ohne Hintergrund)",
    "Boxed (square, primary color)": "Gerahmt (quadratisch, Primärfarbe)",
    "Follow Home Assistant ({unit})": "Home Assistant folgen ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Eine Zahl (Durchschnitt, Summe, …)",
    "A count of entities matching a condition": "Eine Anzahl von Entitäten, die eine Bedingung erfüllen",
    "Is on / open / active": "Ist ein / offen / aktiv",
    "Is off / closed / inactive": "Ist aus / geschlossen / inaktiv",
    "Equals": "Ist gleich",
    "Not equals": "Ist ungleich",
    "Is one of": "Ist einer von",
    "Is not one of": "Ist keiner von",
    "Contains": "Enthält",
    "Greater than": "Größer als",
    "Greater or equal": "Größer oder gleich",
    "Less than": "Kleiner als",
    "Less or equal": "Kleiner oder gleich",
    "Average": "Durchschnitt",
    "Sum": "Summe",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Erste Entität",
    "Reset to defaults": "Auf Standard zurücksetzen",
    "Text": "Text",
    "Number": "Zahl",
    "Time of day": "Tageszeit",
    "Group: all of (AND)": "Gruppe: alle (UND)",
    "Group: any of (OR)": "Gruppe: mindestens eine (ODER)",
    "Group: NOT": "Gruppe: NICHT",
    "Any entity matches": "Mindestens eine Entität trifft zu",
    "All entities match": "Alle Entitäten treffen zu",
    "No entity matches": "Keine Entität trifft zu",
    "Is one of (comma-sep)": "Ist einer von (kommagetrennt)",
    "Is not one of (comma-sep)": "Ist keiner von (kommagetrennt)",
    "Matches regex": "Entspricht Regex",
    "Is truthy (on / open / …)": "Ist wahr (ein / offen / …)",
    "Is falsy (off / closed / …)": "Ist falsch (aus / geschlossen / …)",
    "Sum of all": "Summe aller",
    "Average of all": "Durchschnitt aller",
    "Count": "Anzahl",
    "(default)": "(Standard)",
    "Hide when inactive": "Ausblenden, wenn inaktiv",
    "Dim when inactive": "Dimmen, wenn inaktiv",
    "Always show": "Immer anzeigen",
    "None": "Keine",
    "Pulse": "Pulsieren",
    "Spin": "Drehen",
    "Blink": "Blinken",
    "Bounce": "Hüpfen",
    "Shake": "Wackeln",
    "None: the card's tap action is used.": "Keine: Die Tippaktion der Karte wird verwendet.",
    "None: the card's hold action is used.": "Keine: Die Halteaktion der Karte wird verwendet.",
    "None: the card's double tap action is used.": "Keine: Die Doppeltippaktion der Karte wird verwendet.",
    "Select an area to see available chip types.": "Wähle einen Bereich aus, um die verfügbaren Chip-Typen zu sehen.",
    "Custom chip": "Benutzerdefinierter Chip",
    "Threshold colors": "Schwellenwertfarben",
    "Rows are out of order": "Zeilen sind nicht sortiert",
    "Sort by value": "Nach Wert sortieren",
    "Add row": "Zeile hinzufügen",
    "Remove threshold": "Schwellenwert entfernen",
    "Add all entities": "Alle Entitäten hinzufügen",
    "Move up": "Nach oben",
    "Move down": "Nach unten",
    "Remove chip": "Chip entfernen",
    "Tap action": "Tippaktion",
    "Hold action": "Halteaktion",
    "Double tap action": "Doppeltippaktion",
    "Indicator {number}": "Indikator {number}",
    "When (trigger)": "Wenn (Auslöser)",
    "Condition {number}": "Bedingung {number}",
    "Override {number}": "Überschreibung {number}",
    "Remove override": "Überschreibung entfernen",
    "Condition": "Bedingung",
    "Display overrides (leave empty to use defaults)": "Anzeigeüberschreibungen (leer lassen für Standardwerte)",
    "Color override": "Farbe überschreiben",
    "Badge color override": "Badge-Farbe überschreiben",
    "No extra conditions": "Keine zusätzlichen Bedingungen",
    "Remove indicator": "Indikator entfernen",
    "When": "Wenn",
    "The primary trigger — the indicator shows when this rule is true.": "Der primäre Auslöser – der Indikator wird angezeigt, wenn diese Regel zutrifft.",
    "And if (optional)": "Und wenn (optional)",
    "Add condition": "Bedingung hinzufügen",
    "Every extra condition must also be true for the indicator to show.": "Jede zusätzliche Bedingung muss ebenfalls zutreffen, damit der Indikator angezeigt wird.",
    "Display (defaults)": "Anzeige (Standardwerte)",
    "Base color": "Grundfarbe",
    "Conditional display (optional)": "Bedingte Anzeige (optional)",
    "Add override": "Überschreibung hinzufügen",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Überschreibe beliebige Anzeigeeigenschaften, wenn eine Bedingung zutrifft. Der erste Treffer gilt. Leere Felder verwenden die obigen Standardwerte.",
    "Remove": "Entfernen",
    "Nested group — edit child rules via YAML for now.": "Verschachtelte Gruppe – untergeordnete Regeln vorerst per YAML bearbeiten.",
    "Rule": "Regel",
    "Remove area": "Bereich entfernen",
    "Add area": "Bereich hinzufügen",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Die Karte verwendet automatisch das Symbol des ersten Bereichs und verbindet alle Bereichsnamen mit „+“. Beides lässt sich unter „Erweitertes Styling“ überschreiben.",
    "Choose an area first. The remaining settings will appear after selection.": "Wähle zuerst einen Bereich aus. Die übrigen Einstellungen erscheinen nach der Auswahl.",
    "Loading the Home Assistant area registry…": "Das Home-Assistant-Bereichsregister wird geladen …",
    "Card actions": "Kartenaktionen",
    "Tap, hold & double tap actions for the whole card": "Tipp-, Halte- und Doppeltippaktionen für die gesamte Karte",
    "Advanced styling": "Erweitertes Styling",
    "Customize sizes, colors and spacing": "Größen, Farben und Abstände anpassen",
    "Leave a value empty to use the built-in default.": "Leer lassen, um den integrierten Standardwert zu verwenden.",
    "Title color": "Titelfarbe",
    "Icon color": "Symbolfarbe",
    "Chips": "Chips",
    "Activity indicators": "Aktivitätsindikatoren",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Die Chip-Reihenfolge bestimmt die Anordnung auf der Karte. Jeder Chip-Typ kann nur einmal hinzugefügt werden.",
    "Activity Indicators": "Aktivitätsindikatoren",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Wähle eine Entität aus, um sie als Aktivitätsindikator hinzuzufügen. Der Editor erkennt automatisch eine Rolle, die du danach anpassen kannst.",
    "Click again to reset": "Zum Zurücksetzen erneut klicken",
    "{count} entity": { one: "{count} Entität", other: "{count} Entitäten" },
    "{count} extra condition": { one: "{count} zusätzliche Bedingung", other: "{count} zusätzliche Bedingungen" },
  },
  fr: {
    "Lights": "Lumières",
    "Temperature": "Température",
    "Humidity": "Humidité",
    "Music": "Musique",
    "Lux": "Luminosité",
    "Custom": "Personnalisé",
    "Area": "Zone",
    "Title text": "Texte du titre",
    "Icon override": "Icône personnalisée",
    "Icon style": "Style de l’icône",
    "Entities": "Entités",
    "Hide when zero/inactive": "Masquer si zéro ou inactif",
    "Use actual light colors": "Utiliser les couleurs réelles des lumières",
    "Temperature unit": "Unité de température",
    "Active color": "Couleur active",
    "Entity": "Entité",
    "Select an entity to add": "Sélectionner une entité à ajouter",
    "Show all entities": "Afficher toutes les entités",
    "Entity (optional, default: the first entity)": "Entité (facultatif, par défaut : la première entité)",
    "Show": "Afficher",
    "Count entities whose value": "Compter les entités dont la valeur",
    "Value": "Valeur",
    "Unit (optional)": "Unité (facultatif)",
    "Decimals": "Décimales",
    "Role": "Rôle",
    "Color": "Couleur",
    "Fast spin (seconds)": "Rotation rapide (secondes)",
    "Slow spin (seconds)": "Rotation lente (secondes)",
    "Action": "Action",
    "Navigation path": "Chemin de navigation",
    "URL": "URL",
    "Service": "Service",
    "Service data": "Données du service",
    "Min active value": "Valeur active minimale",
    "Show title": "Afficher le titre",
    "Show icon": "Afficher l’icône",
    "Title size (px)": "Taille du titre (px)",
    "Icon size (px)": "Taille de l’icône (px)",
    "Chips top margin (px)": "Marge supérieure des pastilles (px)",
    "Chips gap (px)": "Espacement des pastilles (px)",
    "Chip padding top (px)": "Marge intérieure haute de la pastille (px)",
    "Chip padding right (px)": "Marge intérieure droite de la pastille (px)",
    "Chip padding bottom (px)": "Marge intérieure basse de la pastille (px)",
    "Chip padding left (px)": "Marge intérieure gauche de la pastille (px)",
    "Chip min width (px)": "Largeur minimale de la pastille (px)",
    "Chip radius (px)": "Rayon de la pastille (px)",
    "Chip inner gap (px)": "Espacement interne de la pastille (px)",
    "Chip icon (px)": "Icône de la pastille (px)",
    "Chip text (px)": "Texte de la pastille (px)",
    "Indicator gap (px)": "Espacement des indicateurs (px)",
    "Indicator size (px)": "Taille de l’indicateur (px)",
    "Indicator radius (px)": "Rayon de l’indicateur (px)",
    "Indicator icon (px)": "Icône de l’indicateur (px)",
    "Name (optional)": "Nom (facultatif)",
    "Must hold for (seconds)": "Doit rester vrai pendant (secondes)",
    "Value type": "Type de valeur",
    "Attribute (optional)": "Attribut (facultatif)",
    "Aggregation": "Agrégation",
    "Operator": "Opérateur",
    "After (HH:MM)": "Après (HH:MM)",
    "Before (HH:MM)": "Avant (HH:MM)",
    "When inactive": "Quand inactif",
    "Dim opacity (0–1)": "Opacité atténuée (0–1)",
    "Animation": "Animation",
    "Animation speed (x)": "Vitesse de l’animation (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Info-bulle (accepte {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Texte du badge (accepte {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Couleur du badge",
    "Loading area registry…": "Chargement du registre des zones…",
    "No visible chips configured for this area.": "Aucune pastille visible configurée pour cette zone.",
    "Living Room": "Salon",
    "Movement": "Mouvement",
    "Door": "Porte",
    "Preview": "Aperçu",
    "Preview unavailable": "Aperçu indisponible",
    "Active": "Actif",
    "Hidden": "Masqué",
    "Dim": "Atténué",
    "Inactive": "Inactif",
    "Preview unavailable — waiting for Home Assistant state.": "Aperçu indisponible : en attente de l’état de Home Assistant.",
    "hold {seconds}s before activating": "maintenir {seconds} s avant l’activation",
    "No entity resolved from the rule": "Aucune entité trouvée à partir de la règle",
    "numeric: {value}": "numérique : {value}",
    "rule matches": "la règle correspond",
    "rule does not match": "la règle ne correspond pas",
    "Plain (large, no background)": "Simple (grand, sans fond)",
    "Boxed (square, primary color)": "Encadré (carré, couleur principale)",
    "Follow Home Assistant ({unit})": "Suivre Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Un nombre (moyenne, somme, …)",
    "A count of entities matching a condition": "Un nombre d’entités répondant à une condition",
    "Is on / open / active": "Est allumé / ouvert / actif",
    "Is off / closed / inactive": "Est éteint / fermé / inactif",
    "Equals": "Est égal à",
    "Not equals": "N’est pas égal à",
    "Is one of": "Fait partie de",
    "Is not one of": "Ne fait pas partie de",
    "Contains": "Contient",
    "Greater than": "Supérieur à",
    "Greater or equal": "Supérieur ou égal à",
    "Less than": "Inférieur à",
    "Less or equal": "Inférieur ou égal à",
    "Average": "Moyenne",
    "Sum": "Somme",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Première entité",
    "Reset to defaults": "Rétablir les valeurs par défaut",
    "Text": "Texte",
    "Number": "Nombre",
    "Time of day": "Heure de la journée",
    "Group: all of (AND)": "Groupe : toutes (ET)",
    "Group: any of (OR)": "Groupe : au moins une (OU)",
    "Group: NOT": "Groupe : NON",
    "Any entity matches": "Au moins une entité correspond",
    "All entities match": "Toutes les entités correspondent",
    "No entity matches": "Aucune entité ne correspond",
    "Is one of (comma-sep)": "Fait partie de (séparateur : virgule)",
    "Is not one of (comma-sep)": "Ne fait pas partie de (séparateur : virgule)",
    "Matches regex": "Correspond à l’expression régulière",
    "Is truthy (on / open / …)": "Est vrai (allumé / ouvert / …)",
    "Is falsy (off / closed / …)": "Est faux (éteint / fermé / …)",
    "Sum of all": "Somme de toutes",
    "Average of all": "Moyenne de toutes",
    "Count": "Nombre d’entités",
    "(default)": "(par défaut)",
    "Hide when inactive": "Masquer si inactif",
    "Dim when inactive": "Atténuer si inactif",
    "Always show": "Toujours afficher",
    "None": "Aucune",
    "Pulse": "Pulsation",
    "Spin": "Rotation",
    "Blink": "Clignotement",
    "Bounce": "Rebond",
    "Shake": "Secousse",
    "None: the card's tap action is used.": "Aucune : l’action d’appui de la carte est utilisée.",
    "None: the card's hold action is used.": "Aucune : l’action d’appui prolongé de la carte est utilisée.",
    "None: the card's double tap action is used.": "Aucune : l’action de double appui de la carte est utilisée.",
    "Select an area to see available chip types.": "Sélectionner une zone pour voir les types de pastilles disponibles.",
    "Custom chip": "Pastille personnalisée",
    "Threshold colors": "Couleurs par seuil",
    "Rows are out of order": "Les lignes ne sont pas dans l’ordre",
    "Sort by value": "Trier par valeur",
    "Add row": "Ajouter une ligne",
    "Remove threshold": "Supprimer le seuil",
    "Add all entities": "Ajouter toutes les entités",
    "Move up": "Monter",
    "Move down": "Descendre",
    "Remove chip": "Supprimer la pastille",
    "Tap action": "Action d’appui",
    "Hold action": "Action d’appui prolongé",
    "Double tap action": "Action de double appui",
    "Indicator {number}": "Indicateur {number}",
    "When (trigger)": "Quand (déclencheur)",
    "Condition {number}": "Condition {number}",
    "Override {number}": "Remplacement {number}",
    "Remove override": "Supprimer le remplacement",
    "Condition": "Condition",
    "Display overrides (leave empty to use defaults)": "Remplacements d’affichage (laisser vide pour utiliser les valeurs par défaut)",
    "Color override": "Couleur de remplacement",
    "Badge color override": "Couleur de badge de remplacement",
    "No extra conditions": "Aucune condition supplémentaire",
    "Remove indicator": "Supprimer l’indicateur",
    "When": "Quand",
    "The primary trigger — the indicator shows when this rule is true.": "Le déclencheur principal : l’indicateur s’affiche lorsque cette règle est vraie.",
    "And if (optional)": "Et si (facultatif)",
    "Add condition": "Ajouter une condition",
    "Every extra condition must also be true for the indicator to show.": "Chaque condition supplémentaire doit également être vraie pour que l’indicateur s’affiche.",
    "Display (defaults)": "Affichage (valeurs par défaut)",
    "Base color": "Couleur de base",
    "Conditional display (optional)": "Affichage conditionnel (facultatif)",
    "Add override": "Ajouter un remplacement",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Remplace n’importe quelle propriété d’affichage lorsqu’une condition correspond. La première correspondance l’emporte. Les champs vides reprennent les valeurs par défaut ci-dessus.",
    "Remove": "Supprimer",
    "Nested group — edit child rules via YAML for now.": "Groupe imbriqué : modifier les règles enfants via YAML pour le moment.",
    "Rule": "Règle",
    "Remove area": "Supprimer la zone",
    "Add area": "Ajouter une zone",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "La carte utilise automatiquement l’icône de la première zone et joint tous les noms de zones avec « + ». Les deux peuvent être remplacés via le style avancé.",
    "Choose an area first. The remaining settings will appear after selection.": "Choisir d’abord une zone. Les autres paramètres apparaîtront après la sélection.",
    "Loading the Home Assistant area registry…": "Chargement du registre des zones de Home Assistant…",
    "Card actions": "Actions de la carte",
    "Tap, hold & double tap actions for the whole card": "Actions d’appui, d’appui prolongé et de double appui pour toute la carte",
    "Advanced styling": "Style avancé",
    "Customize sizes, colors and spacing": "Personnaliser les tailles, couleurs et espacements",
    "Leave a value empty to use the built-in default.": "Laisser vide pour utiliser la valeur par défaut intégrée.",
    "Title color": "Couleur du titre",
    "Icon color": "Couleur de l’icône",
    "Chips": "Pastilles",
    "Activity indicators": "Indicateurs d’activité",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "L’ordre des pastilles détermine leur ordre d’affichage sur la carte. Chaque type de pastille ne peut être ajouté qu’une seule fois.",
    "Activity Indicators": "Indicateurs d’activité",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Choisir une entité pour l’ajouter comme indicateur d’activité. L’éditeur détecte automatiquement un rôle, qui peut être ajusté ensuite.",
    "Click again to reset": "Cliquer à nouveau pour réinitialiser",
    "{count} entity": { one: "{count} entité", many: "{count} d’entités", other: "{count} entités" },
    "{count} extra condition": { one: "{count} condition supplémentaire", many: "{count} de conditions supplémentaires", other: "{count} conditions supplémentaires" },
  },
  es: {
    "Lights": "Luces",
    "Temperature": "Temperatura",
    "Humidity": "Humedad",
    "Music": "Música",
    "Lux": "Lux",
    "Custom": "Personalizado",
    "Area": "Área",
    "Title text": "Texto del título",
    "Icon override": "Sustitución del icono",
    "Icon style": "Estilo del icono",
    "Entities": "Entidades",
    "Hide when zero/inactive": "Ocultar si es cero o inactivo",
    "Use actual light colors": "Usar los colores reales de las luces",
    "Temperature unit": "Unidad de temperatura",
    "Active color": "Color activo",
    "Entity": "Entidad",
    "Select an entity to add": "Selecciona una entidad para añadir",
    "Show all entities": "Mostrar todas las entidades",
    "Entity (optional, default: the first entity)": "Entidad (opcional, por defecto: la primera entidad)",
    "Show": "Mostrar",
    "Count entities whose value": "Contar entidades cuyo valor",
    "Value": "Valor",
    "Unit (optional)": "Unidad (opcional)",
    "Decimals": "Decimales",
    "Role": "Función",
    "Color": "Color",
    "Fast spin (seconds)": "Giro rápido (segundos)",
    "Slow spin (seconds)": "Giro lento (segundos)",
    "Action": "Acción",
    "Navigation path": "Ruta de navegación",
    "URL": "URL",
    "Service": "Servicio",
    "Service data": "Datos del servicio",
    "Min active value": "Valor mínimo activo",
    "Show title": "Mostrar título",
    "Show icon": "Mostrar icono",
    "Title size (px)": "Tamaño del título (px)",
    "Icon size (px)": "Tamaño del icono (px)",
    "Chips top margin (px)": "Margen superior de los chips (px)",
    "Chips gap (px)": "Espacio entre chips (px)",
    "Chip padding top (px)": "Relleno superior del chip (px)",
    "Chip padding right (px)": "Relleno derecho del chip (px)",
    "Chip padding bottom (px)": "Relleno inferior del chip (px)",
    "Chip padding left (px)": "Relleno izquierdo del chip (px)",
    "Chip min width (px)": "Ancho mínimo del chip (px)",
    "Chip radius (px)": "Radio del chip (px)",
    "Chip inner gap (px)": "Espacio interno del chip (px)",
    "Chip icon (px)": "Icono del chip (px)",
    "Chip text (px)": "Texto del chip (px)",
    "Indicator gap (px)": "Espacio entre indicadores (px)",
    "Indicator size (px)": "Tamaño del indicador (px)",
    "Indicator radius (px)": "Radio del indicador (px)",
    "Indicator icon (px)": "Icono del indicador (px)",
    "Name (optional)": "Nombre (opcional)",
    "Must hold for (seconds)": "Debe mantenerse durante (segundos)",
    "Value type": "Tipo de valor",
    "Attribute (optional)": "Atributo (opcional)",
    "Aggregation": "Agregación",
    "Operator": "Operador",
    "After (HH:MM)": "Después de (HH:MM)",
    "Before (HH:MM)": "Antes de (HH:MM)",
    "When inactive": "Cuando está inactivo",
    "Dim opacity (0–1)": "Opacidad atenuada (0–1)",
    "Animation": "Animación",
    "Animation speed (x)": "Velocidad de animación (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Información sobre herramientas (admite {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Texto de la insignia (admite {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Color de la insignia",
    "Loading area registry…": "Cargando el registro de áreas…",
    "No visible chips configured for this area.": "No hay chips visibles configurados para esta área.",
    "Living Room": "Salón",
    "Movement": "Movimiento",
    "Door": "Puerta",
    "Preview": "Vista previa",
    "Preview unavailable": "Vista previa no disponible",
    "Active": "Activo",
    "Hidden": "Oculto",
    "Dim": "Atenuado",
    "Inactive": "Inactivo",
    "Preview unavailable — waiting for Home Assistant state.": "Vista previa no disponible: esperando el estado de Home Assistant.",
    "hold {seconds}s before activating": "mantener {seconds} s antes de activar",
    "No entity resolved from the rule": "La regla no ha resuelto ninguna entidad",
    "numeric: {value}": "numérico: {value}",
    "rule matches": "la regla se cumple",
    "rule does not match": "la regla no se cumple",
    "Plain (large, no background)": "Simple (grande, sin fondo)",
    "Boxed (square, primary color)": "En recuadro (cuadrado, color primario)",
    "Follow Home Assistant ({unit})": "Seguir Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Un número (media, suma, …)",
    "A count of entities matching a condition": "Un recuento de entidades que cumplen una condición",
    "Is on / open / active": "Está encendido / abierto / activo",
    "Is off / closed / inactive": "Está apagado / cerrado / inactivo",
    "Equals": "Es igual a",
    "Not equals": "No es igual a",
    "Is one of": "Es uno de",
    "Is not one of": "No es uno de",
    "Contains": "Contiene",
    "Greater than": "Mayor que",
    "Greater or equal": "Mayor o igual que",
    "Less than": "Menor que",
    "Less or equal": "Menor o igual que",
    "Average": "Media",
    "Sum": "Suma",
    "Minimum": "Mínimo",
    "Maximum": "Máximo",
    "First entity": "Primera entidad",
    "Reset to defaults": "Restablecer valores predeterminados",
    "Text": "Texto",
    "Number": "Número",
    "Time of day": "Hora del día",
    "Group: all of (AND)": "Grupo: todas (Y)",
    "Group: any of (OR)": "Grupo: cualquiera (O)",
    "Group: NOT": "Grupo: NO",
    "Any entity matches": "Cualquier entidad coincide",
    "All entities match": "Todas las entidades coinciden",
    "No entity matches": "Ninguna entidad coincide",
    "Is one of (comma-sep)": "Es uno de (separados por comas)",
    "Is not one of (comma-sep)": "No es uno de (separados por comas)",
    "Matches regex": "Coincide con la expresión regular",
    "Is truthy (on / open / …)": "Es verdadero (encendido / abierto / …)",
    "Is falsy (off / closed / …)": "Es falso (apagado / cerrado / …)",
    "Sum of all": "Suma de todas",
    "Average of all": "Media de todas",
    "Count": "Recuento",
    "(default)": "(predeterminado)",
    "Hide when inactive": "Ocultar cuando está inactivo",
    "Dim when inactive": "Atenuar cuando está inactivo",
    "Always show": "Mostrar siempre",
    "None": "Ninguno",
    "Pulse": "Pulso",
    "Spin": "Giro",
    "Blink": "Parpadeo",
    "Bounce": "Rebote",
    "Shake": "Sacudida",
    "None: the card's tap action is used.": "Ninguna: se usa la acción al pulsar de la tarjeta.",
    "None: the card's hold action is used.": "Ninguna: se usa la acción al mantener pulsado de la tarjeta.",
    "None: the card's double tap action is used.": "Ninguna: se usa la acción al pulsar dos veces de la tarjeta.",
    "Select an area to see available chip types.": "Selecciona un área para ver los tipos de chip disponibles.",
    "Custom chip": "Chip personalizado",
    "Threshold colors": "Colores por umbral",
    "Rows are out of order": "Las filas no están ordenadas",
    "Sort by value": "Ordenar por valor",
    "Add row": "Añadir fila",
    "Remove threshold": "Quitar umbral",
    "Add all entities": "Añadir todas las entidades",
    "Move up": "Subir",
    "Move down": "Bajar",
    "Remove chip": "Quitar chip",
    "Tap action": "Acción al pulsar",
    "Hold action": "Acción al mantener pulsado",
    "Double tap action": "Acción al pulsar dos veces",
    "Indicator {number}": "Indicador {number}",
    "When (trigger)": "Cuándo (disparador)",
    "Condition {number}": "Condición {number}",
    "Override {number}": "Sustitución {number}",
    "Remove override": "Quitar sustitución",
    "Condition": "Condición",
    "Display overrides (leave empty to use defaults)": "Sustituciones de visualización (déjalo vacío para usar los valores predeterminados)",
    "Color override": "Sustitución de color",
    "Badge color override": "Sustitución del color de la insignia",
    "No extra conditions": "Sin condiciones adicionales",
    "Remove indicator": "Quitar indicador",
    "When": "Cuándo",
    "The primary trigger — the indicator shows when this rule is true.": "El disparador principal: el indicador se muestra cuando esta regla se cumple.",
    "And if (optional)": "Y si (opcional)",
    "Add condition": "Añadir condición",
    "Every extra condition must also be true for the indicator to show.": "Todas las condiciones adicionales también deben cumplirse para que se muestre el indicador.",
    "Display (defaults)": "Visualización (valores predeterminados)",
    "Base color": "Color base",
    "Conditional display (optional)": "Visualización condicional (opcional)",
    "Add override": "Añadir sustitución",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Sustituye cualquier propiedad de visualización cuando se cumpla una condición. Gana la primera que coincida. Los campos vacíos usan los valores predeterminados de arriba.",
    "Remove": "Quitar",
    "Nested group — edit child rules via YAML for now.": "Grupo anidado: por ahora, edita las reglas secundarias mediante YAML.",
    "Rule": "Regla",
    "Remove area": "Quitar área",
    "Add area": "Añadir área",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "La tarjeta usa automáticamente el icono de la primera área y une los nombres de todas las áreas con «+». Puedes cambiar ambos en Estilo avanzado.",
    "Choose an area first. The remaining settings will appear after selection.": "Elige primero un área. El resto de ajustes aparecerá tras la selección.",
    "Loading the Home Assistant area registry…": "Cargando el registro de áreas de Home Assistant…",
    "Card actions": "Acciones de la tarjeta",
    "Tap, hold & double tap actions for the whole card": "Acciones al pulsar, al mantener pulsado y al pulsar dos veces para toda la tarjeta",
    "Advanced styling": "Estilo avanzado",
    "Customize sizes, colors and spacing": "Personaliza tamaños, colores y espaciado",
    "Leave a value empty to use the built-in default.": "Deja un valor vacío para usar el predeterminado.",
    "Title color": "Color del título",
    "Icon color": "Color del icono",
    "Chips": "Chips",
    "Activity indicators": "Indicadores de actividad",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "El orden de los chips define el orden visual en la tarjeta. Cada tipo de chip solo se puede añadir una vez.",
    "Activity Indicators": "Indicadores de actividad",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Elige una entidad para añadirla como indicador de actividad. El editor detecta una función automáticamente, que puedes ajustar después.",
    "Click again to reset": "Pulsa de nuevo para restablecer",
    "{count} entity": { one: "{count} entidad", many: "{count} de entidades", other: "{count} entidades" },
    "{count} extra condition": { one: "{count} condición adicional", many: "{count} de condiciones adicionales", other: "{count} condiciones adicionales" },
  },
  it: {
    "Lights": "Luci",
    "Temperature": "Temperatura",
    "Humidity": "Umidità",
    "Music": "Musica",
    "Lux": "Lux",
    "Custom": "Personalizzato",
    "Area": "Area",
    "Title text": "Testo del titolo",
    "Icon override": "Icona sostitutiva",
    "Icon style": "Stile dell'icona",
    "Entities": "Entità",
    "Hide when zero/inactive": "Nascondi se zero/inattivo",
    "Use actual light colors": "Usa i colori reali delle luci",
    "Temperature unit": "Unità di temperatura",
    "Active color": "Colore attivo",
    "Entity": "Entità",
    "Select an entity to add": "Seleziona un'entità da aggiungere",
    "Show all entities": "Mostra tutte le entità",
    "Entity (optional, default: the first entity)": "Entità (facoltativa, predefinita: la prima entità)",
    "Show": "Mostra",
    "Count entities whose value": "Conta le entità il cui valore",
    "Value": "Valore",
    "Unit (optional)": "Unità (facoltativa)",
    "Decimals": "Decimali",
    "Role": "Ruolo",
    "Color": "Colore",
    "Fast spin (seconds)": "Rotazione veloce (secondi)",
    "Slow spin (seconds)": "Rotazione lenta (secondi)",
    "Action": "Azione",
    "Navigation path": "Percorso di navigazione",
    "URL": "URL",
    "Service": "Servizio",
    "Service data": "Dati del servizio",
    "Min active value": "Valore minimo attivo",
    "Show title": "Mostra titolo",
    "Show icon": "Mostra icona",
    "Title size (px)": "Dimensione titolo (px)",
    "Icon size (px)": "Dimensione icona (px)",
    "Chips top margin (px)": "Margine superiore chip (px)",
    "Chips gap (px)": "Spaziatura tra chip (px)",
    "Chip padding top (px)": "Margine interno superiore chip (px)",
    "Chip padding right (px)": "Margine interno destro chip (px)",
    "Chip padding bottom (px)": "Margine interno inferiore chip (px)",
    "Chip padding left (px)": "Margine interno sinistro chip (px)",
    "Chip min width (px)": "Larghezza minima chip (px)",
    "Chip radius (px)": "Raggio chip (px)",
    "Chip inner gap (px)": "Spaziatura interna chip (px)",
    "Chip icon (px)": "Icona chip (px)",
    "Chip text (px)": "Testo chip (px)",
    "Indicator gap (px)": "Spaziatura tra indicatori (px)",
    "Indicator size (px)": "Dimensione indicatore (px)",
    "Indicator radius (px)": "Raggio indicatore (px)",
    "Indicator icon (px)": "Icona indicatore (px)",
    "Name (optional)": "Nome (facoltativo)",
    "Must hold for (seconds)": "Deve durare per (secondi)",
    "Value type": "Tipo di valore",
    "Attribute (optional)": "Attributo (facoltativo)",
    "Aggregation": "Aggregazione",
    "Operator": "Operatore",
    "After (HH:MM)": "Dopo (HH:MM)",
    "Before (HH:MM)": "Prima (HH:MM)",
    "When inactive": "Se inattivo",
    "Dim opacity (0–1)": "Opacità attenuata (0–1)",
    "Animation": "Animazione",
    "Animation speed (x)": "Velocità animazione (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Tooltip (supporta {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Testo del badge (supporta {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Colore del badge",
    "Loading area registry…": "Caricamento del registro delle aree…",
    "No visible chips configured for this area.": "Nessun chip visibile configurato per quest'area.",
    "Living Room": "Soggiorno",
    "Movement": "Movimento",
    "Door": "Porta",
    "Preview": "Anteprima",
    "Preview unavailable": "Anteprima non disponibile",
    "Active": "Attivo",
    "Hidden": "Nascosto",
    "Dim": "Attenuato",
    "Inactive": "Inattivo",
    "Preview unavailable — waiting for Home Assistant state.": "Anteprima non disponibile: in attesa dello stato di Home Assistant.",
    "hold {seconds}s before activating": "attesa di {seconds} s prima dell'attivazione",
    "No entity resolved from the rule": "Nessuna entità risolta dalla regola",
    "numeric: {value}": "numerico: {value}",
    "rule matches": "la regola è soddisfatta",
    "rule does not match": "la regola non è soddisfatta",
    "Plain (large, no background)": "Semplice (grande, senza sfondo)",
    "Boxed (square, primary color)": "A riquadro (quadrato, colore primario)",
    "Follow Home Assistant ({unit})": "Segui Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Un numero (media, somma, …)",
    "A count of entities matching a condition": "Un conteggio delle entità che soddisfano una condizione",
    "Is on / open / active": "È acceso / aperto / attivo",
    "Is off / closed / inactive": "È spento / chiuso / inattivo",
    "Equals": "Uguale a",
    "Not equals": "Diverso da",
    "Is one of": "È uno tra",
    "Is not one of": "Non è uno tra",
    "Contains": "Contiene",
    "Greater than": "Maggiore di",
    "Greater or equal": "Maggiore o uguale a",
    "Less than": "Minore di",
    "Less or equal": "Minore o uguale a",
    "Average": "Media",
    "Sum": "Somma",
    "Minimum": "Minimo",
    "Maximum": "Massimo",
    "First entity": "Prima entità",
    "Reset to defaults": "Ripristina i valori predefiniti",
    "Text": "Testo",
    "Number": "Numero",
    "Time of day": "Ora del giorno",
    "Group: all of (AND)": "Gruppo: tutte (AND)",
    "Group: any of (OR)": "Gruppo: almeno una (OR)",
    "Group: NOT": "Gruppo: NOT",
    "Any entity matches": "Almeno un'entità corrisponde",
    "All entities match": "Tutte le entità corrispondono",
    "No entity matches": "Nessuna entità corrisponde",
    "Is one of (comma-sep)": "È uno tra (separati da virgola)",
    "Is not one of (comma-sep)": "Non è uno tra (separati da virgola)",
    "Matches regex": "Corrisponde alla regex",
    "Is truthy (on / open / …)": "È vero (acceso / aperto / …)",
    "Is falsy (off / closed / …)": "È falso (spento / chiuso / …)",
    "Sum of all": "Somma di tutte",
    "Average of all": "Media di tutte",
    "Count": "Conteggio",
    "(default)": "(predefinito)",
    "Hide when inactive": "Nascondi se inattivo",
    "Dim when inactive": "Attenua se inattivo",
    "Always show": "Mostra sempre",
    "None": "Nessuna",
    "Pulse": "Pulsazione",
    "Spin": "Rotazione",
    "Blink": "Lampeggio",
    "Bounce": "Rimbalzo",
    "Shake": "Scuotimento",
    "None: the card's tap action is used.": "Nessuna: viene usata l'azione al tocco della scheda.",
    "None: the card's hold action is used.": "Nessuna: viene usata l'azione di pressione prolungata della scheda.",
    "None: the card's double tap action is used.": "Nessuna: viene usata l'azione di doppio tocco della scheda.",
    "Select an area to see available chip types.": "Seleziona un'area per vedere i tipi di chip disponibili.",
    "Custom chip": "Chip personalizzato",
    "Threshold colors": "Colori per soglia",
    "Rows are out of order": "Le righe non sono in ordine",
    "Sort by value": "Ordina per valore",
    "Add row": "Aggiungi riga",
    "Remove threshold": "Rimuovi soglia",
    "Add all entities": "Aggiungi tutte le entità",
    "Move up": "Sposta su",
    "Move down": "Sposta giù",
    "Remove chip": "Rimuovi chip",
    "Tap action": "Azione al tocco",
    "Hold action": "Azione di pressione prolungata",
    "Double tap action": "Azione di doppio tocco",
    "Indicator {number}": "Indicatore {number}",
    "When (trigger)": "Quando (attivazione)",
    "Condition {number}": "Condizione {number}",
    "Override {number}": "Sostituzione {number}",
    "Remove override": "Rimuovi sostituzione",
    "Condition": "Condizione",
    "Display overrides (leave empty to use defaults)": "Sostituzioni di visualizzazione (lascia vuoto per usare i valori predefiniti)",
    "Color override": "Colore sostitutivo",
    "Badge color override": "Colore sostitutivo del badge",
    "No extra conditions": "Nessuna condizione aggiuntiva",
    "Remove indicator": "Rimuovi indicatore",
    "When": "Quando",
    "The primary trigger — the indicator shows when this rule is true.": "L'attivazione principale: l'indicatore viene mostrato quando questa regola è vera.",
    "And if (optional)": "E se (facoltativo)",
    "Add condition": "Aggiungi condizione",
    "Every extra condition must also be true for the indicator to show.": "Anche ogni condizione aggiuntiva deve essere vera perché l'indicatore venga mostrato.",
    "Display (defaults)": "Visualizzazione (predefiniti)",
    "Base color": "Colore di base",
    "Conditional display (optional)": "Visualizzazione condizionale (facoltativa)",
    "Add override": "Aggiungi sostituzione",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Sostituisce qualsiasi proprietà di visualizzazione quando una condizione è soddisfatta. Vale la prima corrispondenza. I campi vuoti usano i valori predefiniti qui sopra.",
    "Remove": "Rimuovi",
    "Nested group — edit child rules via YAML for now.": "Gruppo annidato: per ora modifica le regole figlie tramite YAML.",
    "Rule": "Regola",
    "Remove area": "Rimuovi area",
    "Add area": "Aggiungi area",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "La scheda usa automaticamente l'icona della prima area e unisce i nomi di tutte le aree con «+». Puoi modificare entrambi in Stile avanzato.",
    "Choose an area first. The remaining settings will appear after selection.": "Scegli prima un'area. Le altre impostazioni compariranno dopo la selezione.",
    "Loading the Home Assistant area registry…": "Caricamento del registro delle aree di Home Assistant…",
    "Card actions": "Azioni della scheda",
    "Tap, hold & double tap actions for the whole card": "Azioni al tocco, di pressione prolungata e di doppio tocco per l'intera scheda",
    "Advanced styling": "Stile avanzato",
    "Customize sizes, colors and spacing": "Personalizza dimensioni, colori e spaziature",
    "Leave a value empty to use the built-in default.": "Lascia vuoto un valore per usare quello predefinito.",
    "Title color": "Colore del titolo",
    "Icon color": "Colore dell'icona",
    "Chips": "Chip",
    "Activity indicators": "Indicatori di attività",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "L'ordine dei chip determina l'ordine visivo sulla scheda. Ogni tipo di chip può essere aggiunto una sola volta.",
    "Activity Indicators": "Indicatori di attività",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Scegli un'entità per aggiungerla come indicatore di attività. L'editor rileva automaticamente un ruolo, che potrai modificare in seguito.",
    "Click again to reset": "Fai di nuovo clic per ripristinare",
    "{count} entity": { one: "{count} entità", many: "{count} di entità", other: "{count} entità" },
    "{count} extra condition": { one: "{count} condizione aggiuntiva", many: "{count} di condizioni aggiuntive", other: "{count} condizioni aggiuntive" },
  },
  "pt-BR": {
    "Lights": "Luzes",
    "Temperature": "Temperatura",
    "Humidity": "Umidade",
    "Music": "Música",
    "Lux": "Lux",
    "Custom": "Personalizado",
    "Area": "Área",
    "Title text": "Texto do título",
    "Icon override": "Ícone personalizado",
    "Icon style": "Estilo do ícone",
    "Entities": "Entidades",
    "Hide when zero/inactive": "Ocultar quando zero/inativo",
    "Use actual light colors": "Usar as cores reais das luzes",
    "Temperature unit": "Unidade de temperatura",
    "Active color": "Cor quando ativo",
    "Entity": "Entidade",
    "Select an entity to add": "Selecione uma entidade para adicionar",
    "Show all entities": "Mostrar todas as entidades",
    "Entity (optional, default: the first entity)": "Entidade (opcional, padrão: a primeira entidade)",
    "Show": "Mostrar",
    "Count entities whose value": "Contar entidades cujo valor",
    "Value": "Valor",
    "Unit (optional)": "Unidade (opcional)",
    "Decimals": "Casas decimais",
    "Role": "Tipo",
    "Color": "Cor",
    "Fast spin (seconds)": "Giro rápido (segundos)",
    "Slow spin (seconds)": "Giro lento (segundos)",
    "Action": "Ação",
    "Navigation path": "Caminho de navegação",
    "URL": "URL",
    "Service": "Serviço",
    "Service data": "Dados do serviço",
    "Min active value": "Valor mínimo para ativar",
    "Show title": "Mostrar título",
    "Show icon": "Mostrar ícone",
    "Title size (px)": "Tamanho do título (px)",
    "Icon size (px)": "Tamanho do ícone (px)",
    "Chips top margin (px)": "Margem superior dos chips (px)",
    "Chips gap (px)": "Espaço entre os chips (px)",
    "Chip padding top (px)": "Preenchimento superior do chip (px)",
    "Chip padding right (px)": "Preenchimento direito do chip (px)",
    "Chip padding bottom (px)": "Preenchimento inferior do chip (px)",
    "Chip padding left (px)": "Preenchimento esquerdo do chip (px)",
    "Chip min width (px)": "Largura mínima do chip (px)",
    "Chip radius (px)": "Raio do chip (px)",
    "Chip inner gap (px)": "Espaço interno do chip (px)",
    "Chip icon (px)": "Ícone do chip (px)",
    "Chip text (px)": "Texto do chip (px)",
    "Indicator gap (px)": "Espaço entre os indicadores (px)",
    "Indicator size (px)": "Tamanho do indicador (px)",
    "Indicator radius (px)": "Raio do indicador (px)",
    "Indicator icon (px)": "Ícone do indicador (px)",
    "Name (optional)": "Nome (opcional)",
    "Must hold for (seconds)": "Deve persistir por (segundos)",
    "Value type": "Tipo de valor",
    "Attribute (optional)": "Atributo (opcional)",
    "Aggregation": "Agregação",
    "Operator": "Operador",
    "After (HH:MM)": "Depois de (HH:MM)",
    "Before (HH:MM)": "Antes de (HH:MM)",
    "When inactive": "Quando inativo",
    "Dim opacity (0–1)": "Opacidade atenuada (0–1)",
    "Animation": "Animação",
    "Animation speed (x)": "Velocidade da animação (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Dica (suporta {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Texto do selo (suporta {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Cor do selo",
    "Loading area registry…": "Carregando o registro de áreas…",
    "No visible chips configured for this area.": "Nenhum chip visível configurado para esta área.",
    "Living Room": "Sala de estar",
    "Movement": "Movimento",
    "Door": "Porta",
    "Preview": "Pré-visualização",
    "Preview unavailable": "Pré-visualização indisponível",
    "Active": "Ativo",
    "Hidden": "Oculto",
    "Dim": "Atenuado",
    "Inactive": "Inativo",
    "Preview unavailable — waiting for Home Assistant state.": "Pré-visualização indisponível — aguardando o estado do Home Assistant.",
    "hold {seconds}s before activating": "persistir por {seconds} s antes de ativar",
    "No entity resolved from the rule": "Nenhuma entidade resolvida a partir da regra",
    "numeric: {value}": "numérico: {value}",
    "rule matches": "a regra corresponde",
    "rule does not match": "a regra não corresponde",
    "Plain (large, no background)": "Simples (grande, sem fundo)",
    "Boxed (square, primary color)": "Em caixa (quadrado, cor primária)",
    "Follow Home Assistant ({unit})": "Seguir o Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Um número (média, soma, …)",
    "A count of entities matching a condition": "Uma contagem de entidades que correspondem a uma condição",
    "Is on / open / active": "Está ligado / aberto / ativo",
    "Is off / closed / inactive": "Está desligado / fechado / inativo",
    "Equals": "É igual a",
    "Not equals": "É diferente de",
    "Is one of": "É um destes",
    "Is not one of": "Não é um destes",
    "Contains": "Contém",
    "Greater than": "Maior que",
    "Greater or equal": "Maior ou igual a",
    "Less than": "Menor que",
    "Less or equal": "Menor ou igual a",
    "Average": "Média",
    "Sum": "Soma",
    "Minimum": "Mínimo",
    "Maximum": "Máximo",
    "First entity": "Primeira entidade",
    "Reset to defaults": "Restaurar padrões",
    "Text": "Texto",
    "Number": "Número",
    "Time of day": "Hora do dia",
    "Group: all of (AND)": "Grupo: todas (E)",
    "Group: any of (OR)": "Grupo: qualquer uma (OU)",
    "Group: NOT": "Grupo: NÃO",
    "Any entity matches": "Qualquer entidade corresponde",
    "All entities match": "Todas as entidades correspondem",
    "No entity matches": "Nenhuma entidade corresponde",
    "Is one of (comma-sep)": "É um destes (separados por vírgula)",
    "Is not one of (comma-sep)": "Não é um destes (separados por vírgula)",
    "Matches regex": "Corresponde ao regex",
    "Is truthy (on / open / …)": "É verdadeiro (ligado / aberto / …)",
    "Is falsy (off / closed / …)": "É falso (desligado / fechado / …)",
    "Sum of all": "Soma de todas",
    "Average of all": "Média de todas",
    "Count": "Contagem",
    "(default)": "(padrão)",
    "Hide when inactive": "Ocultar quando inativo",
    "Dim when inactive": "Atenuar quando inativo",
    "Always show": "Sempre mostrar",
    "None": "Nenhuma",
    "Pulse": "Pulsar",
    "Spin": "Girar",
    "Blink": "Piscar",
    "Bounce": "Quicar",
    "Shake": "Tremer",
    "None: the card's tap action is used.": "Nenhuma: a ação ao tocar do cartão é usada.",
    "None: the card's hold action is used.": "Nenhuma: a ação ao manter pressionado do cartão é usada.",
    "None: the card's double tap action is used.": "Nenhuma: a ação ao tocar duas vezes do cartão é usada.",
    "Select an area to see available chip types.": "Selecione uma área para ver os tipos de chip disponíveis.",
    "Custom chip": "Chip personalizado",
    "Threshold colors": "Cores por limite",
    "Rows are out of order": "As linhas estão fora de ordem",
    "Sort by value": "Ordenar por valor",
    "Add row": "Adicionar linha",
    "Remove threshold": "Remover limite",
    "Add all entities": "Adicionar todas as entidades",
    "Move up": "Mover para cima",
    "Move down": "Mover para baixo",
    "Remove chip": "Remover chip",
    "Tap action": "Ação ao tocar",
    "Hold action": "Ação ao manter pressionado",
    "Double tap action": "Ação ao tocar duas vezes",
    "Indicator {number}": "Indicador {number}",
    "When (trigger)": "Quando (gatilho)",
    "Condition {number}": "Condição {number}",
    "Override {number}": "Substituição {number}",
    "Remove override": "Remover substituição",
    "Condition": "Condição",
    "Display overrides (leave empty to use defaults)": "Substituições de exibição (deixe vazio para usar os padrões)",
    "Color override": "Cor personalizada",
    "Badge color override": "Cor do selo personalizada",
    "No extra conditions": "Nenhuma condição extra",
    "Remove indicator": "Remover indicador",
    "When": "Quando",
    "The primary trigger — the indicator shows when this rule is true.": "O gatilho principal — o indicador aparece quando esta regra é verdadeira.",
    "And if (optional)": "E se (opcional)",
    "Add condition": "Adicionar condição",
    "Every extra condition must also be true for the indicator to show.": "Todas as condições extras também devem ser verdadeiras para o indicador aparecer.",
    "Display (defaults)": "Exibição (padrões)",
    "Base color": "Cor base",
    "Conditional display (optional)": "Exibição condicional (opcional)",
    "Add override": "Adicionar substituição",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Substitui qualquer propriedade de exibição quando uma condição corresponde. A primeira correspondência prevalece. Campos vazios usam os padrões acima.",
    "Remove": "Remover",
    "Nested group — edit child rules via YAML for now.": "Grupo aninhado — por enquanto, edite as regras filhas via YAML.",
    "Rule": "Regra",
    "Remove area": "Remover área",
    "Add area": "Adicionar área",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "O cartão usa automaticamente o ícone da primeira área e une os nomes de todas as áreas com “+”. Substitua qualquer um deles em Estilo avançado.",
    "Choose an area first. The remaining settings will appear after selection.": "Escolha uma área primeiro. As demais configurações aparecerão após a seleção.",
    "Loading the Home Assistant area registry…": "Carregando o registro de áreas do Home Assistant…",
    "Card actions": "Ações do cartão",
    "Tap, hold & double tap actions for the whole card": "Ações ao tocar, ao manter pressionado e ao tocar duas vezes para o cartão inteiro",
    "Advanced styling": "Estilo avançado",
    "Customize sizes, colors and spacing": "Personalize tamanhos, cores e espaçamentos",
    "Leave a value empty to use the built-in default.": "Deixe um valor vazio para usar o padrão integrado.",
    "Title color": "Cor do título",
    "Icon color": "Cor do ícone",
    "Chips": "Chips",
    "Activity indicators": "Indicadores de atividade",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "A ordem dos chips define a ordem visual no cartão. Cada tipo de chip só pode ser adicionado uma vez.",
    "Activity Indicators": "Indicadores de atividade",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Escolha uma entidade para adicioná-la como indicador de atividade. O editor detecta um tipo automaticamente, que você pode ajustar depois.",
    "Click again to reset": "Clique novamente para restaurar",
    "{count} entity": { one: "{count} entidade", many: "{count} de entidades", other: "{count} entidades" },
    "{count} extra condition": { one: "{count} condição extra", many: "{count} de condições extras", other: "{count} condições extras" },
  },
  pl: {
    "Lights": "Światła",
    "Temperature": "Temperatura",
    "Humidity": "Wilgotność",
    "Music": "Muzyka",
    "Lux": "Natężenie światła",
    "Custom": "Własny",
    "Area": "Obszar",
    "Title text": "Tekst tytułu",
    "Icon override": "Własna ikona",
    "Icon style": "Styl ikony",
    "Entities": "Encje",
    "Hide when zero/inactive": "Ukryj, gdy zero/nieaktywny",
    "Use actual light colors": "Użyj rzeczywistych kolorów świateł",
    "Temperature unit": "Jednostka temperatury",
    "Active color": "Kolor aktywny",
    "Entity": "Encja",
    "Select an entity to add": "Wybierz encję do dodania",
    "Show all entities": "Pokaż wszystkie encje",
    "Entity (optional, default: the first entity)": "Encja (opcjonalnie, domyślnie: pierwsza encja)",
    "Show": "Pokaż",
    "Count entities whose value": "Zlicz encje, których wartość",
    "Value": "Wartość",
    "Unit (optional)": "Jednostka (opcjonalnie)",
    "Decimals": "Miejsca dziesiętne",
    "Role": "Rola",
    "Color": "Kolor",
    "Fast spin (seconds)": "Szybki obrót (sekundy)",
    "Slow spin (seconds)": "Wolny obrót (sekundy)",
    "Action": "Akcja",
    "Navigation path": "Ścieżka nawigacji",
    "URL": "URL",
    "Service": "Usługa",
    "Service data": "Dane usługi",
    "Min active value": "Min. wartość aktywna",
    "Show title": "Pokaż tytuł",
    "Show icon": "Pokaż ikonę",
    "Title size (px)": "Rozmiar tytułu (px)",
    "Icon size (px)": "Rozmiar ikony (px)",
    "Chips top margin (px)": "Górny margines chipów (px)",
    "Chips gap (px)": "Odstęp między chipami (px)",
    "Chip padding top (px)": "Margines wewn. chipa – góra (px)",
    "Chip padding right (px)": "Margines wewn. chipa – prawo (px)",
    "Chip padding bottom (px)": "Margines wewn. chipa – dół (px)",
    "Chip padding left (px)": "Margines wewn. chipa – lewo (px)",
    "Chip min width (px)": "Min. szerokość chipa (px)",
    "Chip radius (px)": "Promień chipa (px)",
    "Chip inner gap (px)": "Odstęp wewnątrz chipa (px)",
    "Chip icon (px)": "Ikona chipa (px)",
    "Chip text (px)": "Tekst chipa (px)",
    "Indicator gap (px)": "Odstęp między wskaźnikami (px)",
    "Indicator size (px)": "Rozmiar wskaźnika (px)",
    "Indicator radius (px)": "Promień wskaźnika (px)",
    "Indicator icon (px)": "Ikona wskaźnika (px)",
    "Name (optional)": "Nazwa (opcjonalnie)",
    "Must hold for (seconds)": "Musi się utrzymać przez (sekundy)",
    "Value type": "Typ wartości",
    "Attribute (optional)": "Atrybut (opcjonalnie)",
    "Aggregation": "Agregacja",
    "Operator": "Operator",
    "After (HH:MM)": "Po (GG:MM)",
    "Before (HH:MM)": "Przed (GG:MM)",
    "When inactive": "Gdy nieaktywny",
    "Dim opacity (0–1)": "Krycie przy przyciemnieniu (0–1)",
    "Animation": "Animacja",
    "Animation speed (x)": "Szybkość animacji (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Podpowiedź (obsługuje {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Tekst plakietki (obsługuje {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Kolor plakietki",
    "Loading area registry…": "Ładowanie rejestru obszarów…",
    "No visible chips configured for this area.": "Brak widocznych chipów skonfigurowanych dla tego obszaru.",
    "Living Room": "Salon",
    "Movement": "Ruch",
    "Door": "Drzwi",
    "Preview": "Podgląd",
    "Preview unavailable": "Podgląd niedostępny",
    "Active": "Aktywny",
    "Hidden": "Ukryty",
    "Dim": "Przyciemniony",
    "Inactive": "Nieaktywny",
    "Preview unavailable — waiting for Home Assistant state.": "Podgląd niedostępny — oczekiwanie na stan Home Assistant.",
    "hold {seconds}s before activating": "utrzymaj przez {seconds} s przed aktywacją",
    "No entity resolved from the rule": "Reguła nie wskazuje żadnej encji",
    "numeric: {value}": "wartość liczbowa: {value}",
    "rule matches": "reguła spełniona",
    "rule does not match": "reguła niespełniona",
    "Plain (large, no background)": "Zwykła (duża, bez tła)",
    "Boxed (square, primary color)": "W ramce (kwadrat, kolor podstawowy)",
    "Follow Home Assistant ({unit})": "Zgodnie z Home Assistant ({unit})",
    "Celsius (°C)": "Celsjusz (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Liczba (średnia, suma, …)",
    "A count of entities matching a condition": "Liczba encji spełniających warunek",
    "Is on / open / active": "Jest włączone / otwarte / aktywne",
    "Is off / closed / inactive": "Jest wyłączone / zamknięte / nieaktywne",
    "Equals": "Równa się",
    "Not equals": "Nie równa się",
    "Is one of": "Jest jednym z",
    "Is not one of": "Nie jest jednym z",
    "Contains": "Zawiera",
    "Greater than": "Większe niż",
    "Greater or equal": "Większe lub równe",
    "Less than": "Mniejsze niż",
    "Less or equal": "Mniejsze lub równe",
    "Average": "Średnia",
    "Sum": "Suma",
    "Minimum": "Minimum",
    "Maximum": "Maksimum",
    "First entity": "Pierwsza encja",
    "Reset to defaults": "Przywróć domyślne",
    "Text": "Tekst",
    "Number": "Liczba",
    "Time of day": "Pora dnia",
    "Group: all of (AND)": "Grupa: wszystkie (AND)",
    "Group: any of (OR)": "Grupa: dowolna z (OR)",
    "Group: NOT": "Grupa: NOT",
    "Any entity matches": "Dowolna encja spełnia",
    "All entities match": "Wszystkie encje spełniają",
    "No entity matches": "Żadna encja nie spełnia",
    "Is one of (comma-sep)": "Jest jednym z (rozdzielone przecinkami)",
    "Is not one of (comma-sep)": "Nie jest jednym z (rozdzielone przecinkami)",
    "Matches regex": "Pasuje do regex",
    "Is truthy (on / open / …)": "Jest prawdziwe (włączone / otwarte / …)",
    "Is falsy (off / closed / …)": "Jest fałszywe (wyłączone / zamknięte / …)",
    "Sum of all": "Suma wszystkich",
    "Average of all": "Średnia wszystkich",
    "Count": "Liczba",
    "(default)": "(domyślne)",
    "Hide when inactive": "Ukryj, gdy nieaktywny",
    "Dim when inactive": "Przyciemnij, gdy nieaktywny",
    "Always show": "Zawsze pokazuj",
    "None": "Brak",
    "Pulse": "Pulsowanie",
    "Spin": "Obrót",
    "Blink": "Mruganie",
    "Bounce": "Podskakiwanie",
    "Shake": "Drżenie",
    "None: the card's tap action is used.": "Brak: używana jest akcja dotknięcia karty.",
    "None: the card's hold action is used.": "Brak: używana jest akcja przytrzymania karty.",
    "None: the card's double tap action is used.": "Brak: używana jest akcja podwójnego dotknięcia karty.",
    "Select an area to see available chip types.": "Wybierz obszar, aby zobaczyć dostępne typy chipów.",
    "Custom chip": "Własny chip",
    "Threshold colors": "Kolory progów",
    "Rows are out of order": "Nieprawidłowa kolejność wierszy",
    "Sort by value": "Sortuj według wartości",
    "Add row": "Dodaj wiersz",
    "Remove threshold": "Usuń próg",
    "Add all entities": "Dodaj wszystkie encje",
    "Move up": "Przesuń w górę",
    "Move down": "Przesuń w dół",
    "Remove chip": "Usuń chip",
    "Tap action": "Akcja dotknięcia",
    "Hold action": "Akcja przytrzymania",
    "Double tap action": "Akcja podwójnego dotknięcia",
    "Indicator {number}": "Wskaźnik {number}",
    "When (trigger)": "Gdy (wyzwalacz)",
    "Condition {number}": "Warunek {number}",
    "Override {number}": "Nadpisanie {number}",
    "Remove override": "Usuń nadpisanie",
    "Condition": "Warunek",
    "Display overrides (leave empty to use defaults)": "Nadpisania wyglądu (zostaw puste, aby użyć domyślnych)",
    "Color override": "Nadpisanie koloru",
    "Badge color override": "Nadpisanie koloru plakietki",
    "No extra conditions": "Brak dodatkowych warunków",
    "Remove indicator": "Usuń wskaźnik",
    "When": "Gdy",
    "The primary trigger — the indicator shows when this rule is true.": "Główny wyzwalacz — wskaźnik jest widoczny, gdy ta reguła jest spełniona.",
    "And if (optional)": "I jeśli (opcjonalnie)",
    "Add condition": "Dodaj warunek",
    "Every extra condition must also be true for the indicator to show.": "Aby wskaźnik był widoczny, każdy dodatkowy warunek również musi być spełniony.",
    "Display (defaults)": "Wygląd (domyślny)",
    "Base color": "Kolor bazowy",
    "Conditional display (optional)": "Wygląd warunkowy (opcjonalnie)",
    "Add override": "Dodaj nadpisanie",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Nadpisz dowolną właściwość wyglądu, gdy warunek jest spełniony. Wygrywa pierwsze dopasowanie. Puste pola przyjmują wartości domyślne z góry.",
    "Remove": "Usuń",
    "Nested group — edit child rules via YAML for now.": "Grupa zagnieżdżona — reguły podrzędne edytuj na razie w YAML.",
    "Rule": "Reguła",
    "Remove area": "Usuń obszar",
    "Add area": "Dodaj obszar",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Karta automatycznie używa ikony pierwszego obszaru i łączy nazwy wszystkich obszarów znakiem „+”. Oba ustawienia można zmienić w sekcji Zaawansowana stylizacja.",
    "Choose an area first. The remaining settings will appear after selection.": "Najpierw wybierz obszar. Pozostałe ustawienia pojawią się po wyborze.",
    "Loading the Home Assistant area registry…": "Ładowanie rejestru obszarów Home Assistant…",
    "Card actions": "Akcje karty",
    "Tap, hold & double tap actions for the whole card": "Akcje dotknięcia, przytrzymania i podwójnego dotknięcia dla całej karty",
    "Advanced styling": "Zaawansowana stylizacja",
    "Customize sizes, colors and spacing": "Dostosuj rozmiary, kolory i odstępy",
    "Leave a value empty to use the built-in default.": "Zostaw wartość pustą, aby użyć wbudowanej wartości domyślnej.",
    "Title color": "Kolor tytułu",
    "Icon color": "Kolor ikony",
    "Chips": "Chipy",
    "Activity indicators": "Wskaźniki aktywności",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Kolejność chipów określa ich kolejność na karcie. Każdy typ chipa można dodać tylko raz.",
    "Activity Indicators": "Wskaźniki aktywności",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Wybierz encję, aby dodać ją jako wskaźnik aktywności. Edytor automatycznie wykrywa rolę, którą można potem zmienić.",
    "Click again to reset": "Kliknij ponownie, aby zresetować",
    "{count} entity": { one: "{count} encja", few: "{count} encje", many: "{count} encji", other: "{count} encji" },
    "{count} extra condition": { one: "{count} dodatkowy warunek", few: "{count} dodatkowe warunki", many: "{count} dodatkowych warunków", other: "{count} dodatkowego warunku" },
  },
  ru: {
    "Lights": "Свет",
    "Temperature": "Температура",
    "Humidity": "Влажность",
    "Music": "Музыка",
    "Lux": "Освещённость",
    "Custom": "Своё",
    "Area": "Помещение",
    "Title text": "Текст заголовка",
    "Icon override": "Другой значок",
    "Icon style": "Стиль значка",
    "Entities": "Объекты",
    "Hide when zero/inactive": "Скрывать при нуле или неактивности",
    "Use actual light colors": "Использовать реальные цвета света",
    "Temperature unit": "Единица температуры",
    "Active color": "Цвет в активном состоянии",
    "Entity": "Объект",
    "Select an entity to add": "Выберите объект для добавления",
    "Show all entities": "Показать все объекты",
    "Entity (optional, default: the first entity)": "Объект (необязательно, по умолчанию первый)",
    "Show": "Показывать",
    "Count entities whose value": "Считать объекты, значение которых",
    "Value": "Значение",
    "Unit (optional)": "Единица измерения (необязательно)",
    "Decimals": "Знаков после запятой",
    "Role": "Роль",
    "Color": "Цвет",
    "Fast spin (seconds)": "Быстрое вращение (секунды)",
    "Slow spin (seconds)": "Медленное вращение (секунды)",
    "Action": "Действие",
    "Navigation path": "Путь навигации",
    "URL": "URL",
    "Service": "Служба",
    "Service data": "Данные службы",
    "Min active value": "Мин. значение для активности",
    "Show title": "Показывать заголовок",
    "Show icon": "Показывать значок",
    "Title size (px)": "Размер заголовка (px)",
    "Icon size (px)": "Размер значка (px)",
    "Chips top margin (px)": "Верхний отступ чипов (px)",
    "Chips gap (px)": "Промежуток между чипами (px)",
    "Chip padding top (px)": "Внутренний отступ чипа сверху (px)",
    "Chip padding right (px)": "Внутренний отступ чипа справа (px)",
    "Chip padding bottom (px)": "Внутренний отступ чипа снизу (px)",
    "Chip padding left (px)": "Внутренний отступ чипа слева (px)",
    "Chip min width (px)": "Мин. ширина чипа (px)",
    "Chip radius (px)": "Радиус чипа (px)",
    "Chip inner gap (px)": "Промежуток внутри чипа (px)",
    "Chip icon (px)": "Значок чипа (px)",
    "Chip text (px)": "Текст чипа (px)",
    "Indicator gap (px)": "Промежуток между индикаторами (px)",
    "Indicator size (px)": "Размер индикатора (px)",
    "Indicator radius (px)": "Радиус индикатора (px)",
    "Indicator icon (px)": "Значок индикатора (px)",
    "Name (optional)": "Название (необязательно)",
    "Must hold for (seconds)": "Должно сохраняться (секунды)",
    "Value type": "Тип значения",
    "Attribute (optional)": "Атрибут (необязательно)",
    "Aggregation": "Агрегация",
    "Operator": "Оператор",
    "After (HH:MM)": "После (ЧЧ:ММ)",
    "Before (HH:MM)": "До (ЧЧ:ММ)",
    "When inactive": "В неактивном состоянии",
    "Dim opacity (0–1)": "Прозрачность при затемнении (0–1)",
    "Animation": "Анимация",
    "Animation speed (x)": "Скорость анимации (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Подсказка (поддерживает {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Текст бейджа (поддерживает {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Цвет бейджа",
    "Loading area registry…": "Загрузка реестра помещений…",
    "No visible chips configured for this area.": "Для этого помещения не настроено видимых чипов.",
    "Living Room": "Гостиная",
    "Movement": "Движение",
    "Door": "Дверь",
    "Preview": "Предпросмотр",
    "Preview unavailable": "Предпросмотр недоступен",
    "Active": "Активен",
    "Hidden": "Скрыт",
    "Dim": "Затемнён",
    "Inactive": "Неактивен",
    "Preview unavailable — waiting for Home Assistant state.": "Предпросмотр недоступен — ожидание состояния Home Assistant.",
    "hold {seconds}s before activating": "удерживать {seconds} с до активации",
    "No entity resolved from the rule": "Правило не определило ни одного объекта",
    "numeric: {value}": "число: {value}",
    "rule matches": "правило выполняется",
    "rule does not match": "правило не выполняется",
    "Plain (large, no background)": "Простой (крупный, без фона)",
    "Boxed (square, primary color)": "В рамке (квадрат, основной цвет)",
    "Follow Home Assistant ({unit})": "Как в Home Assistant ({unit})",
    "Celsius (°C)": "Цельсий (°C)",
    "Fahrenheit (°F)": "Фаренгейт (°F)",
    "A number (average, sum, …)": "Число (среднее, сумма, …)",
    "A count of entities matching a condition": "Количество объектов, удовлетворяющих условию",
    "Is on / open / active": "Включено / открыто / активно",
    "Is off / closed / inactive": "Выключено / закрыто / неактивно",
    "Equals": "Равно",
    "Not equals": "Не равно",
    "Is one of": "Одно из",
    "Is not one of": "Не одно из",
    "Contains": "Содержит",
    "Greater than": "Больше",
    "Greater or equal": "Больше или равно",
    "Less than": "Меньше",
    "Less or equal": "Меньше или равно",
    "Average": "Среднее",
    "Sum": "Сумма",
    "Minimum": "Минимум",
    "Maximum": "Максимум",
    "First entity": "Первый объект",
    "Reset to defaults": "Сбросить по умолчанию",
    "Text": "Текст",
    "Number": "Число",
    "Time of day": "Время суток",
    "Group: all of (AND)": "Группа: все из (И)",
    "Group: any of (OR)": "Группа: любое из (ИЛИ)",
    "Group: NOT": "Группа: НЕ",
    "Any entity matches": "Любой объект соответствует",
    "All entities match": "Все объекты соответствуют",
    "No entity matches": "Ни один объект не соответствует",
    "Is one of (comma-sep)": "Одно из (через запятую)",
    "Is not one of (comma-sep)": "Не одно из (через запятую)",
    "Matches regex": "Соответствует regex",
    "Is truthy (on / open / …)": "Истинно (вкл. / открыто / …)",
    "Is falsy (off / closed / …)": "Ложно (выкл. / закрыто / …)",
    "Sum of all": "Сумма всех",
    "Average of all": "Среднее всех",
    "Count": "Количество",
    "(default)": "(по умолчанию)",
    "Hide when inactive": "Скрывать, когда неактивен",
    "Dim when inactive": "Затемнять, когда неактивен",
    "Always show": "Всегда показывать",
    "None": "Нет",
    "Pulse": "Пульсация",
    "Spin": "Вращение",
    "Blink": "Мигание",
    "Bounce": "Подпрыгивание",
    "Shake": "Встряхивание",
    "None: the card's tap action is used.": "Нет: используется действие карточки при нажатии.",
    "None: the card's hold action is used.": "Нет: используется действие карточки при удержании.",
    "None: the card's double tap action is used.": "Нет: используется действие карточки при двойном нажатии.",
    "Select an area to see available chip types.": "Выберите помещение, чтобы увидеть доступные типы чипов.",
    "Custom chip": "Свой чип",
    "Threshold colors": "Цвета по порогам",
    "Rows are out of order": "Строки расположены не по порядку",
    "Sort by value": "Сортировать по значению",
    "Add row": "Добавить строку",
    "Remove threshold": "Удалить порог",
    "Add all entities": "Добавить все объекты",
    "Move up": "Переместить вверх",
    "Move down": "Переместить вниз",
    "Remove chip": "Удалить чип",
    "Tap action": "Действие при нажатии",
    "Hold action": "Действие при удержании",
    "Double tap action": "Действие при двойном нажатии",
    "Indicator {number}": "Индикатор {number}",
    "When (trigger)": "Когда (триггер)",
    "Condition {number}": "Условие {number}",
    "Override {number}": "Переопределение {number}",
    "Remove override": "Удалить переопределение",
    "Condition": "Условие",
    "Display overrides (leave empty to use defaults)": "Переопределения отображения (оставьте пустым для значений по умолчанию)",
    "Color override": "Другой цвет",
    "Badge color override": "Другой цвет бейджа",
    "No extra conditions": "Нет дополнительных условий",
    "Remove indicator": "Удалить индикатор",
    "When": "Когда",
    "The primary trigger — the indicator shows when this rule is true.": "Основной триггер: индикатор отображается, когда это правило выполняется.",
    "And if (optional)": "И если (необязательно)",
    "Add condition": "Добавить условие",
    "Every extra condition must also be true for the indicator to show.": "Чтобы индикатор отображался, должны выполняться и все дополнительные условия.",
    "Display (defaults)": "Отображение (по умолчанию)",
    "Base color": "Основной цвет",
    "Conditional display (optional)": "Условное отображение (необязательно)",
    "Add override": "Добавить переопределение",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Переопределяйте любое свойство отображения при выполнении условия. Применяется первое подходящее. Пустые поля используют значения по умолчанию, указанные выше.",
    "Remove": "Удалить",
    "Nested group — edit child rules via YAML for now.": "Вложенная группа: пока редактируйте дочерние правила через YAML.",
    "Rule": "Правило",
    "Remove area": "Удалить помещение",
    "Add area": "Добавить помещение",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Карточка автоматически использует значок первого помещения и объединяет названия всех помещений знаком «+». Изменить это можно в разделе «Расширенное оформление».",
    "Choose an area first. The remaining settings will appear after selection.": "Сначала выберите помещение. Остальные настройки появятся после выбора.",
    "Loading the Home Assistant area registry…": "Загрузка реестра помещений Home Assistant…",
    "Card actions": "Действия карточки",
    "Tap, hold & double tap actions for the whole card": "Действия при нажатии, удержании и двойном нажатии для всей карточки",
    "Advanced styling": "Расширенное оформление",
    "Customize sizes, colors and spacing": "Настройка размеров, цветов и отступов",
    "Leave a value empty to use the built-in default.": "Оставьте поле пустым, чтобы использовать значение по умолчанию.",
    "Title color": "Цвет заголовка",
    "Icon color": "Цвет значка",
    "Chips": "Чипы",
    "Activity indicators": "Индикаторы активности",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Порядок чипов определяет их расположение на карточке. Каждый тип чипа можно добавить только один раз.",
    "Activity Indicators": "Индикаторы активности",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Выберите объект, чтобы добавить его как индикатор активности. Редактор автоматически определит роль, которую можно изменить позже.",
    "Click again to reset": "Нажмите ещё раз для сброса",
    "{count} entity": { one: "{count} объект", few: "{count} объекта", many: "{count} объектов", other: "{count} объекта" },
    "{count} extra condition": { one: "{count} доп. условие", few: "{count} доп. условия", many: "{count} доп. условий", other: "{count} доп. условия" },
  },
  "zh-Hans": {
    "Lights": "灯光",
    "Temperature": "温度",
    "Humidity": "湿度",
    "Music": "音乐",
    "Lux": "照度",
    "Custom": "自定义",
    "Area": "区域",
    "Title text": "标题文字",
    "Icon override": "覆盖图标",
    "Icon style": "图标样式",
    "Entities": "实体",
    "Hide when zero/inactive": "为零/未激活时隐藏",
    "Use actual light colors": "使用灯光实际颜色",
    "Temperature unit": "温度单位",
    "Active color": "激活颜色",
    "Entity": "实体",
    "Select an entity to add": "选择要添加的实体",
    "Show all entities": "显示所有实体",
    "Entity (optional, default: the first entity)": "实体（可选，默认：第一个实体）",
    "Show": "显示",
    "Count entities whose value": "统计其值满足以下条件的实体",
    "Value": "值",
    "Unit (optional)": "单位（可选）",
    "Decimals": "小数位数",
    "Role": "角色",
    "Color": "颜色",
    "Fast spin (seconds)": "快速旋转（秒）",
    "Slow spin (seconds)": "慢速旋转（秒）",
    "Action": "操作",
    "Navigation path": "导航路径",
    "URL": "URL",
    "Service": "服务",
    "Service data": "服务数据",
    "Min active value": "最小激活值",
    "Show title": "显示标题",
    "Show icon": "显示图标",
    "Title size (px)": "标题大小（px）",
    "Icon size (px)": "图标大小（px）",
    "Chips top margin (px)": "标签上边距（px）",
    "Chips gap (px)": "标签间距（px）",
    "Chip padding top (px)": "标签上内边距（px）",
    "Chip padding right (px)": "标签右内边距（px）",
    "Chip padding bottom (px)": "标签下内边距（px）",
    "Chip padding left (px)": "标签左内边距（px）",
    "Chip min width (px)": "标签最小宽度（px）",
    "Chip radius (px)": "标签圆角（px）",
    "Chip inner gap (px)": "标签内部间距（px）",
    "Chip icon (px)": "标签图标大小（px）",
    "Chip text (px)": "标签文字大小（px）",
    "Indicator gap (px)": "指示器间距（px）",
    "Indicator size (px)": "指示器大小（px）",
    "Indicator radius (px)": "指示器圆角（px）",
    "Indicator icon (px)": "指示器图标大小（px）",
    "Name (optional)": "名称（可选）",
    "Must hold for (seconds)": "需持续（秒）",
    "Value type": "值类型",
    "Attribute (optional)": "属性（可选）",
    "Aggregation": "聚合方式",
    "Operator": "运算符",
    "After (HH:MM)": "晚于（HH:MM）",
    "Before (HH:MM)": "早于（HH:MM）",
    "When inactive": "未激活时",
    "Dim opacity (0–1)": "变暗不透明度（0–1）",
    "Animation": "动画",
    "Animation speed (x)": "动画速度（x）",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "工具提示（支持 {{state}}、{{value}}、{{attr.X}}）",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "徽章文字（支持 {{state}}、{{value}}、{{attr.X}}）",
    "Badge color": "徽章颜色",
    "Loading area registry…": "正在加载区域注册表…",
    "No visible chips configured for this area.": "此区域未配置可见的标签。",
    "Living Room": "客厅",
    "Movement": "运动",
    "Door": "门",
    "Preview": "预览",
    "Preview unavailable": "预览不可用",
    "Active": "激活",
    "Hidden": "隐藏",
    "Dim": "变暗",
    "Inactive": "未激活",
    "Preview unavailable — waiting for Home Assistant state.": "预览不可用——正在等待 Home Assistant 状态。",
    "hold {seconds}s before activating": "需持续 {seconds} 秒后才激活",
    "No entity resolved from the rule": "规则未解析出任何实体",
    "numeric: {value}": "数值：{value}",
    "rule matches": "规则匹配",
    "rule does not match": "规则不匹配",
    "Plain (large, no background)": "简约（大号，无背景）",
    "Boxed (square, primary color)": "方框（方形，主色）",
    "Follow Home Assistant ({unit})": "跟随 Home Assistant（{unit}）",
    "Celsius (°C)": "摄氏度（°C）",
    "Fahrenheit (°F)": "华氏度（°F）",
    "A number (average, sum, …)": "数值（平均值、总和等）",
    "A count of entities matching a condition": "符合条件的实体数量",
    "Is on / open / active": "为开启 / 打开 / 激活",
    "Is off / closed / inactive": "为关闭 / 闭合 / 未激活",
    "Equals": "等于",
    "Not equals": "不等于",
    "Is one of": "是以下之一",
    "Is not one of": "不是以下任一",
    "Contains": "包含",
    "Greater than": "大于",
    "Greater or equal": "大于或等于",
    "Less than": "小于",
    "Less or equal": "小于或等于",
    "Average": "平均值",
    "Sum": "总和",
    "Minimum": "最小值",
    "Maximum": "最大值",
    "First entity": "第一个实体",
    "Reset to defaults": "重置为默认值",
    "Text": "文本",
    "Number": "数值",
    "Time of day": "时间段",
    "Group: all of (AND)": "分组：全部满足（AND）",
    "Group: any of (OR)": "分组：任一满足（OR）",
    "Group: NOT": "分组：非（NOT）",
    "Any entity matches": "任一实体匹配",
    "All entities match": "所有实体匹配",
    "No entity matches": "没有实体匹配",
    "Is one of (comma-sep)": "是以下之一（逗号分隔）",
    "Is not one of (comma-sep)": "不是以下任一（逗号分隔）",
    "Matches regex": "匹配正则表达式",
    "Is truthy (on / open / …)": "为真值（开启 / 打开 / …）",
    "Is falsy (off / closed / …)": "为假值（关闭 / 闭合 / …）",
    "Sum of all": "全部之和",
    "Average of all": "全部平均值",
    "Count": "计数",
    "(default)": "（默认）",
    "Hide when inactive": "未激活时隐藏",
    "Dim when inactive": "未激活时变暗",
    "Always show": "始终显示",
    "None": "无",
    "Pulse": "脉冲",
    "Spin": "旋转",
    "Blink": "闪烁",
    "Bounce": "弹跳",
    "Shake": "抖动",
    "None: the card's tap action is used.": "无：使用卡片的点击操作。",
    "None: the card's hold action is used.": "无：使用卡片的长按操作。",
    "None: the card's double tap action is used.": "无：使用卡片的双击操作。",
    "Select an area to see available chip types.": "选择区域以查看可用的标签类型。",
    "Custom chip": "自定义标签",
    "Threshold colors": "阈值颜色",
    "Rows are out of order": "行顺序有误",
    "Sort by value": "按值排序",
    "Add row": "添加行",
    "Remove threshold": "移除阈值",
    "Add all entities": "添加所有实体",
    "Move up": "上移",
    "Move down": "下移",
    "Remove chip": "移除标签",
    "Tap action": "点击操作",
    "Hold action": "长按操作",
    "Double tap action": "双击操作",
    "Indicator {number}": "指示器 {number}",
    "When (trigger)": "何时（触发条件）",
    "Condition {number}": "条件 {number}",
    "Override {number}": "覆盖 {number}",
    "Remove override": "移除覆盖",
    "Condition": "条件",
    "Display overrides (leave empty to use defaults)": "显示覆盖（留空则使用默认值）",
    "Color override": "覆盖颜色",
    "Badge color override": "覆盖徽章颜色",
    "No extra conditions": "无额外条件",
    "Remove indicator": "移除指示器",
    "When": "何时",
    "The primary trigger — the indicator shows when this rule is true.": "主要触发条件：此规则为真时显示指示器。",
    "And if (optional)": "并且如果（可选）",
    "Add condition": "添加条件",
    "Every extra condition must also be true for the indicator to show.": "每个额外条件也必须为真，指示器才会显示。",
    "Display (defaults)": "显示（默认值）",
    "Base color": "基础颜色",
    "Conditional display (optional)": "条件显示（可选）",
    "Add override": "添加覆盖",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "条件匹配时可覆盖任意显示属性。先匹配者生效。留空的字段将使用上方的默认值。",
    "Remove": "移除",
    "Nested group — edit child rules via YAML for now.": "嵌套分组：目前请通过 YAML 编辑子规则。",
    "Rule": "规则",
    "Remove area": "移除区域",
    "Add area": "添加区域",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "卡片会自动使用第一个区域的图标，并以“+”连接所有区域名称。可在“高级样式”中覆盖这两项。",
    "Choose an area first. The remaining settings will appear after selection.": "请先选择区域。选择后将显示其余设置。",
    "Loading the Home Assistant area registry…": "正在加载 Home Assistant 区域注册表…",
    "Card actions": "卡片操作",
    "Tap, hold & double tap actions for the whole card": "整张卡片的点击、长按和双击操作",
    "Advanced styling": "高级样式",
    "Customize sizes, colors and spacing": "自定义大小、颜色和间距",
    "Leave a value empty to use the built-in default.": "留空则使用内置默认值。",
    "Title color": "标题颜色",
    "Icon color": "图标颜色",
    "Chips": "标签",
    "Activity indicators": "活动指示器",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "标签顺序决定其在卡片上的显示顺序。每种标签类型只能添加一次。",
    "Activity Indicators": "活动指示器",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "选择一个实体将其添加为活动指示器。编辑器会自动检测角色，之后可再调整。",
    "Click again to reset": "再次点击以重置",
    "{count} entity": { other: "{count} 个实体" },
    "{count} extra condition": { other: "{count} 个额外条件" },
  },
  sv: {
    "Lights": "Lampor",
    "Temperature": "Temperatur",
    "Humidity": "Luftfuktighet",
    "Music": "Musik",
    "Lux": "Lux",
    "Custom": "Anpassad",
    "Area": "Område",
    "Title text": "Titeltext",
    "Icon override": "Åsidosatt ikon",
    "Icon style": "Ikonstil",
    "Entities": "Entiteter",
    "Hide when zero/inactive": "Dölj när noll/inaktiv",
    "Use actual light colors": "Använd lampornas faktiska färger",
    "Temperature unit": "Temperaturenhet",
    "Active color": "Färg när aktiv",
    "Entity": "Entitet",
    "Select an entity to add": "Välj en entitet att lägga till",
    "Show all entities": "Visa alla entiteter",
    "Entity (optional, default: the first entity)": "Entitet (valfritt, standard: den första entiteten)",
    "Show": "Visa",
    "Count entities whose value": "Räkna entiteter vars värde",
    "Value": "Värde",
    "Unit (optional)": "Enhet (valfritt)",
    "Decimals": "Decimaler",
    "Role": "Roll",
    "Color": "Färg",
    "Fast spin (seconds)": "Snabb rotation (sekunder)",
    "Slow spin (seconds)": "Långsam rotation (sekunder)",
    "Action": "Åtgärd",
    "Navigation path": "Navigeringssökväg",
    "URL": "URL",
    "Service": "Tjänst",
    "Service data": "Tjänstedata",
    "Min active value": "Lägsta aktiva värde",
    "Show title": "Visa titel",
    "Show icon": "Visa ikon",
    "Title size (px)": "Titelstorlek (px)",
    "Icon size (px)": "Ikonstorlek (px)",
    "Chips top margin (px)": "Chips, övre marginal (px)",
    "Chips gap (px)": "Chips, avstånd (px)",
    "Chip padding top (px)": "Chip, utfyllnad upptill (px)",
    "Chip padding right (px)": "Chip, utfyllnad till höger (px)",
    "Chip padding bottom (px)": "Chip, utfyllnad nedtill (px)",
    "Chip padding left (px)": "Chip, utfyllnad till vänster (px)",
    "Chip min width (px)": "Chip, minsta bredd (px)",
    "Chip radius (px)": "Chip, hörnradie (px)",
    "Chip inner gap (px)": "Chip, inre avstånd (px)",
    "Chip icon (px)": "Chip, ikon (px)",
    "Chip text (px)": "Chip, text (px)",
    "Indicator gap (px)": "Indikatorer, avstånd (px)",
    "Indicator size (px)": "Indikatorstorlek (px)",
    "Indicator radius (px)": "Indikator, hörnradie (px)",
    "Indicator icon (px)": "Indikator, ikon (px)",
    "Name (optional)": "Namn (valfritt)",
    "Must hold for (seconds)": "Måste gälla i (sekunder)",
    "Value type": "Värdetyp",
    "Attribute (optional)": "Attribut (valfritt)",
    "Aggregation": "Aggregering",
    "Operator": "Operator",
    "After (HH:MM)": "Efter (TT:MM)",
    "Before (HH:MM)": "Före (TT:MM)",
    "When inactive": "När inaktiv",
    "Dim opacity (0–1)": "Opacitet när tonad (0–1)",
    "Animation": "Animering",
    "Animation speed (x)": "Animeringshastighet (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Verktygstips (stöder {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Märkestext (stöder {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Märkesfärg",
    "Loading area registry…": "Läser in områdesregistret…",
    "No visible chips configured for this area.": "Inga synliga chips har konfigurerats för det här området.",
    "Living Room": "Vardagsrum",
    "Movement": "Rörelse",
    "Door": "Dörr",
    "Preview": "Förhandsvisning",
    "Preview unavailable": "Förhandsvisning saknas",
    "Active": "Aktiv",
    "Hidden": "Dold",
    "Dim": "Tonad",
    "Inactive": "Inaktiv",
    "Preview unavailable — waiting for Home Assistant state.": "Förhandsvisning saknas – väntar på tillstånd från Home Assistant.",
    "hold {seconds}s before activating": "måste gälla i {seconds} s innan aktivering",
    "No entity resolved from the rule": "Ingen entitet kunde hittas utifrån regeln",
    "numeric: {value}": "numeriskt: {value}",
    "rule matches": "regeln stämmer",
    "rule does not match": "regeln stämmer inte",
    "Plain (large, no background)": "Enkel (stor, ingen bakgrund)",
    "Boxed (square, primary color)": "Ruta (kvadratisk, primärfärg)",
    "Follow Home Assistant ({unit})": "Följ Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Ett tal (medelvärde, summa, …)",
    "A count of entities matching a condition": "Antal entiteter som uppfyller ett villkor",
    "Is on / open / active": "Är på / öppen / aktiv",
    "Is off / closed / inactive": "Är av / stängd / inaktiv",
    "Equals": "Är lika med",
    "Not equals": "Är inte lika med",
    "Is one of": "Är något av",
    "Is not one of": "Är inget av",
    "Contains": "Innehåller",
    "Greater than": "Större än",
    "Greater or equal": "Större än eller lika med",
    "Less than": "Mindre än",
    "Less or equal": "Mindre än eller lika med",
    "Average": "Medelvärde",
    "Sum": "Summa",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Första entiteten",
    "Reset to defaults": "Återställ till standard",
    "Text": "Text",
    "Number": "Tal",
    "Time of day": "Tid på dygnet",
    "Group: all of (AND)": "Grupp: alla av (OCH)",
    "Group: any of (OR)": "Grupp: någon av (ELLER)",
    "Group: NOT": "Grupp: INTE",
    "Any entity matches": "Någon entitet stämmer",
    "All entities match": "Alla entiteter stämmer",
    "No entity matches": "Ingen entitet stämmer",
    "Is one of (comma-sep)": "Är något av (kommaseparerat)",
    "Is not one of (comma-sep)": "Är inget av (kommaseparerat)",
    "Matches regex": "Matchar regex",
    "Is truthy (on / open / …)": "Är sant (på / öppen / …)",
    "Is falsy (off / closed / …)": "Är falskt (av / stängd / …)",
    "Sum of all": "Summan av alla",
    "Average of all": "Medelvärdet av alla",
    "Count": "Antal",
    "(default)": "(standard)",
    "Hide when inactive": "Dölj när inaktiv",
    "Dim when inactive": "Tona ned när inaktiv",
    "Always show": "Visa alltid",
    "None": "Ingen",
    "Pulse": "Pulsera",
    "Spin": "Rotera",
    "Blink": "Blinka",
    "Bounce": "Studsa",
    "Shake": "Skaka",
    "None: the card's tap action is used.": "Ingen: kortets tryckåtgärd används.",
    "None: the card's hold action is used.": "Ingen: kortets håll-åtgärd används.",
    "None: the card's double tap action is used.": "Ingen: kortets dubbeltrycksåtgärd används.",
    "Select an area to see available chip types.": "Välj ett område för att se tillgängliga chiptyper.",
    "Custom chip": "Anpassad chip",
    "Threshold colors": "Tröskelfärger",
    "Rows are out of order": "Raderna är inte i ordning",
    "Sort by value": "Sortera efter värde",
    "Add row": "Lägg till rad",
    "Remove threshold": "Ta bort tröskelvärde",
    "Add all entities": "Lägg till alla entiteter",
    "Move up": "Flytta upp",
    "Move down": "Flytta ned",
    "Remove chip": "Ta bort chip",
    "Tap action": "Tryckåtgärd",
    "Hold action": "Håll-åtgärd",
    "Double tap action": "Dubbeltrycksåtgärd",
    "Indicator {number}": "Indikator {number}",
    "When (trigger)": "När (utlösare)",
    "Condition {number}": "Villkor {number}",
    "Override {number}": "Åsidosättning {number}",
    "Remove override": "Ta bort åsidosättning",
    "Condition": "Villkor",
    "Display overrides (leave empty to use defaults)": "Åsidosättningar av visning (lämna tomt för att använda standard)",
    "Color override": "Åsidosatt färg",
    "Badge color override": "Åsidosatt märkesfärg",
    "No extra conditions": "Inga extra villkor",
    "Remove indicator": "Ta bort indikator",
    "When": "När",
    "The primary trigger — the indicator shows when this rule is true.": "Den primära utlösaren – indikatorn visas när den här regeln är sann.",
    "And if (optional)": "Och om (valfritt)",
    "Add condition": "Lägg till villkor",
    "Every extra condition must also be true for the indicator to show.": "Alla extra villkor måste också vara sanna för att indikatorn ska visas.",
    "Display (defaults)": "Visning (standard)",
    "Base color": "Grundfärg",
    "Conditional display (optional)": "Villkorsstyrd visning (valfritt)",
    "Add override": "Lägg till åsidosättning",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Åsidosätt valfri visningsegenskap när ett villkor stämmer. Den första träffen gäller. Tomma fält använder standardvärdena ovan.",
    "Remove": "Ta bort",
    "Nested group — edit child rules via YAML for now.": "Kapslad grupp – redigera underordnade regler via YAML tills vidare.",
    "Rule": "Regel",
    "Remove area": "Ta bort område",
    "Add area": "Lägg till område",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kortet använder automatiskt det första områdets ikon och sammanfogar alla områdesnamn med ”+”. Åsidosätt något av dem under Avancerad stil.",
    "Choose an area first. The remaining settings will appear after selection.": "Välj först ett område. Övriga inställningar visas efter valet.",
    "Loading the Home Assistant area registry…": "Läser in Home Assistants områdesregister…",
    "Card actions": "Kortåtgärder",
    "Tap, hold & double tap actions for the whole card": "Tryck-, håll- och dubbeltrycksåtgärder för hela kortet",
    "Advanced styling": "Avancerad stil",
    "Customize sizes, colors and spacing": "Anpassa storlekar, färger och avstånd",
    "Leave a value empty to use the built-in default.": "Lämna ett värde tomt för att använda inbyggt standardvärde.",
    "Title color": "Titelfärg",
    "Icon color": "Ikonfärg",
    "Chips": "Chips",
    "Activity indicators": "Aktivitetsindikatorer",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Chipordningen styr den visuella ordningen på kortet. Varje chiptyp kan läggas till en gång.",
    "Activity Indicators": "Aktivitetsindikatorer",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Välj en entitet för att lägga till den som aktivitetsindikator. Redigeraren identifierar en roll automatiskt, som du kan justera efteråt.",
    "Click again to reset": "Klicka igen för att återställa",
    "{count} entity": { one: "{count} entitet", other: "{count} entiteter" },
    "{count} extra condition": { one: "{count} extra villkor", other: "{count} extra villkor" },
  },
  nb: {
    "Lights": "Lys",
    "Temperature": "Temperatur",
    "Humidity": "Luftfuktighet",
    "Music": "Musikk",
    "Lux": "Lux",
    "Custom": "Egendefinert",
    "Area": "Område",
    "Title text": "Tittel",
    "Icon override": "Overstyr ikon",
    "Icon style": "Ikonstil",
    "Entities": "Entiteter",
    "Hide when zero/inactive": "Skjul ved null/inaktiv",
    "Use actual light colors": "Bruk faktiske lysfarger",
    "Temperature unit": "Temperaturenhet",
    "Active color": "Aktiv farge",
    "Entity": "Entitet",
    "Select an entity to add": "Velg en entitet å legge til",
    "Show all entities": "Vis alle entiteter",
    "Entity (optional, default: the first entity)": "Entitet (valgfritt, standard: første entitet)",
    "Show": "Vis",
    "Count entities whose value": "Tell entiteter der verdien",
    "Value": "Verdi",
    "Unit (optional)": "Enhet (valgfritt)",
    "Decimals": "Desimaler",
    "Role": "Rolle",
    "Color": "Farge",
    "Fast spin (seconds)": "Rask rotasjon (sekunder)",
    "Slow spin (seconds)": "Sakte rotasjon (sekunder)",
    "Action": "Handling",
    "Navigation path": "Navigasjonssti",
    "URL": "URL",
    "Service": "Tjeneste",
    "Service data": "Tjenestedata",
    "Min active value": "Minste aktive verdi",
    "Show title": "Vis tittel",
    "Show icon": "Vis ikon",
    "Title size (px)": "Tittelstørrelse (px)",
    "Icon size (px)": "Ikonstørrelse (px)",
    "Chips top margin (px)": "Øvre marg for brikker (px)",
    "Chips gap (px)": "Avstand mellom brikker (px)",
    "Chip padding top (px)": "Brikkens indre marg øverst (px)",
    "Chip padding right (px)": "Brikkens indre marg høyre (px)",
    "Chip padding bottom (px)": "Brikkens indre marg nederst (px)",
    "Chip padding left (px)": "Brikkens indre marg venstre (px)",
    "Chip min width (px)": "Minste bredde for brikke (px)",
    "Chip radius (px)": "Brikkeradius (px)",
    "Chip inner gap (px)": "Indre avstand i brikke (px)",
    "Chip icon (px)": "Brikkeikon (px)",
    "Chip text (px)": "Brikketekst (px)",
    "Indicator gap (px)": "Avstand mellom indikatorer (px)",
    "Indicator size (px)": "Indikatorstørrelse (px)",
    "Indicator radius (px)": "Indikatorradius (px)",
    "Indicator icon (px)": "Indikatorikon (px)",
    "Name (optional)": "Navn (valgfritt)",
    "Must hold for (seconds)": "Må vare i (sekunder)",
    "Value type": "Verditype",
    "Attribute (optional)": "Attributt (valgfritt)",
    "Aggregation": "Aggregering",
    "Operator": "Operator",
    "After (HH:MM)": "Etter (TT:MM)",
    "Before (HH:MM)": "Før (TT:MM)",
    "When inactive": "Når inaktiv",
    "Dim opacity (0–1)": "Dimmet opasitet (0–1)",
    "Animation": "Animasjon",
    "Animation speed (x)": "Animasjonshastighet (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Verktøytips (støtter {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Merketekst (støtter {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Merkefarge",
    "Loading area registry…": "Laster områderegister…",
    "No visible chips configured for this area.": "Ingen synlige brikker er konfigurert for dette området.",
    "Living Room": "Stue",
    "Movement": "Bevegelse",
    "Door": "Dør",
    "Preview": "Forhåndsvisning",
    "Preview unavailable": "Forhåndsvisning utilgjengelig",
    "Active": "Aktiv",
    "Hidden": "Skjult",
    "Dim": "Dimmet",
    "Inactive": "Inaktiv",
    "Preview unavailable — waiting for Home Assistant state.": "Forhåndsvisning utilgjengelig – venter på tilstanden fra Home Assistant.",
    "hold {seconds}s before activating": "må vare i {seconds} s før aktivering",
    "No entity resolved from the rule": "Regelen ga ingen entitet",
    "numeric: {value}": "tall: {value}",
    "rule matches": "regelen samsvarer",
    "rule does not match": "regelen samsvarer ikke",
    "Plain (large, no background)": "Enkel (stor, uten bakgrunn)",
    "Boxed (square, primary color)": "Boksformet (firkantet, primærfarge)",
    "Follow Home Assistant ({unit})": "Følg Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Et tall (gjennomsnitt, sum, …)",
    "A count of entities matching a condition": "Antall entiteter som oppfyller en betingelse",
    "Is on / open / active": "Er på / åpen / aktiv",
    "Is off / closed / inactive": "Er av / lukket / inaktiv",
    "Equals": "Er lik",
    "Not equals": "Er ikke lik",
    "Is one of": "Er en av",
    "Is not one of": "Er ikke en av",
    "Contains": "Inneholder",
    "Greater than": "Større enn",
    "Greater or equal": "Større enn eller lik",
    "Less than": "Mindre enn",
    "Less or equal": "Mindre enn eller lik",
    "Average": "Gjennomsnitt",
    "Sum": "Sum",
    "Minimum": "Minimum",
    "Maximum": "Maksimum",
    "First entity": "Første entitet",
    "Reset to defaults": "Tilbakestill til standard",
    "Text": "Tekst",
    "Number": "Tall",
    "Time of day": "Tid på døgnet",
    "Group: all of (AND)": "Gruppe: alle av (OG)",
    "Group: any of (OR)": "Gruppe: minst én av (ELLER)",
    "Group: NOT": "Gruppe: IKKE",
    "Any entity matches": "Minst én entitet samsvarer",
    "All entities match": "Alle entiteter samsvarer",
    "No entity matches": "Ingen entitet samsvarer",
    "Is one of (comma-sep)": "Er en av (kommaseparert)",
    "Is not one of (comma-sep)": "Er ikke en av (kommaseparert)",
    "Matches regex": "Samsvarer med regex",
    "Is truthy (on / open / …)": "Er sann (på / åpen / …)",
    "Is falsy (off / closed / …)": "Er usann (av / lukket / …)",
    "Sum of all": "Sum av alle",
    "Average of all": "Gjennomsnitt av alle",
    "Count": "Antall",
    "(default)": "(standard)",
    "Hide when inactive": "Skjul når inaktiv",
    "Dim when inactive": "Dimm når inaktiv",
    "Always show": "Vis alltid",
    "None": "Ingen",
    "Pulse": "Pulsering",
    "Spin": "Rotasjon",
    "Blink": "Blinking",
    "Bounce": "Hopping",
    "Shake": "Risting",
    "None: the card's tap action is used.": "Ingen: kortets trykkhandling brukes.",
    "None: the card's hold action is used.": "Ingen: kortets holdhandling brukes.",
    "None: the card's double tap action is used.": "Ingen: kortets dobbelttrykkhandling brukes.",
    "Select an area to see available chip types.": "Velg et område for å se tilgjengelige brikketyper.",
    "Custom chip": "Egendefinert brikke",
    "Threshold colors": "Terskelfarger",
    "Rows are out of order": "Radene er ikke i riktig rekkefølge",
    "Sort by value": "Sorter etter verdi",
    "Add row": "Legg til rad",
    "Remove threshold": "Fjern terskel",
    "Add all entities": "Legg til alle entiteter",
    "Move up": "Flytt opp",
    "Move down": "Flytt ned",
    "Remove chip": "Fjern brikke",
    "Tap action": "Trykkhandling",
    "Hold action": "Holdhandling",
    "Double tap action": "Dobbelttrykkhandling",
    "Indicator {number}": "Indikator {number}",
    "When (trigger)": "Når (utløser)",
    "Condition {number}": "Betingelse {number}",
    "Override {number}": "Overstyring {number}",
    "Remove override": "Fjern overstyring",
    "Condition": "Betingelse",
    "Display overrides (leave empty to use defaults)": "Visningsoverstyringer (la stå tomt for å bruke standard)",
    "Color override": "Overstyr farge",
    "Badge color override": "Overstyr merkefarge",
    "No extra conditions": "Ingen ekstra betingelser",
    "Remove indicator": "Fjern indikator",
    "When": "Når",
    "The primary trigger — the indicator shows when this rule is true.": "Hovedutløseren – indikatoren vises når denne regelen er sann.",
    "And if (optional)": "Og hvis (valgfritt)",
    "Add condition": "Legg til betingelse",
    "Every extra condition must also be true for the indicator to show.": "Hver ekstra betingelse må også være sann for at indikatoren skal vises.",
    "Display (defaults)": "Visning (standard)",
    "Base color": "Grunnfarge",
    "Conditional display (optional)": "Betinget visning (valgfritt)",
    "Add override": "Legg til overstyring",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Overstyr en visningsegenskap når en betingelse samsvarer. Første treff gjelder. Tomme felt bruker standardverdiene ovenfor.",
    "Remove": "Fjern",
    "Nested group — edit child rules via YAML for now.": "Nestet gruppe – rediger underregler via YAML foreløpig.",
    "Rule": "Regel",
    "Remove area": "Fjern område",
    "Add area": "Legg til område",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kortet bruker automatisk ikonet til det første området og setter sammen alle områdenavn med «+». Overstyr begge under Avansert stil.",
    "Choose an area first. The remaining settings will appear after selection.": "Velg et område først. De øvrige innstillingene vises etter valget.",
    "Loading the Home Assistant area registry…": "Laster områderegisteret i Home Assistant…",
    "Card actions": "Kortets handlinger",
    "Tap, hold & double tap actions for the whole card": "Trykk-, hold- og dobbelttrykkhandlinger for hele kortet",
    "Advanced styling": "Avansert stil",
    "Customize sizes, colors and spacing": "Tilpass størrelser, farger og avstander",
    "Leave a value empty to use the built-in default.": "La et felt stå tomt for å bruke innebygd standard.",
    "Title color": "Tittelfarge",
    "Icon color": "Ikonfarge",
    "Chips": "Brikker",
    "Activity indicators": "Aktivitetsindikatorer",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Rekkefølgen på brikkene bestemmer visningsrekkefølgen på kortet. Hver brikketype kan bare legges til én gang.",
    "Activity Indicators": "Aktivitetsindikatorer",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Velg en entitet for å legge den til som aktivitetsindikator. Redigeringsprogrammet oppdager en rolle automatisk, som du kan justere etterpå.",
    "Click again to reset": "Klikk igjen for å tilbakestille",
    "{count} entity": { one: "{count} entitet", other: "{count} entiteter" },
    "{count} extra condition": { one: "{count} ekstra betingelse", other: "{count} ekstra betingelser" },
  },
  da: {
    "Lights": "Lys",
    "Temperature": "Temperatur",
    "Humidity": "Luftfugtighed",
    "Music": "Musik",
    "Lux": "Lux",
    "Custom": "Brugerdefineret",
    "Area": "Område",
    "Title text": "Titeltekst",
    "Icon override": "Tilsidesæt ikon",
    "Icon style": "Ikonstil",
    "Entities": "Entiteter",
    "Hide when zero/inactive": "Skjul ved nul/inaktiv",
    "Use actual light colors": "Brug lysenes faktiske farver",
    "Temperature unit": "Temperaturenhed",
    "Active color": "Aktiv farve",
    "Entity": "Entitet",
    "Select an entity to add": "Vælg en entitet, der skal tilføjes",
    "Show all entities": "Vis alle entiteter",
    "Entity (optional, default: the first entity)": "Entitet (valgfri, standard: den første entitet)",
    "Show": "Vis",
    "Count entities whose value": "Tæl entiteter, hvis værdi",
    "Value": "Værdi",
    "Unit (optional)": "Enhed (valgfri)",
    "Decimals": "Decimaler",
    "Role": "Rolle",
    "Color": "Farve",
    "Fast spin (seconds)": "Hurtig rotation (sekunder)",
    "Slow spin (seconds)": "Langsom rotation (sekunder)",
    "Action": "Handling",
    "Navigation path": "Navigationssti",
    "URL": "URL",
    "Service": "Tjeneste",
    "Service data": "Tjenestedata",
    "Min active value": "Min. aktiv værdi",
    "Show title": "Vis titel",
    "Show icon": "Vis ikon",
    "Title size (px)": "Titelstørrelse (px)",
    "Icon size (px)": "Ikonstørrelse (px)",
    "Chips top margin (px)": "Chips, topmargen (px)",
    "Chips gap (px)": "Afstand mellem chips (px)",
    "Chip padding top (px)": "Chip, indre afstand øverst (px)",
    "Chip padding right (px)": "Chip, indre afstand til højre (px)",
    "Chip padding bottom (px)": "Chip, indre afstand nederst (px)",
    "Chip padding left (px)": "Chip, indre afstand til venstre (px)",
    "Chip min width (px)": "Chip, min. bredde (px)",
    "Chip radius (px)": "Chip, hjørneradius (px)",
    "Chip inner gap (px)": "Chip, indre afstand mellem elementer (px)",
    "Chip icon (px)": "Chip-ikon (px)",
    "Chip text (px)": "Chip-tekst (px)",
    "Indicator gap (px)": "Afstand mellem indikatorer (px)",
    "Indicator size (px)": "Indikatorstørrelse (px)",
    "Indicator radius (px)": "Indikator, hjørneradius (px)",
    "Indicator icon (px)": "Indikatorikon (px)",
    "Name (optional)": "Navn (valgfrit)",
    "Must hold for (seconds)": "Skal vare i (sekunder)",
    "Value type": "Værditype",
    "Attribute (optional)": "Attribut (valgfri)",
    "Aggregation": "Aggregering",
    "Operator": "Operator",
    "After (HH:MM)": "Efter (TT:MM)",
    "Before (HH:MM)": "Før (TT:MM)",
    "When inactive": "Når inaktiv",
    "Dim opacity (0–1)": "Dæmpet uigennemsigtighed (0–1)",
    "Animation": "Animation",
    "Animation speed (x)": "Animationshastighed (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Værktøjstip (understøtter {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Badge-tekst (understøtter {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Badge-farve",
    "Loading area registry…": "Indlæser områderegister…",
    "No visible chips configured for this area.": "Der er ikke konfigureret nogen synlige chips for dette område.",
    "Living Room": "Stue",
    "Movement": "Bevægelse",
    "Door": "Dør",
    "Preview": "Forhåndsvisning",
    "Preview unavailable": "Forhåndsvisning er ikke tilgængelig",
    "Active": "Aktiv",
    "Hidden": "Skjult",
    "Dim": "Dæmpet",
    "Inactive": "Inaktiv",
    "Preview unavailable — waiting for Home Assistant state.": "Forhåndsvisning er ikke tilgængelig – venter på tilstand fra Home Assistant.",
    "hold {seconds}s before activating": "skal vare {seconds} s, før den aktiveres",
    "No entity resolved from the rule": "Ingen entitet fundet ud fra reglen",
    "numeric: {value}": "numerisk: {value}",
    "rule matches": "reglen er opfyldt",
    "rule does not match": "reglen er ikke opfyldt",
    "Plain (large, no background)": "Almindelig (stor, uden baggrund)",
    "Boxed (square, primary color)": "Boks (firkantet, primærfarve)",
    "Follow Home Assistant ({unit})": "Følg Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Et tal (gennemsnit, sum, …)",
    "A count of entities matching a condition": "Antal entiteter, der opfylder en betingelse",
    "Is on / open / active": "Er tændt / åben / aktiv",
    "Is off / closed / inactive": "Er slukket / lukket / inaktiv",
    "Equals": "Er lig med",
    "Not equals": "Er ikke lig med",
    "Is one of": "Er en af",
    "Is not one of": "Er ikke en af",
    "Contains": "Indeholder",
    "Greater than": "Større end",
    "Greater or equal": "Større end eller lig med",
    "Less than": "Mindre end",
    "Less or equal": "Mindre end eller lig med",
    "Average": "Gennemsnit",
    "Sum": "Sum",
    "Minimum": "Minimum",
    "Maximum": "Maksimum",
    "First entity": "Første entitet",
    "Reset to defaults": "Nulstil til standard",
    "Text": "Tekst",
    "Number": "Tal",
    "Time of day": "Tidspunkt på dagen",
    "Group: all of (AND)": "Gruppe: alle af (OG)",
    "Group: any of (OR)": "Gruppe: mindst én af (ELLER)",
    "Group: NOT": "Gruppe: IKKE",
    "Any entity matches": "Mindst én entitet opfylder",
    "All entities match": "Alle entiteter opfylder",
    "No entity matches": "Ingen entiteter opfylder",
    "Is one of (comma-sep)": "Er en af (kommasepareret)",
    "Is not one of (comma-sep)": "Er ikke en af (kommasepareret)",
    "Matches regex": "Matcher regex",
    "Is truthy (on / open / …)": "Er sand (tændt / åben / …)",
    "Is falsy (off / closed / …)": "Er falsk (slukket / lukket / …)",
    "Sum of all": "Summen af alle",
    "Average of all": "Gennemsnit af alle",
    "Count": "Antal",
    "(default)": "(standard)",
    "Hide when inactive": "Skjul når inaktiv",
    "Dim when inactive": "Dæmp når inaktiv",
    "Always show": "Vis altid",
    "None": "Ingen",
    "Pulse": "Puls",
    "Spin": "Rotation",
    "Blink": "Blink",
    "Bounce": "Hop",
    "Shake": "Rystelse",
    "None: the card's tap action is used.": "Ingen: kortets tryk-handling bruges.",
    "None: the card's hold action is used.": "Ingen: kortets hold-handling bruges.",
    "None: the card's double tap action is used.": "Ingen: kortets dobbelttryk-handling bruges.",
    "Select an area to see available chip types.": "Vælg et område for at se de tilgængelige chiptyper.",
    "Custom chip": "Brugerdefineret chip",
    "Threshold colors": "Tærskelfarver",
    "Rows are out of order": "Rækkerne er ikke i rækkefølge",
    "Sort by value": "Sortér efter værdi",
    "Add row": "Tilføj række",
    "Remove threshold": "Fjern tærskel",
    "Add all entities": "Tilføj alle entiteter",
    "Move up": "Flyt op",
    "Move down": "Flyt ned",
    "Remove chip": "Fjern chip",
    "Tap action": "Tryk-handling",
    "Hold action": "Hold-handling",
    "Double tap action": "Dobbelttryk-handling",
    "Indicator {number}": "Indikator {number}",
    "When (trigger)": "Når (udløser)",
    "Condition {number}": "Betingelse {number}",
    "Override {number}": "Tilsidesættelse {number}",
    "Remove override": "Fjern tilsidesættelse",
    "Condition": "Betingelse",
    "Display overrides (leave empty to use defaults)": "Tilsidesættelser af visning (lad stå tom for at bruge standarder)",
    "Color override": "Tilsidesæt farve",
    "Badge color override": "Tilsidesæt badge-farve",
    "No extra conditions": "Ingen ekstra betingelser",
    "Remove indicator": "Fjern indikator",
    "When": "Når",
    "The primary trigger — the indicator shows when this rule is true.": "Den primære udløser – indikatoren vises, når denne regel er opfyldt.",
    "And if (optional)": "Og hvis (valgfrit)",
    "Add condition": "Tilføj betingelse",
    "Every extra condition must also be true for the indicator to show.": "Alle ekstra betingelser skal også være opfyldt, for at indikatoren vises.",
    "Display (defaults)": "Visning (standarder)",
    "Base color": "Grundfarve",
    "Conditional display (optional)": "Betinget visning (valgfrit)",
    "Add override": "Tilføj tilsidesættelse",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Tilsidesæt en hvilken som helst visningsegenskab, når en betingelse er opfyldt. Det første match gælder. Tomme felter bruger standarderne ovenfor.",
    "Remove": "Fjern",
    "Nested group — edit child rules via YAML for now.": "Indlejret gruppe – redigér underregler via YAML indtil videre.",
    "Rule": "Regel",
    "Remove area": "Fjern område",
    "Add area": "Tilføj område",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kortet bruger automatisk ikonet fra det første område og sammenføjer alle områdenavne med »+«. Tilsidesæt begge under Avanceret styling.",
    "Choose an area first. The remaining settings will appear after selection.": "Vælg først et område. De øvrige indstillinger vises efter valget.",
    "Loading the Home Assistant area registry…": "Indlæser områderegisteret i Home Assistant…",
    "Card actions": "Kortets handlinger",
    "Tap, hold & double tap actions for the whole card": "Tryk-, hold- og dobbelttryk-handlinger for hele kortet",
    "Advanced styling": "Avanceret styling",
    "Customize sizes, colors and spacing": "Tilpas størrelser, farver og afstande",
    "Leave a value empty to use the built-in default.": "Lad en værdi stå tom for at bruge den indbyggede standard.",
    "Title color": "Titelfarve",
    "Icon color": "Ikonfarve",
    "Chips": "Chips",
    "Activity indicators": "Aktivitetsindikatorer",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Chip-rækkefølgen styrer den visuelle rækkefølge på kortet. Hver chiptype kan kun tilføjes én gang.",
    "Activity Indicators": "Aktivitetsindikatorer",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Vælg en entitet for at tilføje den som aktivitetsindikator. Editoren registrerer automatisk en rolle, som du kan justere bagefter.",
    "Click again to reset": "Klik igen for at nulstille",
    "{count} entity": { one: "{count} entitet", other: "{count} entiteter" },
    "{count} extra condition": { one: "{count} ekstra betingelse", other: "{count} ekstra betingelser" },
  },
  fi: {
    "Lights": "Valot",
    "Temperature": "Lämpötila",
    "Humidity": "Kosteus",
    "Music": "Musiikki",
    "Lux": "Lux",
    "Custom": "Mukautettu",
    "Area": "Alue",
    "Title text": "Otsikkoteksti",
    "Icon override": "Kuvakkeen ohitus",
    "Icon style": "Kuvakkeen tyyli",
    "Entities": "Entiteetit",
    "Hide when zero/inactive": "Piilota, kun nolla tai ei aktiivinen",
    "Use actual light colors": "Käytä valojen todellisia värejä",
    "Temperature unit": "Lämpötilayksikkö",
    "Active color": "Aktiivinen väri",
    "Entity": "Entiteetti",
    "Select an entity to add": "Valitse lisättävä entiteetti",
    "Show all entities": "Näytä kaikki entiteetit",
    "Entity (optional, default: the first entity)": "Entiteetti (valinnainen, oletus: ensimmäinen entiteetti)",
    "Show": "Näytä",
    "Count entities whose value": "Laske entiteetit, joiden arvo",
    "Value": "Arvo",
    "Unit (optional)": "Yksikkö (valinnainen)",
    "Decimals": "Desimaalit",
    "Role": "Rooli",
    "Color": "Väri",
    "Fast spin (seconds)": "Nopea pyöriminen (sekuntia)",
    "Slow spin (seconds)": "Hidas pyöriminen (sekuntia)",
    "Action": "Toiminto",
    "Navigation path": "Siirtymispolku",
    "URL": "URL",
    "Service": "Palvelu",
    "Service data": "Palvelun tiedot",
    "Min active value": "Pienin aktiivinen arvo",
    "Show title": "Näytä otsikko",
    "Show icon": "Näytä kuvake",
    "Title size (px)": "Otsikon koko (px)",
    "Icon size (px)": "Kuvakkeen koko (px)",
    "Chips top margin (px)": "Merkkien ylämarginaali (px)",
    "Chips gap (px)": "Merkkien väli (px)",
    "Chip padding top (px)": "Merkin yläsisäreuna (px)",
    "Chip padding right (px)": "Merkin oikea sisäreuna (px)",
    "Chip padding bottom (px)": "Merkin alasisäreuna (px)",
    "Chip padding left (px)": "Merkin vasen sisäreuna (px)",
    "Chip min width (px)": "Merkin vähimmäisleveys (px)",
    "Chip radius (px)": "Merkin kulmapyöristys (px)",
    "Chip inner gap (px)": "Merkin sisäinen väli (px)",
    "Chip icon (px)": "Merkin kuvake (px)",
    "Chip text (px)": "Merkin teksti (px)",
    "Indicator gap (px)": "Ilmaisimien väli (px)",
    "Indicator size (px)": "Ilmaisimen koko (px)",
    "Indicator radius (px)": "Ilmaisimen kulmapyöristys (px)",
    "Indicator icon (px)": "Ilmaisimen kuvake (px)",
    "Name (optional)": "Nimi (valinnainen)",
    "Must hold for (seconds)": "Täytyy pysyä voimassa (sekuntia)",
    "Value type": "Arvon tyyppi",
    "Attribute (optional)": "Attribuutti (valinnainen)",
    "Aggregation": "Yhdistäminen",
    "Operator": "Operaattori",
    "After (HH:MM)": "Jälkeen (HH:MM)",
    "Before (HH:MM)": "Ennen (HH:MM)",
    "When inactive": "Kun ei aktiivinen",
    "Dim opacity (0–1)": "Himmennyksen peittävyys (0–1)",
    "Animation": "Animaatio",
    "Animation speed (x)": "Animaation nopeus (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Työkaluvihje (tukee {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Tunnuksen teksti (tukee {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Tunnuksen väri",
    "Loading area registry…": "Ladataan aluerekisteriä…",
    "No visible chips configured for this area.": "Tälle alueelle ei ole määritetty näkyviä merkkejä.",
    "Living Room": "Olohuone",
    "Movement": "Liike",
    "Door": "Ovi",
    "Preview": "Esikatselu",
    "Preview unavailable": "Esikatselu ei ole käytettävissä",
    "Active": "Aktiivinen",
    "Hidden": "Piilotettu",
    "Dim": "Himmennetty",
    "Inactive": "Ei aktiivinen",
    "Preview unavailable — waiting for Home Assistant state.": "Esikatselu ei ole käytettävissä – odotetaan Home Assistantin tilaa.",
    "hold {seconds}s before activating": "odota {seconds} s ennen aktivointia",
    "No entity resolved from the rule": "Säännöstä ei löytynyt entiteettiä",
    "numeric: {value}": "numeerinen: {value}",
    "rule matches": "sääntö täsmää",
    "rule does not match": "sääntö ei täsmää",
    "Plain (large, no background)": "Yksinkertainen (suuri, ei taustaa)",
    "Boxed (square, primary color)": "Laatikko (neliö, pääväri)",
    "Follow Home Assistant ({unit})": "Seuraa Home Assistantia ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Luku (keskiarvo, summa, …)",
    "A count of entities matching a condition": "Ehtoa vastaavien entiteettien määrä",
    "Is on / open / active": "On päällä / auki / aktiivinen",
    "Is off / closed / inactive": "On pois päältä / kiinni / ei aktiivinen",
    "Equals": "On yhtä suuri kuin",
    "Not equals": "Ei ole yhtä suuri kuin",
    "Is one of": "On jokin seuraavista",
    "Is not one of": "Ei ole mikään seuraavista",
    "Contains": "Sisältää",
    "Greater than": "Suurempi kuin",
    "Greater or equal": "Suurempi tai yhtä suuri",
    "Less than": "Pienempi kuin",
    "Less or equal": "Pienempi tai yhtä suuri",
    "Average": "Keskiarvo",
    "Sum": "Summa",
    "Minimum": "Minimi",
    "Maximum": "Maksimi",
    "First entity": "Ensimmäinen entiteetti",
    "Reset to defaults": "Palauta oletukset",
    "Text": "Teksti",
    "Number": "Luku",
    "Time of day": "Kellonaika",
    "Group: all of (AND)": "Ryhmä: kaikki (AND)",
    "Group: any of (OR)": "Ryhmä: mikä tahansa (OR)",
    "Group: NOT": "Ryhmä: EI (NOT)",
    "Any entity matches": "Jokin entiteetti täsmää",
    "All entities match": "Kaikki entiteetit täsmäävät",
    "No entity matches": "Mikään entiteetti ei täsmää",
    "Is one of (comma-sep)": "On jokin seuraavista (pilkuilla erotettu)",
    "Is not one of (comma-sep)": "Ei ole mikään seuraavista (pilkuilla erotettu)",
    "Matches regex": "Täsmää säännölliseen lausekkeeseen",
    "Is truthy (on / open / …)": "On tosi (päällä / auki / …)",
    "Is falsy (off / closed / …)": "On epätosi (pois / kiinni / …)",
    "Sum of all": "Kaikkien summa",
    "Average of all": "Kaikkien keskiarvo",
    "Count": "Määrä",
    "(default)": "(oletus)",
    "Hide when inactive": "Piilota, kun ei aktiivinen",
    "Dim when inactive": "Himmennä, kun ei aktiivinen",
    "Always show": "Näytä aina",
    "None": "Ei mitään",
    "Pulse": "Sykintä",
    "Spin": "Pyöriminen",
    "Blink": "Vilkkuminen",
    "Bounce": "Pomppiminen",
    "Shake": "Tärinä",
    "None: the card's tap action is used.": "Ei mitään: käytetään kortin napautustoimintoa.",
    "None: the card's hold action is used.": "Ei mitään: käytetään kortin pitkän painalluksen toimintoa.",
    "None: the card's double tap action is used.": "Ei mitään: käytetään kortin kaksoisnapautuksen toimintoa.",
    "Select an area to see available chip types.": "Valitse alue nähdäksesi käytettävissä olevat merkkityypit.",
    "Custom chip": "Mukautettu merkki",
    "Threshold colors": "Raja-arvovärit",
    "Rows are out of order": "Rivit eivät ole järjestyksessä",
    "Sort by value": "Lajittele arvon mukaan",
    "Add row": "Lisää rivi",
    "Remove threshold": "Poista raja-arvo",
    "Add all entities": "Lisää kaikki entiteetit",
    "Move up": "Siirrä ylös",
    "Move down": "Siirrä alas",
    "Remove chip": "Poista merkki",
    "Tap action": "Napautustoiminto",
    "Hold action": "Pitkän painalluksen toiminto",
    "Double tap action": "Kaksoisnapautuksen toiminto",
    "Indicator {number}": "Ilmaisin {number}",
    "When (trigger)": "Kun (laukaisin)",
    "Condition {number}": "Ehto {number}",
    "Override {number}": "Ohitus {number}",
    "Remove override": "Poista ohitus",
    "Condition": "Ehto",
    "Display overrides (leave empty to use defaults)": "Näytön ohitukset (jätä tyhjäksi käyttääksesi oletuksia)",
    "Color override": "Värin ohitus",
    "Badge color override": "Tunnuksen värin ohitus",
    "No extra conditions": "Ei lisäehtoja",
    "Remove indicator": "Poista ilmaisin",
    "When": "Kun",
    "The primary trigger — the indicator shows when this rule is true.": "Ensisijainen laukaisin – ilmaisin näkyy, kun tämä sääntö on tosi.",
    "And if (optional)": "Ja jos (valinnainen)",
    "Add condition": "Lisää ehto",
    "Every extra condition must also be true for the indicator to show.": "Jokaisen lisäehdon täytyy myös olla tosi, jotta ilmaisin näkyy.",
    "Display (defaults)": "Näyttö (oletukset)",
    "Base color": "Perusväri",
    "Conditional display (optional)": "Ehdollinen näyttö (valinnainen)",
    "Add override": "Lisää ohitus",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Ohita mikä tahansa näyttöominaisuus, kun ehto täsmää. Ensimmäinen täsmäävä ohitus on voimassa. Tyhjät kentät käyttävät yllä olevia oletuksia.",
    "Remove": "Poista",
    "Nested group — edit child rules via YAML for now.": "Sisäkkäinen ryhmä – muokkaa alisääntöjä toistaiseksi YAMLilla.",
    "Rule": "Sääntö",
    "Remove area": "Poista alue",
    "Add area": "Lisää alue",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kortti käyttää automaattisesti ensimmäisen alueen kuvaketta ja yhdistää kaikkien alueiden nimet merkillä ”+”. Voit ohittaa kumpaakin kohdassa Edistyneet tyylit.",
    "Choose an area first. The remaining settings will appear after selection.": "Valitse ensin alue. Muut asetukset tulevat näkyviin valinnan jälkeen.",
    "Loading the Home Assistant area registry…": "Ladataan Home Assistantin aluerekisteriä…",
    "Card actions": "Kortin toiminnot",
    "Tap, hold & double tap actions for the whole card": "Koko kortin napautus-, pitkän painalluksen ja kaksoisnapautuksen toiminnot",
    "Advanced styling": "Edistyneet tyylit",
    "Customize sizes, colors and spacing": "Mukauta kokoja, värejä ja välejä",
    "Leave a value empty to use the built-in default.": "Jätä arvo tyhjäksi käyttääksesi sisäänrakennettua oletusta.",
    "Title color": "Otsikon väri",
    "Icon color": "Kuvakkeen väri",
    "Chips": "Merkit",
    "Activity indicators": "Aktiivisuusilmaisimet",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Merkkien järjestys määrää niiden näyttöjärjestyksen kortilla. Jokaisen merkkityypin voi lisätä kerran.",
    "Activity Indicators": "Aktiivisuusilmaisimet",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Valitse entiteetti lisätäksesi sen aktiivisuusilmaisimeksi. Muokkain tunnistaa roolin automaattisesti, ja voit muuttaa sitä jälkeenpäin.",
    "Click again to reset": "Napsauta uudelleen palauttaaksesi",
    "{count} entity": { one: "{count} entiteetti", other: "{count} entiteettiä" },
    "{count} extra condition": { one: "{count} lisäehto", other: "{count} lisäehtoa" },
  },
  cs: {
    "Lights": "Světla",
    "Temperature": "Teplota",
    "Humidity": "Vlhkost",
    "Music": "Hudba",
    "Lux": "Lux",
    "Custom": "Vlastní",
    "Area": "Oblast",
    "Title text": "Text nadpisu",
    "Icon override": "Přepsání ikony",
    "Icon style": "Styl ikony",
    "Entities": "Entity",
    "Hide when zero/inactive": "Skrýt při nule/neaktivitě",
    "Use actual light colors": "Použít skutečné barvy světel",
    "Temperature unit": "Jednotka teploty",
    "Active color": "Barva při aktivitě",
    "Entity": "Entita",
    "Select an entity to add": "Vyberte entitu k přidání",
    "Show all entities": "Zobrazit všechny entity",
    "Entity (optional, default: the first entity)": "Entita (volitelné, výchozí: první entita)",
    "Show": "Zobrazit",
    "Count entities whose value": "Počítat entity, jejichž hodnota",
    "Value": "Hodnota",
    "Unit (optional)": "Jednotka (volitelné)",
    "Decimals": "Desetinná místa",
    "Role": "Typ",
    "Color": "Barva",
    "Fast spin (seconds)": "Rychlé otáčení (sekundy)",
    "Slow spin (seconds)": "Pomalé otáčení (sekundy)",
    "Action": "Akce",
    "Navigation path": "Navigační cesta",
    "URL": "URL",
    "Service": "Služba",
    "Service data": "Data služby",
    "Min active value": "Min. hodnota pro aktivitu",
    "Show title": "Zobrazit nadpis",
    "Show icon": "Zobrazit ikonu",
    "Title size (px)": "Velikost nadpisu (px)",
    "Icon size (px)": "Velikost ikony (px)",
    "Chips top margin (px)": "Horní okraj čipů (px)",
    "Chips gap (px)": "Mezera mezi čipy (px)",
    "Chip padding top (px)": "Odsazení čipu nahoře (px)",
    "Chip padding right (px)": "Odsazení čipu vpravo (px)",
    "Chip padding bottom (px)": "Odsazení čipu dole (px)",
    "Chip padding left (px)": "Odsazení čipu vlevo (px)",
    "Chip min width (px)": "Min. šířka čipu (px)",
    "Chip radius (px)": "Poloměr rohů čipu (px)",
    "Chip inner gap (px)": "Vnitřní mezera čipu (px)",
    "Chip icon (px)": "Ikona čipu (px)",
    "Chip text (px)": "Text čipu (px)",
    "Indicator gap (px)": "Mezera mezi indikátory (px)",
    "Indicator size (px)": "Velikost indikátoru (px)",
    "Indicator radius (px)": "Poloměr rohů indikátoru (px)",
    "Indicator icon (px)": "Ikona indikátoru (px)",
    "Name (optional)": "Název (volitelné)",
    "Must hold for (seconds)": "Musí platit po dobu (sekundy)",
    "Value type": "Typ hodnoty",
    "Attribute (optional)": "Atribut (volitelné)",
    "Aggregation": "Agregace",
    "Operator": "Operátor",
    "After (HH:MM)": "Po (HH:MM)",
    "Before (HH:MM)": "Před (HH:MM)",
    "When inactive": "Při neaktivitě",
    "Dim opacity (0–1)": "Krytí při ztlumení (0–1)",
    "Animation": "Animace",
    "Animation speed (x)": "Rychlost animace (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Popisek (podporuje {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Text odznaku (podporuje {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Barva odznaku",
    "Loading area registry…": "Načítání registru oblastí…",
    "No visible chips configured for this area.": "Pro tuto oblast nejsou nastaveny žádné viditelné čipy.",
    "Living Room": "Obývací pokoj",
    "Movement": "Pohyb",
    "Door": "Dveře",
    "Preview": "Náhled",
    "Preview unavailable": "Náhled není dostupný",
    "Active": "Aktivní",
    "Hidden": "Skrytý",
    "Dim": "Ztlumený",
    "Inactive": "Neaktivní",
    "Preview unavailable — waiting for Home Assistant state.": "Náhled není dostupný – čeká se na stav z Home Assistantu.",
    "hold {seconds}s before activating": "před aktivací musí platit {seconds} s",
    "No entity resolved from the rule": "Z pravidla nebyla určena žádná entita",
    "numeric: {value}": "číslo: {value}",
    "rule matches": "pravidlo platí",
    "rule does not match": "pravidlo neplatí",
    "Plain (large, no background)": "Prostý (velký, bez pozadí)",
    "Boxed (square, primary color)": "V rámečku (čtverec, primární barva)",
    "Follow Home Assistant ({unit})": "Podle Home Assistantu ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Číslo (průměr, součet, …)",
    "A count of entities matching a condition": "Počet entit splňujících podmínku",
    "Is on / open / active": "Je zapnuto / otevřeno / aktivní",
    "Is off / closed / inactive": "Je vypnuto / zavřeno / neaktivní",
    "Equals": "Rovná se",
    "Not equals": "Nerovná se",
    "Is one of": "Je jedna z hodnot",
    "Is not one of": "Není žádná z hodnot",
    "Contains": "Obsahuje",
    "Greater than": "Větší než",
    "Greater or equal": "Větší nebo rovno",
    "Less than": "Menší než",
    "Less or equal": "Menší nebo rovno",
    "Average": "Průměr",
    "Sum": "Součet",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "První entita",
    "Reset to defaults": "Obnovit výchozí",
    "Text": "Text",
    "Number": "Číslo",
    "Time of day": "Denní doba",
    "Group: all of (AND)": "Skupina: všechny z (AND)",
    "Group: any of (OR)": "Skupina: kterákoli z (OR)",
    "Group: NOT": "Skupina: NOT",
    "Any entity matches": "Splňuje kterákoli entita",
    "All entities match": "Splňují všechny entity",
    "No entity matches": "Nesplňuje žádná entita",
    "Is one of (comma-sep)": "Je jedna z hodnot (oddělte čárkou)",
    "Is not one of (comma-sep)": "Není žádná z hodnot (oddělte čárkou)",
    "Matches regex": "Odpovídá regulárnímu výrazu",
    "Is truthy (on / open / …)": "Je pravdivé (zapnuto / otevřeno / …)",
    "Is falsy (off / closed / …)": "Je nepravdivé (vypnuto / zavřeno / …)",
    "Sum of all": "Součet všech",
    "Average of all": "Průměr všech",
    "Count": "Počet",
    "(default)": "(výchozí)",
    "Hide when inactive": "Skrýt při neaktivitě",
    "Dim when inactive": "Ztlumit při neaktivitě",
    "Always show": "Vždy zobrazit",
    "None": "Žádná",
    "Pulse": "Pulzování",
    "Spin": "Otáčení",
    "Blink": "Blikání",
    "Bounce": "Poskakování",
    "Shake": "Třesení",
    "None: the card's tap action is used.": "Žádná: použije se akce karty při klepnutí.",
    "None: the card's hold action is used.": "Žádná: použije se akce karty při podržení.",
    "None: the card's double tap action is used.": "Žádná: použije se akce karty při dvojitém klepnutí.",
    "Select an area to see available chip types.": "Vyberte oblast, aby se zobrazily dostupné typy čipů.",
    "Custom chip": "Vlastní čip",
    "Threshold colors": "Barvy podle prahových hodnot",
    "Rows are out of order": "Řádky nejsou seřazeny",
    "Sort by value": "Seřadit podle hodnoty",
    "Add row": "Přidat řádek",
    "Remove threshold": "Odebrat prahovou hodnotu",
    "Add all entities": "Přidat všechny entity",
    "Move up": "Přesunout nahoru",
    "Move down": "Přesunout dolů",
    "Remove chip": "Odebrat čip",
    "Tap action": "Akce při klepnutí",
    "Hold action": "Akce při podržení",
    "Double tap action": "Akce při dvojitém klepnutí",
    "Indicator {number}": "Indikátor {number}",
    "When (trigger)": "Kdy (spouštěč)",
    "Condition {number}": "Podmínka {number}",
    "Override {number}": "Přepsání {number}",
    "Remove override": "Odebrat přepsání",
    "Condition": "Podmínka",
    "Display overrides (leave empty to use defaults)": "Přepsání zobrazení (nechte prázdné pro výchozí)",
    "Color override": "Přepsání barvy",
    "Badge color override": "Přepsání barvy odznaku",
    "No extra conditions": "Žádné další podmínky",
    "Remove indicator": "Odebrat indikátor",
    "When": "Kdy",
    "The primary trigger — the indicator shows when this rule is true.": "Hlavní spouštěč – indikátor se zobrazí, když toto pravidlo platí.",
    "And if (optional)": "A pokud (volitelné)",
    "Add condition": "Přidat podmínku",
    "Every extra condition must also be true for the indicator to show.": "Aby se indikátor zobrazil, musí platit také každá další podmínka.",
    "Display (defaults)": "Zobrazení (výchozí)",
    "Base color": "Základní barva",
    "Conditional display (optional)": "Podmíněné zobrazení (volitelné)",
    "Add override": "Přidat přepsání",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Přepíše libovolnou vlastnost zobrazení, když je splněna podmínka. Platí první shoda. Prázdná pole používají výchozí hodnoty uvedené výše.",
    "Remove": "Odebrat",
    "Nested group — edit child rules via YAML for now.": "Vnořená skupina – podřízená pravidla zatím upravte přes YAML.",
    "Rule": "Pravidlo",
    "Remove area": "Odebrat oblast",
    "Add area": "Přidat oblast",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Karta automaticky použije ikonu první oblasti a spojí názvy všech oblastí znakem „+“. Obojí lze přepsat v části Pokročilý styl.",
    "Choose an area first. The remaining settings will appear after selection.": "Nejprve vyberte oblast. Ostatní nastavení se zobrazí po výběru.",
    "Loading the Home Assistant area registry…": "Načítání registru oblastí Home Assistantu…",
    "Card actions": "Akce karty",
    "Tap, hold & double tap actions for the whole card": "Akce při klepnutí, podržení a dvojitém klepnutí pro celou kartu",
    "Advanced styling": "Pokročilý styl",
    "Customize sizes, colors and spacing": "Přizpůsobení velikostí, barev a odsazení",
    "Leave a value empty to use the built-in default.": "Nechte hodnotu prázdnou pro použití vestavěné výchozí hodnoty.",
    "Title color": "Barva nadpisu",
    "Icon color": "Barva ikony",
    "Chips": "Čipy",
    "Activity indicators": "Indikátory aktivity",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Pořadí čipů určuje jejich pořadí na kartě. Každý typ čipu lze přidat pouze jednou.",
    "Activity Indicators": "Indikátory aktivity",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Vyberte entitu, kterou chcete přidat jako indikátor aktivity. Editor automaticky rozpozná typ, který můžete následně upravit.",
    "Click again to reset": "Kliknutím znovu obnovíte",
    "{count} entity": { one: "{count} entita", few: "{count} entity", many: "{count} entity", other: "{count} entit" },
    "{count} extra condition": { one: "{count} další podmínka", few: "{count} další podmínky", many: "{count} další podmínky", other: "{count} dalších podmínek" },
  },
  tr: {
    "Lights": "Işıklar",
    "Temperature": "Sıcaklık",
    "Humidity": "Nem",
    "Music": "Müzik",
    "Lux": "Aydınlık",
    "Custom": "Özel",
    "Area": "Alan",
    "Title text": "Başlık metni",
    "Icon override": "Simgeyi geçersiz kıl",
    "Icon style": "Simge stili",
    "Entities": "Varlıklar",
    "Hide when zero/inactive": "Sıfırken/etkin değilken gizle",
    "Use actual light colors": "Gerçek ışık renklerini kullan",
    "Temperature unit": "Sıcaklık birimi",
    "Active color": "Etkin renk",
    "Entity": "Varlık",
    "Select an entity to add": "Eklenecek varlığı seçin",
    "Show all entities": "Tüm varlıkları göster",
    "Entity (optional, default: the first entity)": "Varlık (isteğe bağlı, varsayılan: ilk varlık)",
    "Show": "Göster",
    "Count entities whose value": "Değeri şu olan varlıkları say",
    "Value": "Değer",
    "Unit (optional)": "Birim (isteğe bağlı)",
    "Decimals": "Ondalık basamak",
    "Role": "Rol",
    "Color": "Renk",
    "Fast spin (seconds)": "Hızlı dönüş (saniye)",
    "Slow spin (seconds)": "Yavaş dönüş (saniye)",
    "Action": "Eylem",
    "Navigation path": "Gezinme yolu",
    "URL": "URL",
    "Service": "Hizmet",
    "Service data": "Hizmet verisi",
    "Min active value": "En düşük etkin değer",
    "Show title": "Başlığı göster",
    "Show icon": "Simgeyi göster",
    "Title size (px)": "Başlık boyutu (px)",
    "Icon size (px)": "Simge boyutu (px)",
    "Chips top margin (px)": "Çiplerin üst boşluğu (px)",
    "Chips gap (px)": "Çipler arası boşluk (px)",
    "Chip padding top (px)": "Çip üst dolgusu (px)",
    "Chip padding right (px)": "Çip sağ dolgusu (px)",
    "Chip padding bottom (px)": "Çip alt dolgusu (px)",
    "Chip padding left (px)": "Çip sol dolgusu (px)",
    "Chip min width (px)": "Çip en düşük genişliği (px)",
    "Chip radius (px)": "Çip köşe yarıçapı (px)",
    "Chip inner gap (px)": "Çip iç boşluğu (px)",
    "Chip icon (px)": "Çip simgesi (px)",
    "Chip text (px)": "Çip metni (px)",
    "Indicator gap (px)": "Göstergeler arası boşluk (px)",
    "Indicator size (px)": "Gösterge boyutu (px)",
    "Indicator radius (px)": "Gösterge köşe yarıçapı (px)",
    "Indicator icon (px)": "Gösterge simgesi (px)",
    "Name (optional)": "Ad (isteğe bağlı)",
    "Must hold for (seconds)": "Şu kadar süre korunmalı (saniye)",
    "Value type": "Değer türü",
    "Attribute (optional)": "Öznitelik (isteğe bağlı)",
    "Aggregation": "Toplulaştırma",
    "Operator": "Operatör",
    "After (HH:MM)": "Sonra (SS:DD)",
    "Before (HH:MM)": "Önce (SS:DD)",
    "When inactive": "Etkin değilken",
    "Dim opacity (0–1)": "Soluk opaklık (0–1)",
    "Animation": "Animasyon",
    "Animation speed (x)": "Animasyon hızı (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Araç ipucu ({{state}}, {{value}}, {{attr.X}} desteklenir)",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Rozet metni ({{state}}, {{value}}, {{attr.X}} desteklenir)",
    "Badge color": "Rozet rengi",
    "Loading area registry…": "Alan kayıt defteri yükleniyor…",
    "No visible chips configured for this area.": "Bu alan için görünür çip yapılandırılmamış.",
    "Living Room": "Oturma Odası",
    "Movement": "Hareket",
    "Door": "Kapı",
    "Preview": "Önizleme",
    "Preview unavailable": "Önizleme kullanılamıyor",
    "Active": "Etkin",
    "Hidden": "Gizli",
    "Dim": "Soluk",
    "Inactive": "Etkin değil",
    "Preview unavailable — waiting for Home Assistant state.": "Önizleme kullanılamıyor — Home Assistant durumu bekleniyor.",
    "hold {seconds}s before activating": "etkinleşmeden önce {seconds} sn korunmalı",
    "No entity resolved from the rule": "Kuraldan bir varlık belirlenemedi",
    "numeric: {value}": "sayısal: {value}",
    "rule matches": "kural eşleşiyor",
    "rule does not match": "kural eşleşmiyor",
    "Plain (large, no background)": "Düz (büyük, arka plansız)",
    "Boxed (square, primary color)": "Kutulu (kare, ana renk)",
    "Follow Home Assistant ({unit})": "Home Assistant'ı izle ({unit})",
    "Celsius (°C)": "Santigrat (°C)",
    "Fahrenheit (°F)": "Fahrenhayt (°F)",
    "A number (average, sum, …)": "Bir sayı (ortalama, toplam, …)",
    "A count of entities matching a condition": "Bir koşulla eşleşen varlıkların sayısı",
    "Is on / open / active": "Açık / etkin",
    "Is off / closed / inactive": "Kapalı / etkin değil",
    "Equals": "Eşittir",
    "Not equals": "Eşit değildir",
    "Is one of": "Şunlardan biridir",
    "Is not one of": "Şunlardan biri değildir",
    "Contains": "İçerir",
    "Greater than": "Büyüktür",
    "Greater or equal": "Büyük veya eşittir",
    "Less than": "Küçüktür",
    "Less or equal": "Küçük veya eşittir",
    "Average": "Ortalama",
    "Sum": "Toplam",
    "Minimum": "Minimum",
    "Maximum": "Maksimum",
    "First entity": "İlk varlık",
    "Reset to defaults": "Varsayılanlara sıfırla",
    "Text": "Metin",
    "Number": "Sayı",
    "Time of day": "Günün saati",
    "Group: all of (AND)": "Grup: hepsi (VE)",
    "Group: any of (OR)": "Grup: herhangi biri (VEYA)",
    "Group: NOT": "Grup: DEĞİL",
    "Any entity matches": "Herhangi bir varlık eşleşir",
    "All entities match": "Tüm varlıklar eşleşir",
    "No entity matches": "Hiçbir varlık eşleşmez",
    "Is one of (comma-sep)": "Şunlardan biridir (virgülle ayırın)",
    "Is not one of (comma-sep)": "Şunlardan biri değildir (virgülle ayırın)",
    "Matches regex": "Normal ifadeyle eşleşir",
    "Is truthy (on / open / …)": "Doğru sayılır (açık / …)",
    "Is falsy (off / closed / …)": "Yanlış sayılır (kapalı / …)",
    "Sum of all": "Tümünün toplamı",
    "Average of all": "Tümünün ortalaması",
    "Count": "Adet",
    "(default)": "(varsayılan)",
    "Hide when inactive": "Etkin değilken gizle",
    "Dim when inactive": "Etkin değilken soluklaştır",
    "Always show": "Her zaman göster",
    "None": "Yok",
    "Pulse": "Nabız",
    "Spin": "Dönme",
    "Blink": "Yanıp sönme",
    "Bounce": "Zıplama",
    "Shake": "Sallanma",
    "None: the card's tap action is used.": "Yok: kartın dokunma eylemi kullanılır.",
    "None: the card's hold action is used.": "Yok: kartın basılı tutma eylemi kullanılır.",
    "None: the card's double tap action is used.": "Yok: kartın çift dokunma eylemi kullanılır.",
    "Select an area to see available chip types.": "Kullanılabilir çip türlerini görmek için bir alan seçin.",
    "Custom chip": "Özel çip",
    "Threshold colors": "Eşik renkleri",
    "Rows are out of order": "Satırların sırası bozuk",
    "Sort by value": "Değere göre sırala",
    "Add row": "Satır ekle",
    "Remove threshold": "Eşiği kaldır",
    "Add all entities": "Tüm varlıkları ekle",
    "Move up": "Yukarı taşı",
    "Move down": "Aşağı taşı",
    "Remove chip": "Çipi kaldır",
    "Tap action": "Dokunma eylemi",
    "Hold action": "Basılı tutma eylemi",
    "Double tap action": "Çift dokunma eylemi",
    "Indicator {number}": "Gösterge {number}",
    "When (trigger)": "Ne zaman (tetikleyici)",
    "Condition {number}": "Koşul {number}",
    "Override {number}": "Geçersiz kılma {number}",
    "Remove override": "Geçersiz kılmayı kaldır",
    "Condition": "Koşul",
    "Display overrides (leave empty to use defaults)": "Görünüm geçersiz kılmaları (varsayılanlar için boş bırakın)",
    "Color override": "Rengi geçersiz kıl",
    "Badge color override": "Rozet rengini geçersiz kıl",
    "No extra conditions": "Ek koşul yok",
    "Remove indicator": "Göstergeyi kaldır",
    "When": "Ne zaman",
    "The primary trigger — the indicator shows when this rule is true.": "Ana tetikleyici — gösterge bu kural doğru olduğunda görünür.",
    "And if (optional)": "Ve eğer (isteğe bağlı)",
    "Add condition": "Koşul ekle",
    "Every extra condition must also be true for the indicator to show.": "Göstergenin görünmesi için her ek koşulun da doğru olması gerekir.",
    "Display (defaults)": "Görünüm (varsayılanlar)",
    "Base color": "Temel renk",
    "Conditional display (optional)": "Koşullu görünüm (isteğe bağlı)",
    "Add override": "Geçersiz kılma ekle",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Bir koşul eşleştiğinde herhangi bir görünüm özelliğini geçersiz kılın. İlk eşleşme geçerli olur. Boş alanlar yukarıdaki varsayılanlara döner.",
    "Remove": "Kaldır",
    "Nested group — edit child rules via YAML for now.": "İç içe grup — alt kuralları şimdilik YAML ile düzenleyin.",
    "Rule": "Kural",
    "Remove area": "Alanı kaldır",
    "Add area": "Alan ekle",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kart otomatik olarak ilk alanın simgesini kullanır ve tüm alan adlarını “+” ile birleştirir. İkisini de Gelişmiş stil bölümünden geçersiz kılabilirsiniz.",
    "Choose an area first. The remaining settings will appear after selection.": "Önce bir alan seçin. Kalan ayarlar seçimden sonra görünecek.",
    "Loading the Home Assistant area registry…": "Home Assistant alan kayıt defteri yükleniyor…",
    "Card actions": "Kart eylemleri",
    "Tap, hold & double tap actions for the whole card": "Tüm kart için dokunma, basılı tutma ve çift dokunma eylemleri",
    "Advanced styling": "Gelişmiş stil",
    "Customize sizes, colors and spacing": "Boyutları, renkleri ve boşlukları özelleştirin",
    "Leave a value empty to use the built-in default.": "Yerleşik varsayılanı kullanmak için değeri boş bırakın.",
    "Title color": "Başlık rengi",
    "Icon color": "Simge rengi",
    "Chips": "Çipler",
    "Activity indicators": "Etkinlik göstergeleri",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Çip sırası kartta görünen sırayı belirler. Her çip türü yalnızca bir kez eklenebilir.",
    "Activity Indicators": "Etkinlik göstergeleri",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Etkinlik göstergesi olarak eklemek için bir varlık seçin. Düzenleyici bir rolü otomatik algılar, sonradan değiştirebilirsiniz.",
    "Click again to reset": "Sıfırlamak için tekrar tıklayın",
    "{count} entity": { one: "{count} varlık", other: "{count} varlık" },
    "{count} extra condition": { one: "{count} ek koşul", other: "{count} ek koşul" },
  },
  uk: {
    "Lights": "Світло",
    "Temperature": "Температура",
    "Humidity": "Вологість",
    "Music": "Музика",
    "Lux": "Освітленість",
    "Custom": "Власний",
    "Area": "Область",
    "Title text": "Текст заголовка",
    "Icon override": "Власна піктограма",
    "Icon style": "Стиль піктограми",
    "Entities": "Сутності",
    "Hide when zero/inactive": "Приховувати, коли нуль/неактивно",
    "Use actual light colors": "Використовувати реальні кольори світла",
    "Temperature unit": "Одиниця температури",
    "Active color": "Колір активного стану",
    "Entity": "Сутність",
    "Select an entity to add": "Виберіть сутність для додавання",
    "Show all entities": "Показати всі сутності",
    "Entity (optional, default: the first entity)": "Сутність (необов’язково, за замовчуванням перша)",
    "Show": "Показувати",
    "Count entities whose value": "Рахувати сутності, значення яких",
    "Value": "Значення",
    "Unit (optional)": "Одиниця (необов’язково)",
    "Decimals": "Знаків після коми",
    "Role": "Роль",
    "Color": "Колір",
    "Fast spin (seconds)": "Швидке обертання (секунди)",
    "Slow spin (seconds)": "Повільне обертання (секунди)",
    "Action": "Дія",
    "Navigation path": "Шлях навігації",
    "URL": "URL-адреса",
    "Service": "Служба",
    "Service data": "Дані служби",
    "Min active value": "Мін. значення активності",
    "Show title": "Показувати заголовок",
    "Show icon": "Показувати піктограму",
    "Title size (px)": "Розмір заголовка (px)",
    "Icon size (px)": "Розмір піктограми (px)",
    "Chips top margin (px)": "Верхній відступ чипів (px)",
    "Chips gap (px)": "Проміжок між чипами (px)",
    "Chip padding top (px)": "Внутрішній відступ чипа зверху (px)",
    "Chip padding right (px)": "Внутрішній відступ чипа справа (px)",
    "Chip padding bottom (px)": "Внутрішній відступ чипа знизу (px)",
    "Chip padding left (px)": "Внутрішній відступ чипа зліва (px)",
    "Chip min width (px)": "Мін. ширина чипа (px)",
    "Chip radius (px)": "Радіус чипа (px)",
    "Chip inner gap (px)": "Внутрішній проміжок чипа (px)",
    "Chip icon (px)": "Піктограма чипа (px)",
    "Chip text (px)": "Текст чипа (px)",
    "Indicator gap (px)": "Проміжок між індикаторами (px)",
    "Indicator size (px)": "Розмір індикатора (px)",
    "Indicator radius (px)": "Радіус індикатора (px)",
    "Indicator icon (px)": "Піктограма індикатора (px)",
    "Name (optional)": "Назва (необов’язково)",
    "Must hold for (seconds)": "Має тривати (секунди)",
    "Value type": "Тип значення",
    "Attribute (optional)": "Атрибут (необов’язково)",
    "Aggregation": "Агрегація",
    "Operator": "Оператор",
    "After (HH:MM)": "Після (ГГ:ХВ)",
    "Before (HH:MM)": "До (ГГ:ХВ)",
    "When inactive": "Коли неактивно",
    "Dim opacity (0–1)": "Непрозорість приглушення (0–1)",
    "Animation": "Анімація",
    "Animation speed (x)": "Швидкість анімації (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Підказка (підтримує {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Текст значка (підтримує {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Колір значка",
    "Loading area registry…": "Завантаження реєстру областей…",
    "No visible chips configured for this area.": "Для цієї області не налаштовано жодного видимого чипа.",
    "Living Room": "Вітальня",
    "Movement": "Рух",
    "Door": "Двері",
    "Preview": "Попередній перегляд",
    "Preview unavailable": "Попередній перегляд недоступний",
    "Active": "Активно",
    "Hidden": "Приховано",
    "Dim": "Приглушено",
    "Inactive": "Неактивно",
    "Preview unavailable — waiting for Home Assistant state.": "Попередній перегляд недоступний — очікування стану Home Assistant.",
    "hold {seconds}s before activating": "утримувати {seconds} с до активації",
    "No entity resolved from the rule": "Правило не визначило жодної сутності",
    "numeric: {value}": "число: {value}",
    "rule matches": "правило виконується",
    "rule does not match": "правило не виконується",
    "Plain (large, no background)": "Простий (великий, без фону)",
    "Boxed (square, primary color)": "Квадрат (основний колір)",
    "Follow Home Assistant ({unit})": "Як у Home Assistant ({unit})",
    "Celsius (°C)": "Цельсій (°C)",
    "Fahrenheit (°F)": "Фаренгейт (°F)",
    "A number (average, sum, …)": "Число (середнє, сума, …)",
    "A count of entities matching a condition": "Кількість сутностей, що відповідають умові",
    "Is on / open / active": "Увімкнено / відкрито / активно",
    "Is off / closed / inactive": "Вимкнено / закрито / неактивно",
    "Equals": "Дорівнює",
    "Not equals": "Не дорівнює",
    "Is one of": "Є одним із",
    "Is not one of": "Не є одним із",
    "Contains": "Містить",
    "Greater than": "Більше ніж",
    "Greater or equal": "Більше або дорівнює",
    "Less than": "Менше ніж",
    "Less or equal": "Менше або дорівнює",
    "Average": "Середнє",
    "Sum": "Сума",
    "Minimum": "Мінімум",
    "Maximum": "Максимум",
    "First entity": "Перша сутність",
    "Reset to defaults": "Скинути до типових",
    "Text": "Текст",
    "Number": "Число",
    "Time of day": "Час доби",
    "Group: all of (AND)": "Група: усі з (І)",
    "Group: any of (OR)": "Група: будь-яке з (АБО)",
    "Group: NOT": "Група: НЕ",
    "Any entity matches": "Відповідає будь-яка сутність",
    "All entities match": "Відповідають усі сутності",
    "No entity matches": "Не відповідає жодна сутність",
    "Is one of (comma-sep)": "Є одним із (через кому)",
    "Is not one of (comma-sep)": "Не є одним із (через кому)",
    "Matches regex": "Відповідає регулярному виразу",
    "Is truthy (on / open / …)": "Істинно (увімк. / відкрито / …)",
    "Is falsy (off / closed / …)": "Хибно (вимк. / закрито / …)",
    "Sum of all": "Сума всіх",
    "Average of all": "Середнє всіх",
    "Count": "Кількість",
    "(default)": "(типово)",
    "Hide when inactive": "Приховувати, коли неактивно",
    "Dim when inactive": "Приглушувати, коли неактивно",
    "Always show": "Показувати завжди",
    "None": "Немає",
    "Pulse": "Пульсація",
    "Spin": "Обертання",
    "Blink": "Мигання",
    "Bounce": "Підстрибування",
    "Shake": "Тремтіння",
    "None: the card's tap action is used.": "Немає: використовується дія картки при натисканні.",
    "None: the card's hold action is used.": "Немає: використовується дія картки при утриманні.",
    "None: the card's double tap action is used.": "Немає: використовується дія картки при подвійному натисканні.",
    "Select an area to see available chip types.": "Виберіть область, щоб побачити доступні типи чипів.",
    "Custom chip": "Власний чип",
    "Threshold colors": "Кольори за порогами",
    "Rows are out of order": "Рядки не впорядковані",
    "Sort by value": "Сортувати за значенням",
    "Add row": "Додати рядок",
    "Remove threshold": "Видалити поріг",
    "Add all entities": "Додати всі сутності",
    "Move up": "Перемістити вгору",
    "Move down": "Перемістити вниз",
    "Remove chip": "Видалити чип",
    "Tap action": "Дія при натисканні",
    "Hold action": "Дія при утриманні",
    "Double tap action": "Дія при подвійному натисканні",
    "Indicator {number}": "Індикатор {number}",
    "When (trigger)": "Коли (тригер)",
    "Condition {number}": "Умова {number}",
    "Override {number}": "Перевизначення {number}",
    "Remove override": "Видалити перевизначення",
    "Condition": "Умова",
    "Display overrides (leave empty to use defaults)": "Перевизначення вигляду (залиште порожнім для типових значень)",
    "Color override": "Перевизначення кольору",
    "Badge color override": "Перевизначення кольору значка",
    "No extra conditions": "Немає додаткових умов",
    "Remove indicator": "Видалити індикатор",
    "When": "Коли",
    "The primary trigger — the indicator shows when this rule is true.": "Основний тригер — індикатор показується, коли це правило виконується.",
    "And if (optional)": "І якщо (необов’язково)",
    "Add condition": "Додати умову",
    "Every extra condition must also be true for the indicator to show.": "Щоб індикатор показувався, мають виконуватися також усі додаткові умови.",
    "Display (defaults)": "Вигляд (типовий)",
    "Base color": "Основний колір",
    "Conditional display (optional)": "Умовний вигляд (необов’язково)",
    "Add override": "Додати перевизначення",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Перевизначте будь-яку властивість вигляду, коли виконується умова. Діє перший збіг. Порожні поля беруть типові значення вище.",
    "Remove": "Видалити",
    "Nested group — edit child rules via YAML for now.": "Вкладена група — вкладені правила поки редагуються через YAML.",
    "Rule": "Правило",
    "Remove area": "Видалити область",
    "Add area": "Додати область",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Картка автоматично використовує піктограму першої області та поєднує назви всіх областей через «+». Змінити обидва параметри можна в розділі «Розширене оформлення».",
    "Choose an area first. The remaining settings will appear after selection.": "Спочатку виберіть область. Решта налаштувань з’явиться після вибору.",
    "Loading the Home Assistant area registry…": "Завантаження реєстру областей Home Assistant…",
    "Card actions": "Дії картки",
    "Tap, hold & double tap actions for the whole card": "Дії при натисканні, утриманні та подвійному натисканні для всієї картки",
    "Advanced styling": "Розширене оформлення",
    "Customize sizes, colors and spacing": "Налаштуйте розміри, кольори та відступи",
    "Leave a value empty to use the built-in default.": "Залиште значення порожнім, щоб використовувати вбудоване типове.",
    "Title color": "Колір заголовка",
    "Icon color": "Колір піктограми",
    "Chips": "Чипи",
    "Activity indicators": "Індикатори активності",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Порядок чипів визначає їхнє розташування на картці. Кожен тип чипа можна додати лише раз.",
    "Activity Indicators": "Індикатори активності",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Виберіть сутність, щоб додати її як індикатор активності. Редактор автоматично визначає роль, яку можна змінити пізніше.",
    "Click again to reset": "Натисніть ще раз, щоб скинути",
    "{count} entity": { one: "{count} сутність", few: "{count} сутності", many: "{count} сутностей", other: "{count} сутності" },
    "{count} extra condition": { one: "{count} додаткова умова", few: "{count} додаткові умови", many: "{count} додаткових умов", other: "{count} додаткової умови" },
  },
  "zh-Hant": {
    "Lights": "燈光",
    "Temperature": "溫度",
    "Humidity": "濕度",
    "Music": "音樂",
    "Lux": "照度",
    "Custom": "自訂",
    "Area": "區域",
    "Title text": "標題文字",
    "Icon override": "覆寫圖示",
    "Icon style": "圖示樣式",
    "Entities": "實體",
    "Hide when zero/inactive": "為零或未啟用時隱藏",
    "Use actual light colors": "使用燈光實際顏色",
    "Temperature unit": "溫度單位",
    "Active color": "啟用顏色",
    "Entity": "實體",
    "Select an entity to add": "選擇要新增的實體",
    "Show all entities": "顯示所有實體",
    "Entity (optional, default: the first entity)": "實體（選填，預設為第一個實體）",
    "Show": "顯示方式",
    "Count entities whose value": "計算數值符合下列條件的實體",
    "Value": "數值",
    "Unit (optional)": "單位（選填）",
    "Decimals": "小數位數",
    "Role": "角色",
    "Color": "顏色",
    "Fast spin (seconds)": "快速旋轉（秒）",
    "Slow spin (seconds)": "慢速旋轉（秒）",
    "Action": "動作",
    "Navigation path": "導覽路徑",
    "URL": "URL",
    "Service": "服務",
    "Service data": "服務資料",
    "Min active value": "最小啟用值",
    "Show title": "顯示標題",
    "Show icon": "顯示圖示",
    "Title size (px)": "標題大小（px）",
    "Icon size (px)": "圖示大小（px）",
    "Chips top margin (px)": "標籤上邊距（px）",
    "Chips gap (px)": "標籤間距（px）",
    "Chip padding top (px)": "標籤上內距（px）",
    "Chip padding right (px)": "標籤右內距（px）",
    "Chip padding bottom (px)": "標籤下內距（px）",
    "Chip padding left (px)": "標籤左內距（px）",
    "Chip min width (px)": "標籤最小寬度（px）",
    "Chip radius (px)": "標籤圓角（px）",
    "Chip inner gap (px)": "標籤內部間距（px）",
    "Chip icon (px)": "標籤圖示（px）",
    "Chip text (px)": "標籤文字（px）",
    "Indicator gap (px)": "指示器間距（px）",
    "Indicator size (px)": "指示器大小（px）",
    "Indicator radius (px)": "指示器圓角（px）",
    "Indicator icon (px)": "指示器圖示（px）",
    "Name (optional)": "名稱（選填）",
    "Must hold for (seconds)": "必須持續（秒）",
    "Value type": "數值類型",
    "Attribute (optional)": "屬性（選填）",
    "Aggregation": "彙總方式",
    "Operator": "運算子",
    "After (HH:MM)": "晚於（HH:MM）",
    "Before (HH:MM)": "早於（HH:MM）",
    "When inactive": "未啟用時",
    "Dim opacity (0–1)": "調暗不透明度（0–1）",
    "Animation": "動畫",
    "Animation speed (x)": "動畫速度（x）",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "工具提示（支援 {{state}}、{{value}}、{{attr.X}}）",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "徽章文字（支援 {{state}}、{{value}}、{{attr.X}}）",
    "Badge color": "徽章顏色",
    "Loading area registry…": "正在載入區域登錄…",
    "No visible chips configured for this area.": "此區域尚未設定任何可見的標籤。",
    "Living Room": "客廳",
    "Movement": "移動",
    "Door": "門",
    "Preview": "預覽",
    "Preview unavailable": "無法預覽",
    "Active": "啟用",
    "Hidden": "隱藏",
    "Dim": "調暗",
    "Inactive": "未啟用",
    "Preview unavailable — waiting for Home Assistant state.": "無法預覽：正在等待 Home Assistant 的狀態。",
    "hold {seconds}s before activating": "需持續 {seconds} 秒後才會啟用",
    "No entity resolved from the rule": "規則未解析出任何實體",
    "numeric: {value}": "數值：{value}",
    "rule matches": "符合規則",
    "rule does not match": "不符合規則",
    "Plain (large, no background)": "簡約（大圖示，無背景）",
    "Boxed (square, primary color)": "方塊（方形，主色）",
    "Follow Home Assistant ({unit})": "跟隨 Home Assistant（{unit}）",
    "Celsius (°C)": "攝氏（°C）",
    "Fahrenheit (°F)": "華氏（°F）",
    "A number (average, sum, …)": "數值（平均、總和…）",
    "A count of entities matching a condition": "符合條件的實體數量",
    "Is on / open / active": "為開啟／打開／啟用",
    "Is off / closed / inactive": "為關閉／閉合／未啟用",
    "Equals": "等於",
    "Not equals": "不等於",
    "Is one of": "為下列其中之一",
    "Is not one of": "不為下列任何一項",
    "Contains": "包含",
    "Greater than": "大於",
    "Greater or equal": "大於或等於",
    "Less than": "小於",
    "Less or equal": "小於或等於",
    "Average": "平均",
    "Sum": "總和",
    "Minimum": "最小值",
    "Maximum": "最大值",
    "First entity": "第一個實體",
    "Reset to defaults": "重設為預設值",
    "Text": "文字",
    "Number": "數字",
    "Time of day": "時段",
    "Group: all of (AND)": "群組：全部符合（AND）",
    "Group: any of (OR)": "群組：任一符合（OR）",
    "Group: NOT": "群組：不符合（NOT）",
    "Any entity matches": "任一實體符合",
    "All entities match": "所有實體皆符合",
    "No entity matches": "沒有實體符合",
    "Is one of (comma-sep)": "為下列其中之一（以逗號分隔）",
    "Is not one of (comma-sep)": "不為下列任何一項（以逗號分隔）",
    "Matches regex": "符合正規表示式",
    "Is truthy (on / open / …)": "為真值（開啟／打開…）",
    "Is falsy (off / closed / …)": "為假值（關閉／閉合…）",
    "Sum of all": "全部總和",
    "Average of all": "全部平均",
    "Count": "計數",
    "(default)": "（預設）",
    "Hide when inactive": "未啟用時隱藏",
    "Dim when inactive": "未啟用時調暗",
    "Always show": "一律顯示",
    "None": "無",
    "Pulse": "脈動",
    "Spin": "旋轉",
    "Blink": "閃爍",
    "Bounce": "彈跳",
    "Shake": "抖動",
    "None: the card's tap action is used.": "無：將使用卡片的點擊動作。",
    "None: the card's hold action is used.": "無：將使用卡片的按住動作。",
    "None: the card's double tap action is used.": "無：將使用卡片的雙擊動作。",
    "Select an area to see available chip types.": "請選擇區域以查看可用的標籤類型。",
    "Custom chip": "自訂標籤",
    "Threshold colors": "門檻顏色",
    "Rows are out of order": "列的順序有誤",
    "Sort by value": "依數值排序",
    "Add row": "新增列",
    "Remove threshold": "移除門檻",
    "Add all entities": "新增所有實體",
    "Move up": "上移",
    "Move down": "下移",
    "Remove chip": "移除標籤",
    "Tap action": "點擊動作",
    "Hold action": "按住動作",
    "Double tap action": "雙擊動作",
    "Indicator {number}": "指示器 {number}",
    "When (trigger)": "當（觸發條件）",
    "Condition {number}": "條件 {number}",
    "Override {number}": "覆寫 {number}",
    "Remove override": "移除覆寫",
    "Condition": "條件",
    "Display overrides (leave empty to use defaults)": "顯示覆寫（留空則使用預設值）",
    "Color override": "覆寫顏色",
    "Badge color override": "覆寫徽章顏色",
    "No extra conditions": "沒有額外條件",
    "Remove indicator": "移除指示器",
    "When": "當",
    "The primary trigger — the indicator shows when this rule is true.": "主要觸發條件：此規則成立時，指示器就會顯示。",
    "And if (optional)": "並且（選填）",
    "Add condition": "新增條件",
    "Every extra condition must also be true for the indicator to show.": "所有額外條件也必須成立，指示器才會顯示。",
    "Display (defaults)": "顯示（預設值）",
    "Base color": "基本顏色",
    "Conditional display (optional)": "條件式顯示（選填）",
    "Add override": "新增覆寫",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "條件符合時可覆寫任何顯示屬性，以第一個符合的為準。留空的欄位會使用上方的預設值。",
    "Remove": "移除",
    "Nested group — edit child rules via YAML for now.": "巢狀群組：目前請透過 YAML 編輯子規則。",
    "Rule": "規則",
    "Remove area": "移除區域",
    "Add area": "新增區域",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "卡片會自動使用第一個區域的圖示，並以「+」串接所有區域名稱。可在進階樣式中覆寫這兩者。",
    "Choose an area first. The remaining settings will appear after selection.": "請先選擇區域，選擇後會顯示其餘設定。",
    "Loading the Home Assistant area registry…": "正在載入 Home Assistant 區域登錄…",
    "Card actions": "卡片動作",
    "Tap, hold & double tap actions for the whole card": "整張卡片的點擊、按住與雙擊動作",
    "Advanced styling": "進階樣式",
    "Customize sizes, colors and spacing": "自訂大小、顏色與間距",
    "Leave a value empty to use the built-in default.": "留空則使用內建預設值。",
    "Title color": "標題顏色",
    "Icon color": "圖示顏色",
    "Chips": "標籤",
    "Activity indicators": "活動指示器",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "標籤順序決定卡片上的顯示順序。每種標籤類型只能新增一次。",
    "Activity Indicators": "活動指示器",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "選擇實體即可將其新增為活動指示器。編輯器會自動偵測角色，之後可再調整。",
    "Click again to reset": "再按一次即可重設",
    "{count} entity": { other: "{count} 個實體" },
    "{count} extra condition": { other: "{count} 個額外條件" },
  },
  ko: {
    "Lights": "조명",
    "Temperature": "온도",
    "Humidity": "습도",
    "Music": "음악",
    "Lux": "조도",
    "Custom": "사용자 지정",
    "Area": "영역",
    "Title text": "제목 텍스트",
    "Icon override": "아이콘 재정의",
    "Icon style": "아이콘 스타일",
    "Entities": "구성요소",
    "Hide when zero/inactive": "0이거나 비활성 상태일 때 숨기기",
    "Use actual light colors": "실제 조명 색상 사용",
    "Temperature unit": "온도 단위",
    "Active color": "활성 색상",
    "Entity": "구성요소",
    "Select an entity to add": "추가할 구성요소 선택",
    "Show all entities": "모든 구성요소 표시",
    "Entity (optional, default: the first entity)": "구성요소 (선택 사항, 기본값: 첫 번째 구성요소)",
    "Show": "표시 방식",
    "Count entities whose value": "값이 다음과 같은 구성요소 수 세기",
    "Value": "값",
    "Unit (optional)": "단위 (선택 사항)",
    "Decimals": "소수 자릿수",
    "Role": "역할",
    "Color": "색상",
    "Fast spin (seconds)": "빠른 회전 (초)",
    "Slow spin (seconds)": "느린 회전 (초)",
    "Action": "동작",
    "Navigation path": "이동 경로",
    "URL": "URL",
    "Service": "서비스",
    "Service data": "서비스 데이터",
    "Min active value": "최소 활성 값",
    "Show title": "제목 표시",
    "Show icon": "아이콘 표시",
    "Title size (px)": "제목 크기 (px)",
    "Icon size (px)": "아이콘 크기 (px)",
    "Chips top margin (px)": "칩 위쪽 여백 (px)",
    "Chips gap (px)": "칩 간격 (px)",
    "Chip padding top (px)": "칩 위쪽 안쪽 여백 (px)",
    "Chip padding right (px)": "칩 오른쪽 안쪽 여백 (px)",
    "Chip padding bottom (px)": "칩 아래쪽 안쪽 여백 (px)",
    "Chip padding left (px)": "칩 왼쪽 안쪽 여백 (px)",
    "Chip min width (px)": "칩 최소 너비 (px)",
    "Chip radius (px)": "칩 모서리 반경 (px)",
    "Chip inner gap (px)": "칩 내부 간격 (px)",
    "Chip icon (px)": "칩 아이콘 (px)",
    "Chip text (px)": "칩 텍스트 (px)",
    "Indicator gap (px)": "표시기 간격 (px)",
    "Indicator size (px)": "표시기 크기 (px)",
    "Indicator radius (px)": "표시기 모서리 반경 (px)",
    "Indicator icon (px)": "표시기 아이콘 (px)",
    "Name (optional)": "이름 (선택 사항)",
    "Must hold for (seconds)": "유지 시간 (초)",
    "Value type": "값 유형",
    "Attribute (optional)": "속성 (선택 사항)",
    "Aggregation": "집계",
    "Operator": "연산자",
    "After (HH:MM)": "이후 (HH:MM)",
    "Before (HH:MM)": "이전 (HH:MM)",
    "When inactive": "비활성일 때",
    "Dim opacity (0–1)": "흐림 불투명도 (0–1)",
    "Animation": "애니메이션",
    "Animation speed (x)": "애니메이션 속도 (x배)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "툴팁 ({{state}}, {{value}}, {{attr.X}} 지원)",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "배지 텍스트 ({{state}}, {{value}}, {{attr.X}} 지원)",
    "Badge color": "배지 색상",
    "Loading area registry…": "영역 레지스트리 불러오는 중…",
    "No visible chips configured for this area.": "이 영역에 표시할 칩이 설정되지 않았습니다.",
    "Living Room": "거실",
    "Movement": "움직임",
    "Door": "문",
    "Preview": "미리보기",
    "Preview unavailable": "미리보기를 사용할 수 없음",
    "Active": "활성",
    "Hidden": "숨김",
    "Dim": "흐림",
    "Inactive": "비활성",
    "Preview unavailable — waiting for Home Assistant state.": "미리보기를 사용할 수 없음 — Home Assistant 상태를 기다리는 중입니다.",
    "hold {seconds}s before activating": "활성화 전 {seconds}초 유지",
    "No entity resolved from the rule": "규칙에서 확인된 구성요소가 없음",
    "numeric: {value}": "숫자: {value}",
    "rule matches": "규칙 일치",
    "rule does not match": "규칙 불일치",
    "Plain (large, no background)": "기본 (크게, 배경 없음)",
    "Boxed (square, primary color)": "상자형 (정사각형, 기본 색상)",
    "Follow Home Assistant ({unit})": "Home Assistant 설정 따르기 ({unit})",
    "Celsius (°C)": "섭씨 (°C)",
    "Fahrenheit (°F)": "화씨 (°F)",
    "A number (average, sum, …)": "숫자 (평균, 합계 등)",
    "A count of entities matching a condition": "조건에 맞는 구성요소 수",
    "Is on / open / active": "켜짐 / 열림 / 활성",
    "Is off / closed / inactive": "꺼짐 / 닫힘 / 비활성",
    "Equals": "같음",
    "Not equals": "같지 않음",
    "Is one of": "다음 중 하나임",
    "Is not one of": "다음 중 하나가 아님",
    "Contains": "포함함",
    "Greater than": "초과",
    "Greater or equal": "이상",
    "Less than": "미만",
    "Less or equal": "이하",
    "Average": "평균",
    "Sum": "합계",
    "Minimum": "최소",
    "Maximum": "최대",
    "First entity": "첫 번째 구성요소",
    "Reset to defaults": "기본값으로 재설정",
    "Text": "텍스트",
    "Number": "숫자",
    "Time of day": "시각",
    "Group: all of (AND)": "그룹: 모두 충족 (AND)",
    "Group: any of (OR)": "그룹: 하나라도 충족 (OR)",
    "Group: NOT": "그룹: NOT",
    "Any entity matches": "하나라도 일치",
    "All entities match": "모두 일치",
    "No entity matches": "일치하는 구성요소 없음",
    "Is one of (comma-sep)": "다음 중 하나임 (쉼표로 구분)",
    "Is not one of (comma-sep)": "다음 중 하나가 아님 (쉼표로 구분)",
    "Matches regex": "정규식과 일치",
    "Is truthy (on / open / …)": "참 (켜짐 / 열림 / …)",
    "Is falsy (off / closed / …)": "거짓 (꺼짐 / 닫힘 / …)",
    "Sum of all": "전체 합계",
    "Average of all": "전체 평균",
    "Count": "개수",
    "(default)": "(기본값)",
    "Hide when inactive": "비활성일 때 숨기기",
    "Dim when inactive": "비활성일 때 흐리게",
    "Always show": "항상 표시",
    "None": "없음",
    "Pulse": "맥동",
    "Spin": "회전",
    "Blink": "깜빡임",
    "Bounce": "튕김",
    "Shake": "흔들림",
    "None: the card's tap action is used.": "없음: 카드의 탭 동작이 사용됩니다.",
    "None: the card's hold action is used.": "없음: 카드의 길게 누르기 동작이 사용됩니다.",
    "None: the card's double tap action is used.": "없음: 카드의 두 번 탭 동작이 사용됩니다.",
    "Select an area to see available chip types.": "영역을 선택하면 사용할 수 있는 칩 유형이 표시됩니다.",
    "Custom chip": "사용자 지정 칩",
    "Threshold colors": "임계값 색상",
    "Rows are out of order": "행 순서가 맞지 않습니다",
    "Sort by value": "값 순으로 정렬",
    "Add row": "행 추가",
    "Remove threshold": "임계값 제거",
    "Add all entities": "모든 구성요소 추가",
    "Move up": "위로 이동",
    "Move down": "아래로 이동",
    "Remove chip": "칩 제거",
    "Tap action": "탭 동작",
    "Hold action": "길게 누르기 동작",
    "Double tap action": "두 번 탭 동작",
    "Indicator {number}": "표시기 {number}",
    "When (trigger)": "조건 (트리거)",
    "Condition {number}": "조건 {number}",
    "Override {number}": "재정의 {number}",
    "Remove override": "재정의 제거",
    "Condition": "조건",
    "Display overrides (leave empty to use defaults)": "표시 재정의 (비워 두면 기본값 사용)",
    "Color override": "색상 재정의",
    "Badge color override": "배지 색상 재정의",
    "No extra conditions": "추가 조건 없음",
    "Remove indicator": "표시기 제거",
    "When": "조건",
    "The primary trigger — the indicator shows when this rule is true.": "기본 트리거입니다. 이 규칙이 참일 때 표시기가 나타납니다.",
    "And if (optional)": "그리고 다음 조건 (선택 사항)",
    "Add condition": "조건 추가",
    "Every extra condition must also be true for the indicator to show.": "표시기가 나타나려면 모든 추가 조건도 참이어야 합니다.",
    "Display (defaults)": "표시 (기본값)",
    "Base color": "기본 색상",
    "Conditional display (optional)": "조건부 표시 (선택 사항)",
    "Add override": "재정의 추가",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "조건이 일치하면 모든 표시 속성을 재정의할 수 있습니다. 처음 일치하는 항목이 적용됩니다. 비어 있는 필드는 위의 기본값을 사용합니다.",
    "Remove": "제거",
    "Nested group — edit child rules via YAML for now.": "중첩된 그룹입니다. 하위 규칙은 현재 YAML로 편집하세요.",
    "Rule": "규칙",
    "Remove area": "영역 제거",
    "Add area": "영역 추가",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "카드는 첫 번째 영역의 아이콘을 자동으로 사용하고 모든 영역 이름을 “+”로 연결합니다. 고급 스타일에서 둘 다 재정의할 수 있습니다.",
    "Choose an area first. The remaining settings will appear after selection.": "먼저 영역을 선택하세요. 나머지 설정은 선택 후에 표시됩니다.",
    "Loading the Home Assistant area registry…": "Home Assistant 영역 레지스트리 불러오는 중…",
    "Card actions": "카드 동작",
    "Tap, hold & double tap actions for the whole card": "카드 전체의 탭, 길게 누르기 및 두 번 탭 동작",
    "Advanced styling": "고급 스타일",
    "Customize sizes, colors and spacing": "크기, 색상, 간격 사용자 지정",
    "Leave a value empty to use the built-in default.": "값을 비워 두면 기본값이 사용됩니다.",
    "Title color": "제목 색상",
    "Icon color": "아이콘 색상",
    "Chips": "칩",
    "Activity indicators": "활동 표시기",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "칩 순서는 카드에 표시되는 순서를 결정합니다. 각 칩 유형은 한 번만 추가할 수 있습니다.",
    "Activity Indicators": "활동 표시기",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "구성요소를 선택하면 활동 표시기로 추가됩니다. 편집기가 역할을 자동으로 감지하며, 나중에 조정할 수 있습니다.",
    "Click again to reset": "다시 클릭하면 재설정",
    "{count} entity": { other: "구성요소 {count}개" },
    "{count} extra condition": { other: "추가 조건 {count}개" },
  },
  hu: {
    "Lights": "Lámpák",
    "Temperature": "Hőmérséklet",
    "Humidity": "Páratartalom",
    "Music": "Zene",
    "Lux": "Megvilágítás (lux)",
    "Custom": "Egyéni",
    "Area": "Terület",
    "Title text": "Cím szövege",
    "Icon override": "Ikon felülbírálása",
    "Icon style": "Ikon stílusa",
    "Entities": "Entitások",
    "Hide when zero/inactive": "Elrejtés nulla/inaktív esetén",
    "Use actual light colors": "A lámpák tényleges színének használata",
    "Temperature unit": "Hőmérséklet-egység",
    "Active color": "Aktív szín",
    "Entity": "Entitás",
    "Select an entity to add": "Válasszon hozzáadandó entitást",
    "Show all entities": "Összes entitás megjelenítése",
    "Entity (optional, default: the first entity)": "Entitás (opcionális, alapértelmezés: az első entitás)",
    "Show": "Megjelenítés",
    "Count entities whose value": "Azon entitások száma, amelyek értéke",
    "Value": "Érték",
    "Unit (optional)": "Mértékegység (opcionális)",
    "Decimals": "Tizedesjegyek",
    "Role": "Szerep",
    "Color": "Szín",
    "Fast spin (seconds)": "Gyors forgás (másodperc)",
    "Slow spin (seconds)": "Lassú forgás (másodperc)",
    "Action": "Művelet",
    "Navigation path": "Navigációs útvonal",
    "URL": "URL",
    "Service": "Szolgáltatás",
    "Service data": "Szolgáltatásadatok",
    "Min active value": "Minimális aktív érték",
    "Show title": "Cím megjelenítése",
    "Show icon": "Ikon megjelenítése",
    "Title size (px)": "Cím mérete (px)",
    "Icon size (px)": "Ikon mérete (px)",
    "Chips top margin (px)": "Chipek felső margója (px)",
    "Chips gap (px)": "Chipek közti távolság (px)",
    "Chip padding top (px)": "Chip felső belső margója (px)",
    "Chip padding right (px)": "Chip jobb oldali belső margója (px)",
    "Chip padding bottom (px)": "Chip alsó belső margója (px)",
    "Chip padding left (px)": "Chip bal oldali belső margója (px)",
    "Chip min width (px)": "Chip minimális szélessége (px)",
    "Chip radius (px)": "Chip lekerekítése (px)",
    "Chip inner gap (px)": "Chip belső távolsága (px)",
    "Chip icon (px)": "Chip ikonja (px)",
    "Chip text (px)": "Chip szövege (px)",
    "Indicator gap (px)": "Jelzők közti távolság (px)",
    "Indicator size (px)": "Jelző mérete (px)",
    "Indicator radius (px)": "Jelző lekerekítése (px)",
    "Indicator icon (px)": "Jelző ikonja (px)",
    "Name (optional)": "Név (opcionális)",
    "Must hold for (seconds)": "Fenn kell állnia (másodperc)",
    "Value type": "Érték típusa",
    "Attribute (optional)": "Attribútum (opcionális)",
    "Aggregation": "Összesítés",
    "Operator": "Operátor",
    "After (HH:MM)": "Ez után (ÓÓ:PP)",
    "Before (HH:MM)": "Ez előtt (ÓÓ:PP)",
    "When inactive": "Inaktív állapotban",
    "Dim opacity (0–1)": "Halványítás átlátszósága (0–1)",
    "Animation": "Animáció",
    "Animation speed (x)": "Animáció sebessége (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Buborékinfó (támogatja: {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Jelvény szövege (támogatja: {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Jelvény színe",
    "Loading area registry…": "Területnyilvántartás betöltése…",
    "No visible chips configured for this area.": "Ehhez a területhez nincs látható chip beállítva.",
    "Living Room": "Nappali",
    "Movement": "Mozgás",
    "Door": "Ajtó",
    "Preview": "Előnézet",
    "Preview unavailable": "Az előnézet nem érhető el",
    "Active": "Aktív",
    "Hidden": "Rejtett",
    "Dim": "Halvány",
    "Inactive": "Inaktív",
    "Preview unavailable — waiting for Home Assistant state.": "Az előnézet nem érhető el – várakozás a Home Assistant állapotára.",
    "hold {seconds}s before activating": "{seconds} mp-ig kell fennállnia az aktiválás előtt",
    "No entity resolved from the rule": "A szabályból nem oldható fel entitás",
    "numeric: {value}": "numerikus: {value}",
    "rule matches": "a szabály teljesül",
    "rule does not match": "a szabály nem teljesül",
    "Plain (large, no background)": "Egyszerű (nagy, háttér nélkül)",
    "Boxed (square, primary color)": "Keretezett (négyzet, elsődleges szín)",
    "Follow Home Assistant ({unit})": "Home Assistant beállítása szerint ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Szám (átlag, összeg, …)",
    "A count of entities matching a condition": "Egy feltételnek megfelelő entitások száma",
    "Is on / open / active": "Be / nyitva / aktív",
    "Is off / closed / inactive": "Ki / zárva / inaktív",
    "Equals": "Egyenlő",
    "Not equals": "Nem egyenlő",
    "Is one of": "Egyike a következőknek",
    "Is not one of": "Nem egyike a következőknek",
    "Contains": "Tartalmazza",
    "Greater than": "Nagyobb, mint",
    "Greater or equal": "Nagyobb vagy egyenlő",
    "Less than": "Kisebb, mint",
    "Less or equal": "Kisebb vagy egyenlő",
    "Average": "Átlag",
    "Sum": "Összeg",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Első entitás",
    "Reset to defaults": "Visszaállítás az alapértékekre",
    "Text": "Szöveg",
    "Number": "Szám",
    "Time of day": "Napszak",
    "Group: all of (AND)": "Csoport: mind (ÉS)",
    "Group: any of (OR)": "Csoport: bármelyik (VAGY)",
    "Group: NOT": "Csoport: NEM",
    "Any entity matches": "Bármelyik entitás megfelel",
    "All entities match": "Minden entitás megfelel",
    "No entity matches": "Egy entitás sem felel meg",
    "Is one of (comma-sep)": "Egyike a következőknek (vesszővel elválasztva)",
    "Is not one of (comma-sep)": "Nem egyike a következőknek (vesszővel elválasztva)",
    "Matches regex": "Megfelel a reguláris kifejezésnek",
    "Is truthy (on / open / …)": "Igaz értékű (be / nyitva / …)",
    "Is falsy (off / closed / …)": "Hamis értékű (ki / zárva / …)",
    "Sum of all": "Mindegyik összege",
    "Average of all": "Mindegyik átlaga",
    "Count": "Darabszám",
    "(default)": "(alapértelmezett)",
    "Hide when inactive": "Elrejtés inaktív esetén",
    "Dim when inactive": "Halványítás inaktív esetén",
    "Always show": "Mindig látható",
    "None": "Nincs",
    "Pulse": "Pulzálás",
    "Spin": "Forgás",
    "Blink": "Villogás",
    "Bounce": "Pattogás",
    "Shake": "Rázkódás",
    "None: the card's tap action is used.": "Nincs: a kártya koppintási művelete lesz használva.",
    "None: the card's hold action is used.": "Nincs: a kártya nyomva tartási művelete lesz használva.",
    "None: the card's double tap action is used.": "Nincs: a kártya dupla koppintási művelete lesz használva.",
    "Select an area to see available chip types.": "Válasszon területet az elérhető chiptípusok megjelenítéséhez.",
    "Custom chip": "Egyéni chip",
    "Threshold colors": "Küszöbértékek színei",
    "Rows are out of order": "A sorok nincsenek sorrendben",
    "Sort by value": "Rendezés érték szerint",
    "Add row": "Sor hozzáadása",
    "Remove threshold": "Küszöbérték eltávolítása",
    "Add all entities": "Összes entitás hozzáadása",
    "Move up": "Mozgatás felfelé",
    "Move down": "Mozgatás lefelé",
    "Remove chip": "Chip eltávolítása",
    "Tap action": "Koppintási művelet",
    "Hold action": "Nyomva tartási művelet",
    "Double tap action": "Dupla koppintási művelet",
    "Indicator {number}": "{number}. jelző",
    "When (trigger)": "Mikor (indító feltétel)",
    "Condition {number}": "{number}. feltétel",
    "Override {number}": "{number}. felülbírálás",
    "Remove override": "Felülbírálás eltávolítása",
    "Condition": "Feltétel",
    "Display overrides (leave empty to use defaults)": "Megjelenítés felülbírálása (hagyja üresen az alapértékekhez)",
    "Color override": "Szín felülbírálása",
    "Badge color override": "Jelvényszín felülbírálása",
    "No extra conditions": "Nincs további feltétel",
    "Remove indicator": "Jelző eltávolítása",
    "When": "Mikor",
    "The primary trigger — the indicator shows when this rule is true.": "Az elsődleges indító feltétel – a jelző akkor jelenik meg, ha ez a szabály igaz.",
    "And if (optional)": "És ha (opcionális)",
    "Add condition": "Feltétel hozzáadása",
    "Every extra condition must also be true for the indicator to show.": "A jelző megjelenéséhez minden további feltételnek is teljesülnie kell.",
    "Display (defaults)": "Megjelenítés (alapértékek)",
    "Base color": "Alapszín",
    "Conditional display (optional)": "Feltételes megjelenítés (opcionális)",
    "Add override": "Felülbírálás hozzáadása",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Bármely megjelenítési tulajdonság felülbírálható, ha egy feltétel teljesül. Az első egyezés érvényesül. Az üres mezők a fenti alapértékeket használják.",
    "Remove": "Eltávolítás",
    "Nested group — edit child rules via YAML for now.": "Beágyazott csoport – az alárendelt szabályokat egyelőre YAML-ben szerkesztheti.",
    "Rule": "Szabály",
    "Remove area": "Terület eltávolítása",
    "Add area": "Terület hozzáadása",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "A kártya automatikusan az első terület ikonját használja, és a területek nevét „+” jellel fűzi össze. Mindkettő felülbírálható a Speciális stílus részben.",
    "Choose an area first. The remaining settings will appear after selection.": "Először válasszon területet. A további beállítások a kiválasztás után jelennek meg.",
    "Loading the Home Assistant area registry…": "A Home Assistant területnyilvántartásának betöltése…",
    "Card actions": "Kártyaműveletek",
    "Tap, hold & double tap actions for the whole card": "Koppintási, nyomva tartási és dupla koppintási műveletek az egész kártyához",
    "Advanced styling": "Speciális stílus",
    "Customize sizes, colors and spacing": "Méretek, színek és távolságok testreszabása",
    "Leave a value empty to use the built-in default.": "Hagyja üresen az értéket a beépített alapérték használatához.",
    "Title color": "Cím színe",
    "Icon color": "Ikon színe",
    "Chips": "Chipek",
    "Activity indicators": "Aktivitásjelzők",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "A chipek sorrendje határozza meg a megjelenítési sorrendet a kártyán. Minden chiptípus csak egyszer adható hozzá.",
    "Activity Indicators": "Aktivitásjelzők",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Válasszon egy entitást, hogy aktivitásjelzőként hozzáadja. A szerkesztő automatikusan felismer egy szerepet, amelyet utólag módosíthat.",
    "Click again to reset": "Kattintson újra a visszaállításhoz",
    "{count} entity": { one: "{count} entitás", other: "{count} entitás" },
    "{count} extra condition": { one: "{count} további feltétel", other: "{count} további feltétel" },
  },
  ro: {
    "Lights": "Lumini",
    "Temperature": "Temperatură",
    "Humidity": "Umiditate",
    "Music": "Muzică",
    "Lux": "Lux",
    "Custom": "Personalizat",
    "Area": "Zonă",
    "Title text": "Text titlu",
    "Icon override": "Pictogramă suprascrisă",
    "Icon style": "Stil pictogramă",
    "Entities": "Entități",
    "Hide when zero/inactive": "Ascunde la zero/inactiv",
    "Use actual light colors": "Folosește culorile reale ale luminilor",
    "Temperature unit": "Unitate de temperatură",
    "Active color": "Culoare activă",
    "Entity": "Entitate",
    "Select an entity to add": "Selectați o entitate pentru a o adăuga",
    "Show all entities": "Afișează toate entitățile",
    "Entity (optional, default: the first entity)": "Entitate (opțional, implicit: prima entitate)",
    "Show": "Afișare",
    "Count entities whose value": "Numără entitățile a căror valoare",
    "Value": "Valoare",
    "Unit (optional)": "Unitate (opțional)",
    "Decimals": "Zecimale",
    "Role": "Rol",
    "Color": "Culoare",
    "Fast spin (seconds)": "Rotire rapidă (secunde)",
    "Slow spin (seconds)": "Rotire lentă (secunde)",
    "Action": "Acțiune",
    "Navigation path": "Cale de navigare",
    "URL": "URL",
    "Service": "Serviciu",
    "Service data": "Date serviciu",
    "Min active value": "Valoare activă minimă",
    "Show title": "Afișează titlul",
    "Show icon": "Afișează pictograma",
    "Title size (px)": "Dimensiune titlu (px)",
    "Icon size (px)": "Dimensiune pictogramă (px)",
    "Chips top margin (px)": "Margine sus chipuri (px)",
    "Chips gap (px)": "Spațiu între chipuri (px)",
    "Chip padding top (px)": "Spațiere interioară sus chip (px)",
    "Chip padding right (px)": "Spațiere interioară dreapta chip (px)",
    "Chip padding bottom (px)": "Spațiere interioară jos chip (px)",
    "Chip padding left (px)": "Spațiere interioară stânga chip (px)",
    "Chip min width (px)": "Lățime minimă chip (px)",
    "Chip radius (px)": "Rază colțuri chip (px)",
    "Chip inner gap (px)": "Spațiu interior chip (px)",
    "Chip icon (px)": "Pictogramă chip (px)",
    "Chip text (px)": "Text chip (px)",
    "Indicator gap (px)": "Spațiu între indicatori (px)",
    "Indicator size (px)": "Dimensiune indicator (px)",
    "Indicator radius (px)": "Rază colțuri indicator (px)",
    "Indicator icon (px)": "Pictogramă indicator (px)",
    "Name (optional)": "Nume (opțional)",
    "Must hold for (seconds)": "Durată minimă de menținere (secunde)",
    "Value type": "Tip valoare",
    "Attribute (optional)": "Atribut (opțional)",
    "Aggregation": "Agregare",
    "Operator": "Operator",
    "After (HH:MM)": "După (HH:MM)",
    "Before (HH:MM)": "Înainte de (HH:MM)",
    "When inactive": "Când este inactiv",
    "Dim opacity (0–1)": "Opacitate atenuată (0–1)",
    "Animation": "Animație",
    "Animation speed (x)": "Viteză animație (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Sugestie (acceptă {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Text insignă (acceptă {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Culoare insignă",
    "Loading area registry…": "Se încarcă registrul zonelor…",
    "No visible chips configured for this area.": "Nu este configurat niciun chip vizibil pentru această zonă.",
    "Living Room": "Living",
    "Movement": "Mișcare",
    "Door": "Ușă",
    "Preview": "Previzualizare",
    "Preview unavailable": "Previzualizare indisponibilă",
    "Active": "Activ",
    "Hidden": "Ascuns",
    "Dim": "Atenuat",
    "Inactive": "Inactiv",
    "Preview unavailable — waiting for Home Assistant state.": "Previzualizare indisponibilă — se așteaptă starea din Home Assistant.",
    "hold {seconds}s before activating": "menținere {seconds}s înainte de activare",
    "No entity resolved from the rule": "Nicio entitate rezolvată din regulă",
    "numeric: {value}": "numeric: {value}",
    "rule matches": "regula se potrivește",
    "rule does not match": "regula nu se potrivește",
    "Plain (large, no background)": "Simplu (mare, fără fundal)",
    "Boxed (square, primary color)": "În casetă (pătrat, culoare primară)",
    "Follow Home Assistant ({unit})": "Urmează Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Un număr (medie, sumă, …)",
    "A count of entities matching a condition": "Numărul entităților care îndeplinesc o condiție",
    "Is on / open / active": "Este pornit / deschis / activ",
    "Is off / closed / inactive": "Este oprit / închis / inactiv",
    "Equals": "Egal cu",
    "Not equals": "Diferit de",
    "Is one of": "Este una dintre",
    "Is not one of": "Nu este una dintre",
    "Contains": "Conține",
    "Greater than": "Mai mare decât",
    "Greater or equal": "Mai mare sau egal",
    "Less than": "Mai mic decât",
    "Less or equal": "Mai mic sau egal",
    "Average": "Medie",
    "Sum": "Sumă",
    "Minimum": "Minim",
    "Maximum": "Maxim",
    "First entity": "Prima entitate",
    "Reset to defaults": "Resetează la valorile implicite",
    "Text": "Text",
    "Number": "Număr",
    "Time of day": "Ora din zi",
    "Group: all of (AND)": "Grup: toate (ȘI)",
    "Group: any of (OR)": "Grup: oricare (SAU)",
    "Group: NOT": "Grup: NU",
    "Any entity matches": "Oricare entitate se potrivește",
    "All entities match": "Toate entitățile se potrivesc",
    "No entity matches": "Nicio entitate nu se potrivește",
    "Is one of (comma-sep)": "Este una dintre (separate prin virgulă)",
    "Is not one of (comma-sep)": "Nu este una dintre (separate prin virgulă)",
    "Matches regex": "Se potrivește cu regex",
    "Is truthy (on / open / …)": "Este adevărat (pornit / deschis / …)",
    "Is falsy (off / closed / …)": "Este fals (oprit / închis / …)",
    "Sum of all": "Suma tuturor",
    "Average of all": "Media tuturor",
    "Count": "Număr total",
    "(default)": "(implicit)",
    "Hide when inactive": "Ascunde când este inactiv",
    "Dim when inactive": "Atenuează când este inactiv",
    "Always show": "Afișează întotdeauna",
    "None": "Niciuna",
    "Pulse": "Pulsare",
    "Spin": "Rotire",
    "Blink": "Clipire",
    "Bounce": "Săltare",
    "Shake": "Scuturare",
    "None: the card's tap action is used.": "Niciuna: se folosește acțiunea de atingere a cardului.",
    "None: the card's hold action is used.": "Niciuna: se folosește acțiunea de apăsare lungă a cardului.",
    "None: the card's double tap action is used.": "Niciuna: se folosește acțiunea de atingere dublă a cardului.",
    "Select an area to see available chip types.": "Selectați o zonă pentru a vedea tipurile de chip disponibile.",
    "Custom chip": "Chip personalizat",
    "Threshold colors": "Culori în funcție de prag",
    "Rows are out of order": "Rândurile nu sunt în ordine",
    "Sort by value": "Sortează după valoare",
    "Add row": "Adaugă rând",
    "Remove threshold": "Elimină pragul",
    "Add all entities": "Adaugă toate entitățile",
    "Move up": "Mută în sus",
    "Move down": "Mută în jos",
    "Remove chip": "Elimină chipul",
    "Tap action": "Acțiune la atingere",
    "Hold action": "Acțiune la apăsare lungă",
    "Double tap action": "Acțiune la atingere dublă",
    "Indicator {number}": "Indicator {number}",
    "When (trigger)": "Când (declanșator)",
    "Condition {number}": "Condiția {number}",
    "Override {number}": "Suprascriere {number}",
    "Remove override": "Elimină suprascrierea",
    "Condition": "Condiție",
    "Display overrides (leave empty to use defaults)": "Suprascrieri de afișare (lăsați gol pentru valorile implicite)",
    "Color override": "Culoare suprascrisă",
    "Badge color override": "Culoare insignă suprascrisă",
    "No extra conditions": "Nicio condiție suplimentară",
    "Remove indicator": "Elimină indicatorul",
    "When": "Când",
    "The primary trigger — the indicator shows when this rule is true.": "Declanșatorul principal — indicatorul apare când această regulă este adevărată.",
    "And if (optional)": "Și dacă (opțional)",
    "Add condition": "Adaugă condiție",
    "Every extra condition must also be true for the indicator to show.": "Fiecare condiție suplimentară trebuie să fie de asemenea adevărată pentru ca indicatorul să apară.",
    "Display (defaults)": "Afișare (valori implicite)",
    "Base color": "Culoare de bază",
    "Conditional display (optional)": "Afișare condiționată (opțional)",
    "Add override": "Adaugă suprascriere",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Suprascrieți orice proprietate de afișare când o condiție este îndeplinită. Se aplică prima potrivire. Câmpurile goale revin la valorile implicite de mai sus.",
    "Remove": "Elimină",
    "Nested group — edit child rules via YAML for now.": "Grup imbricat — deocamdată editați regulile secundare prin YAML.",
    "Rule": "Regulă",
    "Remove area": "Elimină zona",
    "Add area": "Adaugă zonă",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Cardul folosește automat pictograma primei zone și unește numele tuturor zonelor cu „+”. Puteți suprascrie oricare dintre ele din Stilizare avansată.",
    "Choose an area first. The remaining settings will appear after selection.": "Alegeți mai întâi o zonă. Celelalte setări vor apărea după selecție.",
    "Loading the Home Assistant area registry…": "Se încarcă registrul de zone din Home Assistant…",
    "Card actions": "Acțiunile cardului",
    "Tap, hold & double tap actions for the whole card": "Acțiuni de atingere, apăsare lungă și atingere dublă pentru întregul card",
    "Advanced styling": "Stilizare avansată",
    "Customize sizes, colors and spacing": "Personalizați dimensiunile, culorile și spațierea",
    "Leave a value empty to use the built-in default.": "Lăsați o valoare goală pentru a folosi valoarea implicită.",
    "Title color": "Culoare titlu",
    "Icon color": "Culoare pictogramă",
    "Chips": "Chipuri",
    "Activity indicators": "Indicatori de activitate",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Ordinea chipurilor stabilește ordinea afișării pe card. Fiecare tip de chip poate fi adăugat o singură dată.",
    "Activity Indicators": "Indicatori de activitate",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Alegeți o entitate pentru a o adăuga ca indicator de activitate. Editorul detectează automat un rol, pe care îl puteți modifica ulterior.",
    "Click again to reset": "Faceți clic din nou pentru resetare",
    "{count} entity": { one: "{count} entitate", few: "{count} entități", other: "{count} de entități" },
    "{count} extra condition": { one: "{count} condiție suplimentară", few: "{count} condiții suplimentare", other: "{count} de condiții suplimentare" },
  },
  sk: {
    "Lights": "Svetlá",
    "Temperature": "Teplota",
    "Humidity": "Vlhkosť",
    "Music": "Hudba",
    "Lux": "Lux",
    "Custom": "Vlastné",
    "Area": "Oblasť",
    "Title text": "Text nadpisu",
    "Icon override": "Prepísanie ikony",
    "Icon style": "Štýl ikony",
    "Entities": "Entity",
    "Hide when zero/inactive": "Skryť pri nule/neaktivite",
    "Use actual light colors": "Použiť skutočné farby svetiel",
    "Temperature unit": "Jednotka teploty",
    "Active color": "Farba pri aktivite",
    "Entity": "Entita",
    "Select an entity to add": "Vyberte entitu na pridanie",
    "Show all entities": "Zobraziť všetky entity",
    "Entity (optional, default: the first entity)": "Entita (voliteľné, predvolene prvá entita)",
    "Show": "Zobrazenie",
    "Count entities whose value": "Počítať entity, ktorých hodnota",
    "Value": "Hodnota",
    "Unit (optional)": "Jednotka (voliteľné)",
    "Decimals": "Desatinné miesta",
    "Role": "Rola",
    "Color": "Farba",
    "Fast spin (seconds)": "Rýchle otáčanie (sekundy)",
    "Slow spin (seconds)": "Pomalé otáčanie (sekundy)",
    "Action": "Akcia",
    "Navigation path": "Navigačná cesta",
    "URL": "URL",
    "Service": "Služba",
    "Service data": "Údaje služby",
    "Min active value": "Minimálna aktívna hodnota",
    "Show title": "Zobraziť nadpis",
    "Show icon": "Zobraziť ikonu",
    "Title size (px)": "Veľkosť nadpisu (px)",
    "Icon size (px)": "Veľkosť ikony (px)",
    "Chips top margin (px)": "Horný okraj čipov (px)",
    "Chips gap (px)": "Medzera medzi čipmi (px)",
    "Chip padding top (px)": "Odsadenie čipu hore (px)",
    "Chip padding right (px)": "Odsadenie čipu vpravo (px)",
    "Chip padding bottom (px)": "Odsadenie čipu dole (px)",
    "Chip padding left (px)": "Odsadenie čipu vľavo (px)",
    "Chip min width (px)": "Minimálna šírka čipu (px)",
    "Chip radius (px)": "Zaoblenie čipu (px)",
    "Chip inner gap (px)": "Vnútorná medzera čipu (px)",
    "Chip icon (px)": "Ikona čipu (px)",
    "Chip text (px)": "Text čipu (px)",
    "Indicator gap (px)": "Medzera medzi indikátormi (px)",
    "Indicator size (px)": "Veľkosť indikátora (px)",
    "Indicator radius (px)": "Zaoblenie indikátora (px)",
    "Indicator icon (px)": "Ikona indikátora (px)",
    "Name (optional)": "Názov (voliteľné)",
    "Must hold for (seconds)": "Musí platiť aspoň (sekundy)",
    "Value type": "Typ hodnoty",
    "Attribute (optional)": "Atribút (voliteľné)",
    "Aggregation": "Agregácia",
    "Operator": "Operátor",
    "After (HH:MM)": "Po (HH:MM)",
    "Before (HH:MM)": "Pred (HH:MM)",
    "When inactive": "Pri neaktivite",
    "Dim opacity (0–1)": "Nepriehľadnosť stlmenia (0–1)",
    "Animation": "Animácia",
    "Animation speed (x)": "Rýchlosť animácie (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Popisok (podporuje {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Text odznaku (podporuje {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Farba odznaku",
    "Loading area registry…": "Načítava sa register oblastí…",
    "No visible chips configured for this area.": "Pre túto oblasť nie sú nastavené žiadne viditeľné čipy.",
    "Living Room": "Obývačka",
    "Movement": "Pohyb",
    "Door": "Dvere",
    "Preview": "Náhľad",
    "Preview unavailable": "Náhľad nie je k dispozícii",
    "Active": "Aktívne",
    "Hidden": "Skryté",
    "Dim": "Stlmené",
    "Inactive": "Neaktívne",
    "Preview unavailable — waiting for Home Assistant state.": "Náhľad nie je k dispozícii — čaká sa na stav z Home Assistanta.",
    "hold {seconds}s before activating": "pred aktiváciou musí platiť {seconds} s",
    "No entity resolved from the rule": "Z pravidla sa nepodarilo určiť žiadnu entitu",
    "numeric: {value}": "číselná: {value}",
    "rule matches": "pravidlo platí",
    "rule does not match": "pravidlo neplatí",
    "Plain (large, no background)": "Jednoduchý (veľký, bez pozadia)",
    "Boxed (square, primary color)": "V rámčeku (štvorcový, primárna farba)",
    "Follow Home Assistant ({unit})": "Podľa Home Assistanta ({unit})",
    "Celsius (°C)": "Stupne Celzia (°C)",
    "Fahrenheit (°F)": "Stupne Fahrenheita (°F)",
    "A number (average, sum, …)": "Číslo (priemer, súčet, …)",
    "A count of entities matching a condition": "Počet entít spĺňajúcich podmienku",
    "Is on / open / active": "Je zapnuté / otvorené / aktívne",
    "Is off / closed / inactive": "Je vypnuté / zatvorené / neaktívne",
    "Equals": "Rovná sa",
    "Not equals": "Nerovná sa",
    "Is one of": "Je jedno z",
    "Is not one of": "Nie je jedno z",
    "Contains": "Obsahuje",
    "Greater than": "Väčšie ako",
    "Greater or equal": "Väčšie alebo rovné",
    "Less than": "Menšie ako",
    "Less or equal": "Menšie alebo rovné",
    "Average": "Priemer",
    "Sum": "Súčet",
    "Minimum": "Minimum",
    "Maximum": "Maximum",
    "First entity": "Prvá entita",
    "Reset to defaults": "Obnoviť predvolené",
    "Text": "Text",
    "Number": "Číslo",
    "Time of day": "Denný čas",
    "Group: all of (AND)": "Skupina: všetky z (AND)",
    "Group: any of (OR)": "Skupina: ktorékoľvek z (OR)",
    "Group: NOT": "Skupina: NOT",
    "Any entity matches": "Zhoduje sa ktorákoľvek entita",
    "All entities match": "Zhodujú sa všetky entity",
    "No entity matches": "Nezhoduje sa žiadna entita",
    "Is one of (comma-sep)": "Je jedno z (oddelené čiarkou)",
    "Is not one of (comma-sep)": "Nie je jedno z (oddelené čiarkou)",
    "Matches regex": "Zodpovedá regex",
    "Is truthy (on / open / …)": "Je pravdivé (zapnuté / otvorené / …)",
    "Is falsy (off / closed / …)": "Je nepravdivé (vypnuté / zatvorené / …)",
    "Sum of all": "Súčet všetkých",
    "Average of all": "Priemer všetkých",
    "Count": "Počet",
    "(default)": "(predvolené)",
    "Hide when inactive": "Skryť pri neaktivite",
    "Dim when inactive": "Stlmiť pri neaktivite",
    "Always show": "Vždy zobraziť",
    "None": "Žiadna",
    "Pulse": "Pulzovanie",
    "Spin": "Otáčanie",
    "Blink": "Blikanie",
    "Bounce": "Poskakovanie",
    "Shake": "Trasenie",
    "None: the card's tap action is used.": "Žiadna: použije sa akcia klepnutia karty.",
    "None: the card's hold action is used.": "Žiadna: použije sa akcia podržania karty.",
    "None: the card's double tap action is used.": "Žiadna: použije sa akcia dvojitého klepnutia karty.",
    "Select an area to see available chip types.": "Vyberte oblasť, aby ste videli dostupné typy čipov.",
    "Custom chip": "Vlastný čip",
    "Threshold colors": "Farby podľa prahov",
    "Rows are out of order": "Riadky nie sú zoradené",
    "Sort by value": "Zoradiť podľa hodnoty",
    "Add row": "Pridať riadok",
    "Remove threshold": "Odstrániť prah",
    "Add all entities": "Pridať všetky entity",
    "Move up": "Posunúť nahor",
    "Move down": "Posunúť nadol",
    "Remove chip": "Odstrániť čip",
    "Tap action": "Akcia klepnutia",
    "Hold action": "Akcia podržania",
    "Double tap action": "Akcia dvojitého klepnutia",
    "Indicator {number}": "Indikátor {number}",
    "When (trigger)": "Kedy (spúšťač)",
    "Condition {number}": "Podmienka {number}",
    "Override {number}": "Prepísanie {number}",
    "Remove override": "Odstrániť prepísanie",
    "Condition": "Podmienka",
    "Display overrides (leave empty to use defaults)": "Prepísanie zobrazenia (nechajte prázdne pre predvolené)",
    "Color override": "Prepísanie farby",
    "Badge color override": "Prepísanie farby odznaku",
    "No extra conditions": "Žiadne ďalšie podmienky",
    "Remove indicator": "Odstrániť indikátor",
    "When": "Kedy",
    "The primary trigger — the indicator shows when this rule is true.": "Hlavný spúšťač — indikátor sa zobrazí, keď toto pravidlo platí.",
    "And if (optional)": "A ak (voliteľné)",
    "Add condition": "Pridať podmienku",
    "Every extra condition must also be true for the indicator to show.": "Aby sa indikátor zobrazil, musí platiť aj každá ďalšia podmienka.",
    "Display (defaults)": "Zobrazenie (predvolené)",
    "Base color": "Základná farba",
    "Conditional display (optional)": "Podmienené zobrazenie (voliteľné)",
    "Add override": "Pridať prepísanie",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Prepíšte ľubovoľnú vlastnosť zobrazenia, keď je splnená podmienka. Uplatní sa prvá zhoda. Prázdne polia používajú predvolené hodnoty vyššie.",
    "Remove": "Odstrániť",
    "Nested group — edit child rules via YAML for now.": "Vnorená skupina — podradené pravidlá zatiaľ upravte cez YAML.",
    "Rule": "Pravidlo",
    "Remove area": "Odstrániť oblasť",
    "Add area": "Pridať oblasť",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Karta automaticky použije ikonu prvej oblasti a názvy všetkých oblastí spojí znakom „+“. Obe možno prepísať v časti Rozšírený štýl.",
    "Choose an area first. The remaining settings will appear after selection.": "Najprv vyberte oblasť. Ostatné nastavenia sa zobrazia po výbere.",
    "Loading the Home Assistant area registry…": "Načítava sa register oblastí Home Assistanta…",
    "Card actions": "Akcie karty",
    "Tap, hold & double tap actions for the whole card": "Akcie klepnutia, podržania a dvojitého klepnutia pre celú kartu",
    "Advanced styling": "Rozšírený štýl",
    "Customize sizes, colors and spacing": "Prispôsobte veľkosti, farby a medzery",
    "Leave a value empty to use the built-in default.": "Ak hodnotu nevyplníte, použije sa vstavaná predvolená hodnota.",
    "Title color": "Farba nadpisu",
    "Icon color": "Farba ikony",
    "Chips": "Čipy",
    "Activity indicators": "Indikátory aktivity",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Poradie čipov určuje ich poradie na karte. Každý typ čipu možno pridať iba raz.",
    "Activity Indicators": "Indikátory aktivity",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Vyberte entitu a pridajte ju ako indikátor aktivity. Editor automaticky rozpozná rolu, ktorú môžete neskôr upraviť.",
    "Click again to reset": "Kliknutím znova obnovíte",
    "{count} entity": { one: "{count} entita", few: "{count} entity", many: "{count} entity", other: "{count} entít" },
    "{count} extra condition": { one: "{count} ďalšia podmienka", few: "{count} ďalšie podmienky", many: "{count} ďalšej podmienky", other: "{count} ďalších podmienok" },
  },
  sl: {
    "Lights": "Luči",
    "Temperature": "Temperatura",
    "Humidity": "Vlažnost",
    "Music": "Glasba",
    "Lux": "Lux",
    "Custom": "Po meri",
    "Area": "Območje",
    "Title text": "Besedilo naslova",
    "Icon override": "Preglasitev ikone",
    "Icon style": "Slog ikone",
    "Entities": "Entitete",
    "Hide when zero/inactive": "Skrij pri ničli/neaktivnosti",
    "Use actual light colors": "Uporabi dejanske barve luči",
    "Temperature unit": "Enota temperature",
    "Active color": "Barva, ko je aktivno",
    "Entity": "Entiteta",
    "Select an entity to add": "Izberite entiteto za dodajanje",
    "Show all entities": "Prikaži vse entitete",
    "Entity (optional, default: the first entity)": "Entiteta (neobvezno, privzeto: prva entiteta)",
    "Show": "Prikaži",
    "Count entities whose value": "Preštej entitete, katerih vrednost",
    "Value": "Vrednost",
    "Unit (optional)": "Enota (neobvezno)",
    "Decimals": "Decimalke",
    "Role": "Vloga",
    "Color": "Barva",
    "Fast spin (seconds)": "Hitro vrtenje (sekunde)",
    "Slow spin (seconds)": "Počasno vrtenje (sekunde)",
    "Action": "Dejanje",
    "Navigation path": "Navigacijska pot",
    "URL": "URL",
    "Service": "Storitev",
    "Service data": "Podatki storitve",
    "Min active value": "Najmanjša aktivna vrednost",
    "Show title": "Prikaži naslov",
    "Show icon": "Prikaži ikono",
    "Title size (px)": "Velikost naslova (px)",
    "Icon size (px)": "Velikost ikone (px)",
    "Chips top margin (px)": "Zgornji rob čipov (px)",
    "Chips gap (px)": "Razmik med čipi (px)",
    "Chip padding top (px)": "Zgornji odmik v čipu (px)",
    "Chip padding right (px)": "Desni odmik v čipu (px)",
    "Chip padding bottom (px)": "Spodnji odmik v čipu (px)",
    "Chip padding left (px)": "Levi odmik v čipu (px)",
    "Chip min width (px)": "Najmanjša širina čipa (px)",
    "Chip radius (px)": "Polmer zaobljenosti čipa (px)",
    "Chip inner gap (px)": "Notranji razmik čipa (px)",
    "Chip icon (px)": "Ikona čipa (px)",
    "Chip text (px)": "Besedilo čipa (px)",
    "Indicator gap (px)": "Razmik med indikatorji (px)",
    "Indicator size (px)": "Velikost indikatorja (px)",
    "Indicator radius (px)": "Polmer zaobljenosti indikatorja (px)",
    "Indicator icon (px)": "Ikona indikatorja (px)",
    "Name (optional)": "Ime (neobvezno)",
    "Must hold for (seconds)": "Mora veljati vsaj (sekunde)",
    "Value type": "Vrsta vrednosti",
    "Attribute (optional)": "Atribut (neobvezno)",
    "Aggregation": "Združevanje",
    "Operator": "Operator",
    "After (HH:MM)": "Po (HH:MM)",
    "Before (HH:MM)": "Pred (HH:MM)",
    "When inactive": "Ko je neaktivno",
    "Dim opacity (0–1)": "Neprosojnost ob zatemnitvi (0–1)",
    "Animation": "Animacija",
    "Animation speed (x)": "Hitrost animacije (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Opis orodja (podpira {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Besedilo značke (podpira {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Barva značke",
    "Loading area registry…": "Nalaganje registra območij …",
    "No visible chips configured for this area.": "Za to območje ni nastavljenih vidnih čipov.",
    "Living Room": "Dnevna soba",
    "Movement": "Gibanje",
    "Door": "Vrata",
    "Preview": "Predogled",
    "Preview unavailable": "Predogled ni na voljo",
    "Active": "Aktivno",
    "Hidden": "Skrito",
    "Dim": "Zatemnjeno",
    "Inactive": "Neaktivno",
    "Preview unavailable — waiting for Home Assistant state.": "Predogled ni na voljo – čakanje na stanje Home Assistanta.",
    "hold {seconds}s before activating": "pred aktivacijo mora veljati {seconds} s",
    "No entity resolved from the rule": "Pravilo ni določilo nobene entitete",
    "numeric: {value}": "število: {value}",
    "rule matches": "pravilo velja",
    "rule does not match": "pravilo ne velja",
    "Plain (large, no background)": "Preprosto (veliko, brez ozadja)",
    "Boxed (square, primary color)": "V okvirju (kvadrat, primarna barva)",
    "Follow Home Assistant ({unit})": "Sledi Home Assistantu ({unit})",
    "Celsius (°C)": "Celzij (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Število (povprečje, vsota, …)",
    "A count of entities matching a condition": "Število entitet, ki ustrezajo pogoju",
    "Is on / open / active": "Je vklopljeno / odprto / aktivno",
    "Is off / closed / inactive": "Je izklopljeno / zaprto / neaktivno",
    "Equals": "Je enako",
    "Not equals": "Ni enako",
    "Is one of": "Je eno od",
    "Is not one of": "Ni eno od",
    "Contains": "Vsebuje",
    "Greater than": "Večje od",
    "Greater or equal": "Večje ali enako",
    "Less than": "Manjše od",
    "Less or equal": "Manjše ali enako",
    "Average": "Povprečje",
    "Sum": "Vsota",
    "Minimum": "Najmanjša vrednost",
    "Maximum": "Največja vrednost",
    "First entity": "Prva entiteta",
    "Reset to defaults": "Ponastavi na privzeto",
    "Text": "Besedilo",
    "Number": "Število",
    "Time of day": "Čas dneva",
    "Group: all of (AND)": "Skupina: vsi izmed (IN)",
    "Group: any of (OR)": "Skupina: kateri koli izmed (ALI)",
    "Group: NOT": "Skupina: NE",
    "Any entity matches": "Katera koli entiteta ustreza",
    "All entities match": "Vse entitete ustrezajo",
    "No entity matches": "Nobena entiteta ne ustreza",
    "Is one of (comma-sep)": "Je eno od (ločeno z vejicami)",
    "Is not one of (comma-sep)": "Ni eno od (ločeno z vejicami)",
    "Matches regex": "Ustreza regularnemu izrazu",
    "Is truthy (on / open / …)": "Je resnično (vklopljeno / odprto / …)",
    "Is falsy (off / closed / …)": "Je neresnično (izklopljeno / zaprto / …)",
    "Sum of all": "Vsota vseh",
    "Average of all": "Povprečje vseh",
    "Count": "Štetje",
    "(default)": "(privzeto)",
    "Hide when inactive": "Skrij, ko je neaktivno",
    "Dim when inactive": "Zatemni, ko je neaktivno",
    "Always show": "Vedno prikaži",
    "None": "Brez",
    "Pulse": "Utripanje",
    "Spin": "Vrtenje",
    "Blink": "Mežikanje",
    "Bounce": "Poskakovanje",
    "Shake": "Tresenje",
    "None: the card's tap action is used.": "Brez: uporabljeno bo dejanje ob dotiku kartice.",
    "None: the card's hold action is used.": "Brez: uporabljeno bo dejanje ob dolgem pritisku kartice.",
    "None: the card's double tap action is used.": "Brez: uporabljeno bo dejanje ob dvojnem dotiku kartice.",
    "Select an area to see available chip types.": "Izberite območje, da si ogledate razpoložljive vrste čipov.",
    "Custom chip": "Čip po meri",
    "Threshold colors": "Barve glede na mejne vrednosti",
    "Rows are out of order": "Vrstice niso razvrščene",
    "Sort by value": "Razvrsti po vrednosti",
    "Add row": "Dodaj vrstico",
    "Remove threshold": "Odstrani mejno vrednost",
    "Add all entities": "Dodaj vse entitete",
    "Move up": "Premakni navzgor",
    "Move down": "Premakni navzdol",
    "Remove chip": "Odstrani čip",
    "Tap action": "Dejanje ob dotiku",
    "Hold action": "Dejanje ob dolgem pritisku",
    "Double tap action": "Dejanje ob dvojnem dotiku",
    "Indicator {number}": "Indikator {number}",
    "When (trigger)": "Ko (sprožilec)",
    "Condition {number}": "Pogoj {number}",
    "Override {number}": "Preglasitev {number}",
    "Remove override": "Odstrani preglasitev",
    "Condition": "Pogoj",
    "Display overrides (leave empty to use defaults)": "Preglasitve prikaza (pustite prazno za privzeto)",
    "Color override": "Preglasitev barve",
    "Badge color override": "Preglasitev barve značke",
    "No extra conditions": "Brez dodatnih pogojev",
    "Remove indicator": "Odstrani indikator",
    "When": "Ko",
    "The primary trigger — the indicator shows when this rule is true.": "Glavni sprožilec – indikator se prikaže, ko to pravilo velja.",
    "And if (optional)": "In če (neobvezno)",
    "Add condition": "Dodaj pogoj",
    "Every extra condition must also be true for the indicator to show.": "Za prikaz indikatorja mora veljati tudi vsak dodaten pogoj.",
    "Display (defaults)": "Prikaz (privzeto)",
    "Base color": "Osnovna barva",
    "Conditional display (optional)": "Pogojni prikaz (neobvezno)",
    "Add override": "Dodaj preglasitev",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Preglasite katero koli lastnost prikaza, ko pogoj velja. Velja prvo ujemanje. Prazna polja uporabijo zgornje privzete vrednosti.",
    "Remove": "Odstrani",
    "Nested group — edit child rules via YAML for now.": "Gnezdena skupina – podrejena pravila za zdaj urejajte prek YAML-a.",
    "Rule": "Pravilo",
    "Remove area": "Odstrani območje",
    "Add area": "Dodaj območje",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Kartica samodejno uporabi ikono prvega območja in združi imena vseh območij z znakom »+«. Oboje lahko preglasite v naprednem oblikovanju.",
    "Choose an area first. The remaining settings will appear after selection.": "Najprej izberite območje. Preostale nastavitve se bodo prikazale po izbiri.",
    "Loading the Home Assistant area registry…": "Nalaganje registra območij Home Assistanta …",
    "Card actions": "Dejanja kartice",
    "Tap, hold & double tap actions for the whole card": "Dejanja ob dotiku, dolgem pritisku in dvojnem dotiku za celotno kartico",
    "Advanced styling": "Napredno oblikovanje",
    "Customize sizes, colors and spacing": "Prilagodite velikosti, barve in razmike",
    "Leave a value empty to use the built-in default.": "Pustite vrednost prazno za uporabo vgrajene privzete vrednosti.",
    "Title color": "Barva naslova",
    "Icon color": "Barva ikone",
    "Chips": "Čipi",
    "Activity indicators": "Indikatorji aktivnosti",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Vrstni red čipov določa vrstni red na kartici. Vsako vrsto čipa lahko dodate enkrat.",
    "Activity Indicators": "Indikatorji aktivnosti",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Izberite entiteto, da jo dodate kot indikator aktivnosti. Urejevalnik samodejno zazna vlogo, ki jo lahko pozneje prilagodite.",
    "Click again to reset": "Kliknite znova za ponastavitev",
    "{count} entity": { one: "{count} entiteta", two: "{count} entiteti", few: "{count} entitete", other: "{count} entitet" },
    "{count} extra condition": { one: "{count} dodaten pogoj", two: "{count} dodatna pogoja", few: "{count} dodatni pogoji", other: "{count} dodatnih pogojev" },
  },
  el: {
    "Lights": "Φώτα",
    "Temperature": "Θερμοκρασία",
    "Humidity": "Υγρασία",
    "Music": "Μουσική",
    "Lux": "Lux",
    "Custom": "Προσαρμοσμένο",
    "Area": "Χώρος",
    "Title text": "Κείμενο τίτλου",
    "Icon override": "Παράκαμψη εικονιδίου",
    "Icon style": "Στυλ εικονιδίου",
    "Entities": "Οντότητες",
    "Hide when zero/inactive": "Απόκρυψη όταν είναι μηδέν/ανενεργό",
    "Use actual light colors": "Χρήση πραγματικών χρωμάτων φωτισμού",
    "Temperature unit": "Μονάδα θερμοκρασίας",
    "Active color": "Χρώμα ενεργής κατάστασης",
    "Entity": "Οντότητα",
    "Select an entity to add": "Επιλέξτε οντότητα για προσθήκη",
    "Show all entities": "Εμφάνιση όλων των οντοτήτων",
    "Entity (optional, default: the first entity)": "Οντότητα (προαιρετικό, προεπιλογή: η πρώτη οντότητα)",
    "Show": "Εμφάνιση",
    "Count entities whose value": "Καταμέτρηση οντοτήτων των οποίων η τιμή",
    "Value": "Τιμή",
    "Unit (optional)": "Μονάδα (προαιρετικό)",
    "Decimals": "Δεκαδικά",
    "Role": "Ρόλος",
    "Color": "Χρώμα",
    "Fast spin (seconds)": "Γρήγορη περιστροφή (δευτερόλεπτα)",
    "Slow spin (seconds)": "Αργή περιστροφή (δευτερόλεπτα)",
    "Action": "Ενέργεια",
    "Navigation path": "Διαδρομή πλοήγησης",
    "URL": "URL",
    "Service": "Υπηρεσία",
    "Service data": "Δεδομένα υπηρεσίας",
    "Min active value": "Ελάχιστη τιμή ενεργοποίησης",
    "Show title": "Εμφάνιση τίτλου",
    "Show icon": "Εμφάνιση εικονιδίου",
    "Title size (px)": "Μέγεθος τίτλου (px)",
    "Icon size (px)": "Μέγεθος εικονιδίου (px)",
    "Chips top margin (px)": "Πάνω περιθώριο chip (px)",
    "Chips gap (px)": "Απόσταση chip (px)",
    "Chip padding top (px)": "Εσωτερικό περιθώριο chip πάνω (px)",
    "Chip padding right (px)": "Εσωτερικό περιθώριο chip δεξιά (px)",
    "Chip padding bottom (px)": "Εσωτερικό περιθώριο chip κάτω (px)",
    "Chip padding left (px)": "Εσωτερικό περιθώριο chip αριστερά (px)",
    "Chip min width (px)": "Ελάχιστο πλάτος chip (px)",
    "Chip radius (px)": "Ακτίνα γωνιών chip (px)",
    "Chip inner gap (px)": "Εσωτερική απόσταση chip (px)",
    "Chip icon (px)": "Εικονίδιο chip (px)",
    "Chip text (px)": "Κείμενο chip (px)",
    "Indicator gap (px)": "Απόσταση ενδείξεων (px)",
    "Indicator size (px)": "Μέγεθος ένδειξης (px)",
    "Indicator radius (px)": "Ακτίνα γωνιών ένδειξης (px)",
    "Indicator icon (px)": "Εικονίδιο ένδειξης (px)",
    "Name (optional)": "Όνομα (προαιρετικό)",
    "Must hold for (seconds)": "Πρέπει να ισχύει για (δευτερόλεπτα)",
    "Value type": "Τύπος τιμής",
    "Attribute (optional)": "Χαρακτηριστικό (προαιρετικό)",
    "Aggregation": "Συνάθροιση",
    "Operator": "Τελεστής",
    "After (HH:MM)": "Μετά (ΩΩ:ΛΛ)",
    "Before (HH:MM)": "Πριν (ΩΩ:ΛΛ)",
    "When inactive": "Όταν είναι ανενεργό",
    "Dim opacity (0–1)": "Αδιαφάνεια όταν είναι αμυδρό (0–1)",
    "Animation": "Κίνηση εικονιδίου",
    "Animation speed (x)": "Ταχύτητα κίνησης (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Επεξήγηση (υποστηρίζει {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Κείμενο σήματος (υποστηρίζει {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Χρώμα σήματος",
    "Loading area registry…": "Φόρτωση μητρώου χώρων…",
    "No visible chips configured for this area.": "Δεν έχουν ρυθμιστεί ορατά chip για αυτόν τον χώρο.",
    "Living Room": "Σαλόνι",
    "Movement": "Κίνηση",
    "Door": "Πόρτα",
    "Preview": "Προεπισκόπηση",
    "Preview unavailable": "Η προεπισκόπηση δεν είναι διαθέσιμη",
    "Active": "Ενεργό",
    "Hidden": "Κρυφό",
    "Dim": "Αμυδρό",
    "Inactive": "Ανενεργό",
    "Preview unavailable — waiting for Home Assistant state.": "Η προεπισκόπηση δεν είναι διαθέσιμη — αναμονή για την κατάσταση του Home Assistant.",
    "hold {seconds}s before activating": "αναμονή {seconds} δλ. πριν την ενεργοποίηση",
    "No entity resolved from the rule": "Δεν προέκυψε οντότητα από τον κανόνα",
    "numeric: {value}": "αριθμητικό: {value}",
    "rule matches": "ο κανόνας ισχύει",
    "rule does not match": "ο κανόνας δεν ισχύει",
    "Plain (large, no background)": "Απλό (μεγάλο, χωρίς φόντο)",
    "Boxed (square, primary color)": "Με πλαίσιο (τετράγωνο, βασικό χρώμα)",
    "Follow Home Assistant ({unit})": "Ακολούθηση του Home Assistant ({unit})",
    "Celsius (°C)": "Κελσίου (°C)",
    "Fahrenheit (°F)": "Φαρενάιτ (°F)",
    "A number (average, sum, …)": "Ένας αριθμός (μέσος όρος, άθροισμα, …)",
    "A count of entities matching a condition": "Πλήθος οντοτήτων που πληρούν μια συνθήκη",
    "Is on / open / active": "Είναι ενεργό / ανοιχτό / σε λειτουργία",
    "Is off / closed / inactive": "Είναι ανενεργό / κλειστό / εκτός λειτουργίας",
    "Equals": "Ίσο με",
    "Not equals": "Διαφορετικό από",
    "Is one of": "Είναι ένα από",
    "Is not one of": "Δεν είναι ένα από",
    "Contains": "Περιέχει",
    "Greater than": "Μεγαλύτερο από",
    "Greater or equal": "Μεγαλύτερο ή ίσο",
    "Less than": "Μικρότερο από",
    "Less or equal": "Μικρότερο ή ίσο",
    "Average": "Μέσος όρος",
    "Sum": "Άθροισμα",
    "Minimum": "Ελάχιστο",
    "Maximum": "Μέγιστο",
    "First entity": "Πρώτη οντότητα",
    "Reset to defaults": "Επαναφορά προεπιλογών",
    "Text": "Κείμενο",
    "Number": "Αριθμός",
    "Time of day": "Ώρα της ημέρας",
    "Group: all of (AND)": "Ομάδα: όλα (AND)",
    "Group: any of (OR)": "Ομάδα: οποιοδήποτε (OR)",
    "Group: NOT": "Ομάδα: NOT",
    "Any entity matches": "Οποιαδήποτε οντότητα πληροί",
    "All entities match": "Όλες οι οντότητες πληρούν",
    "No entity matches": "Καμία οντότητα δεν πληροί",
    "Is one of (comma-sep)": "Είναι ένα από (χωρισμένα με κόμμα)",
    "Is not one of (comma-sep)": "Δεν είναι ένα από (χωρισμένα με κόμμα)",
    "Matches regex": "Ταιριάζει με regex",
    "Is truthy (on / open / …)": "Είναι αληθές (ενεργό / ανοιχτό / …)",
    "Is falsy (off / closed / …)": "Είναι ψευδές (ανενεργό / κλειστό / …)",
    "Sum of all": "Άθροισμα όλων",
    "Average of all": "Μέσος όρος όλων",
    "Count": "Πλήθος",
    "(default)": "(προεπιλογή)",
    "Hide when inactive": "Απόκρυψη όταν είναι ανενεργό",
    "Dim when inactive": "Αμυδρό όταν είναι ανενεργό",
    "Always show": "Εμφάνιση πάντα",
    "None": "Κανένα",
    "Pulse": "Παλμός",
    "Spin": "Περιστροφή",
    "Blink": "Αναλαμπή",
    "Bounce": "Αναπήδηση",
    "Shake": "Τράνταγμα",
    "None: the card's tap action is used.": "Κανένα: χρησιμοποιείται η ενέργεια πατήματος της κάρτας.",
    "None: the card's hold action is used.": "Κανένα: χρησιμοποιείται η ενέργεια παρατεταμένου πατήματος της κάρτας.",
    "None: the card's double tap action is used.": "Κανένα: χρησιμοποιείται η ενέργεια διπλού πατήματος της κάρτας.",
    "Select an area to see available chip types.": "Επιλέξτε έναν χώρο για να δείτε τους διαθέσιμους τύπους chip.",
    "Custom chip": "Προσαρμοσμένο chip",
    "Threshold colors": "Χρώματα ορίων",
    "Rows are out of order": "Οι γραμμές δεν είναι ταξινομημένες",
    "Sort by value": "Ταξινόμηση κατά τιμή",
    "Add row": "Προσθήκη γραμμής",
    "Remove threshold": "Αφαίρεση ορίου",
    "Add all entities": "Προσθήκη όλων των οντοτήτων",
    "Move up": "Μετακίνηση προς τα πάνω",
    "Move down": "Μετακίνηση προς τα κάτω",
    "Remove chip": "Αφαίρεση chip",
    "Tap action": "Ενέργεια πατήματος",
    "Hold action": "Ενέργεια παρατεταμένου πατήματος",
    "Double tap action": "Ενέργεια διπλού πατήματος",
    "Indicator {number}": "Ένδειξη {number}",
    "When (trigger)": "Όταν (ενεργοποιητής)",
    "Condition {number}": "Συνθήκη {number}",
    "Override {number}": "Παράκαμψη {number}",
    "Remove override": "Αφαίρεση παράκαμψης",
    "Condition": "Συνθήκη",
    "Display overrides (leave empty to use defaults)": "Παρακάμψεις εμφάνισης (αφήστε κενό για τις προεπιλογές)",
    "Color override": "Παράκαμψη χρώματος",
    "Badge color override": "Παράκαμψη χρώματος σήματος",
    "No extra conditions": "Καμία πρόσθετη συνθήκη",
    "Remove indicator": "Αφαίρεση ένδειξης",
    "When": "Όταν",
    "The primary trigger — the indicator shows when this rule is true.": "Ο κύριος ενεργοποιητής — η ένδειξη εμφανίζεται όταν ισχύει αυτός ο κανόνας.",
    "And if (optional)": "Και εφόσον (προαιρετικό)",
    "Add condition": "Προσθήκη συνθήκης",
    "Every extra condition must also be true for the indicator to show.": "Κάθε πρόσθετη συνθήκη πρέπει επίσης να ισχύει για να εμφανιστεί η ένδειξη.",
    "Display (defaults)": "Εμφάνιση (προεπιλογές)",
    "Base color": "Βασικό χρώμα",
    "Conditional display (optional)": "Εμφάνιση υπό συνθήκη (προαιρετικό)",
    "Add override": "Προσθήκη παράκαμψης",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Παρακάμψτε οποιαδήποτε ιδιότητα εμφάνισης όταν πληρείται μια συνθήκη. Υπερισχύει η πρώτη που ταιριάζει. Τα κενά πεδία παίρνουν τις προεπιλογές παραπάνω.",
    "Remove": "Αφαίρεση",
    "Nested group — edit child rules via YAML for now.": "Εμφωλευμένη ομάδα — προς το παρόν επεξεργαστείτε τους υποκανόνες μέσω YAML.",
    "Rule": "Κανόνας",
    "Remove area": "Αφαίρεση χώρου",
    "Add area": "Προσθήκη χώρου",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "Η κάρτα χρησιμοποιεί αυτόματα το εικονίδιο του πρώτου χώρου και ενώνει όλα τα ονόματα χώρων με «+». Μπορείτε να παρακάμψετε και τα δύο από τη Σύνθετη διαμόρφωση.",
    "Choose an area first. The remaining settings will appear after selection.": "Επιλέξτε πρώτα έναν χώρο. Οι υπόλοιπες ρυθμίσεις θα εμφανιστούν μετά την επιλογή.",
    "Loading the Home Assistant area registry…": "Φόρτωση του μητρώου χώρων του Home Assistant…",
    "Card actions": "Ενέργειες κάρτας",
    "Tap, hold & double tap actions for the whole card": "Ενέργειες πατήματος, παρατεταμένου πατήματος και διπλού πατήματος για ολόκληρη την κάρτα",
    "Advanced styling": "Σύνθετη διαμόρφωση",
    "Customize sizes, colors and spacing": "Προσαρμογή μεγεθών, χρωμάτων και αποστάσεων",
    "Leave a value empty to use the built-in default.": "Αφήστε μια τιμή κενή για να χρησιμοποιηθεί η ενσωματωμένη προεπιλογή.",
    "Title color": "Χρώμα τίτλου",
    "Icon color": "Χρώμα εικονιδίου",
    "Chips": "Chip",
    "Activity indicators": "Ενδείξεις δραστηριότητας",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "Η σειρά των chip καθορίζει τη σειρά εμφάνισης στην κάρτα. Κάθε τύπος chip μπορεί να προστεθεί μία φορά.",
    "Activity Indicators": "Ενδείξεις δραστηριότητας",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Επιλέξτε μια οντότητα για να την προσθέσετε ως ένδειξη δραστηριότητας. Ο επεξεργαστής εντοπίζει αυτόματα έναν ρόλο, τον οποίο μπορείτε να προσαρμόσετε αργότερα.",
    "Click again to reset": "Πατήστε ξανά για επαναφορά",
    "{count} entity": { one: "{count} οντότητα", other: "{count} οντότητες" },
    "{count} extra condition": { one: "{count} πρόσθετη συνθήκη", other: "{count} πρόσθετες συνθήκες" },
  },
  ca: {
    "Lights": "Llums",
    "Temperature": "Temperatura",
    "Humidity": "Humitat",
    "Music": "Música",
    "Lux": "Lux",
    "Custom": "Personalitzat",
    "Area": "Àrea",
    "Title text": "Text del títol",
    "Icon override": "Icona alternativa",
    "Icon style": "Estil de la icona",
    "Entities": "Entitats",
    "Hide when zero/inactive": "Amaga quan és zero o inactiu",
    "Use actual light colors": "Utilitza els colors reals de les llums",
    "Temperature unit": "Unitat de temperatura",
    "Active color": "Color actiu",
    "Entity": "Entitat",
    "Select an entity to add": "Selecciona una entitat per afegir",
    "Show all entities": "Mostra totes les entitats",
    "Entity (optional, default: the first entity)": "Entitat (opcional, per defecte: la primera entitat)",
    "Show": "Mostra",
    "Count entities whose value": "Compta les entitats amb el valor",
    "Value": "Valor",
    "Unit (optional)": "Unitat (opcional)",
    "Decimals": "Decimals",
    "Role": "Rol",
    "Color": "Color",
    "Fast spin (seconds)": "Gir ràpid (segons)",
    "Slow spin (seconds)": "Gir lent (segons)",
    "Action": "Acció",
    "Navigation path": "Ruta de navegació",
    "URL": "URL",
    "Service": "Servei",
    "Service data": "Dades del servei",
    "Min active value": "Valor mínim actiu",
    "Show title": "Mostra el títol",
    "Show icon": "Mostra la icona",
    "Title size (px)": "Mida del títol (px)",
    "Icon size (px)": "Mida de la icona (px)",
    "Chips top margin (px)": "Marge superior dels xips (px)",
    "Chips gap (px)": "Espai entre xips (px)",
    "Chip padding top (px)": "Farciment superior del xip (px)",
    "Chip padding right (px)": "Farciment dret del xip (px)",
    "Chip padding bottom (px)": "Farciment inferior del xip (px)",
    "Chip padding left (px)": "Farciment esquerre del xip (px)",
    "Chip min width (px)": "Amplada mínima del xip (px)",
    "Chip radius (px)": "Radi del xip (px)",
    "Chip inner gap (px)": "Espai intern del xip (px)",
    "Chip icon (px)": "Icona del xip (px)",
    "Chip text (px)": "Text del xip (px)",
    "Indicator gap (px)": "Espai entre indicadors (px)",
    "Indicator size (px)": "Mida de l'indicador (px)",
    "Indicator radius (px)": "Radi de l'indicador (px)",
    "Indicator icon (px)": "Icona de l'indicador (px)",
    "Name (optional)": "Nom (opcional)",
    "Must hold for (seconds)": "S'ha de mantenir durant (segons)",
    "Value type": "Tipus de valor",
    "Attribute (optional)": "Atribut (opcional)",
    "Aggregation": "Agregació",
    "Operator": "Operador",
    "After (HH:MM)": "Després de (HH:MM)",
    "Before (HH:MM)": "Abans de (HH:MM)",
    "When inactive": "Quan és inactiu",
    "Dim opacity (0–1)": "Opacitat atenuada (0–1)",
    "Animation": "Animació",
    "Animation speed (x)": "Velocitat de l'animació (x)",
    "Tooltip (supports {{state}}, {{value}}, {{attr.X}})": "Informació emergent (admet {{state}}, {{value}}, {{attr.X}})",
    "Badge text (supports {{state}}, {{value}}, {{attr.X}})": "Text de la insígnia (admet {{state}}, {{value}}, {{attr.X}})",
    "Badge color": "Color de la insígnia",
    "Loading area registry…": "S'està carregant el registre d'àrees…",
    "No visible chips configured for this area.": "No hi ha cap xip visible configurat per a aquesta àrea.",
    "Living Room": "Sala d'estar",
    "Movement": "Moviment",
    "Door": "Porta",
    "Preview": "Previsualització",
    "Preview unavailable": "Previsualització no disponible",
    "Active": "Actiu",
    "Hidden": "Amagat",
    "Dim": "Atenuat",
    "Inactive": "Inactiu",
    "Preview unavailable — waiting for Home Assistant state.": "Previsualització no disponible: s'està esperant l'estat de Home Assistant.",
    "hold {seconds}s before activating": "mantén {seconds} s abans d'activar-se",
    "No entity resolved from the rule": "Cap entitat resolta a partir de la regla",
    "numeric: {value}": "numèric: {value}",
    "rule matches": "la regla es compleix",
    "rule does not match": "la regla no es compleix",
    "Plain (large, no background)": "Simple (gran, sense fons)",
    "Boxed (square, primary color)": "Emmarcat (quadrat, color primari)",
    "Follow Home Assistant ({unit})": "Segueix Home Assistant ({unit})",
    "Celsius (°C)": "Celsius (°C)",
    "Fahrenheit (°F)": "Fahrenheit (°F)",
    "A number (average, sum, …)": "Un nombre (mitjana, suma, …)",
    "A count of entities matching a condition": "Un recompte d'entitats que compleixen una condició",
    "Is on / open / active": "Està encès / obert / actiu",
    "Is off / closed / inactive": "Està apagat / tancat / inactiu",
    "Equals": "És igual a",
    "Not equals": "No és igual a",
    "Is one of": "És un dels següents",
    "Is not one of": "No és un dels següents",
    "Contains": "Conté",
    "Greater than": "Més gran que",
    "Greater or equal": "Més gran o igual que",
    "Less than": "Més petit que",
    "Less or equal": "Més petit o igual que",
    "Average": "Mitjana",
    "Sum": "Suma",
    "Minimum": "Mínim",
    "Maximum": "Màxim",
    "First entity": "Primera entitat",
    "Reset to defaults": "Restableix els valors per defecte",
    "Text": "Text",
    "Number": "Nombre",
    "Time of day": "Hora del dia",
    "Group: all of (AND)": "Grup: tots els següents (I)",
    "Group: any of (OR)": "Grup: qualsevol dels següents (O)",
    "Group: NOT": "Grup: NO",
    "Any entity matches": "Qualsevol entitat compleix",
    "All entities match": "Totes les entitats compleixen",
    "No entity matches": "Cap entitat compleix",
    "Is one of (comma-sep)": "És un dels següents (separats per comes)",
    "Is not one of (comma-sep)": "No és un dels següents (separats per comes)",
    "Matches regex": "Coincideix amb l'expressió regular",
    "Is truthy (on / open / …)": "És cert (encès / obert / …)",
    "Is falsy (off / closed / …)": "És fals (apagat / tancat / …)",
    "Sum of all": "Suma de totes",
    "Average of all": "Mitjana de totes",
    "Count": "Recompte",
    "(default)": "(per defecte)",
    "Hide when inactive": "Amaga quan és inactiu",
    "Dim when inactive": "Atenua quan és inactiu",
    "Always show": "Mostra sempre",
    "None": "Cap",
    "Pulse": "Pulsació",
    "Spin": "Gir",
    "Blink": "Parpelleig",
    "Bounce": "Rebot",
    "Shake": "Sacseig",
    "None: the card's tap action is used.": "Cap: s'utilitza l'acció en tocar de la targeta.",
    "None: the card's hold action is used.": "Cap: s'utilitza l'acció en mantenir premut de la targeta.",
    "None: the card's double tap action is used.": "Cap: s'utilitza l'acció en tocar dues vegades de la targeta.",
    "Select an area to see available chip types.": "Selecciona una àrea per veure els tipus de xip disponibles.",
    "Custom chip": "Xip personalitzat",
    "Threshold colors": "Colors per llindar",
    "Rows are out of order": "Les files estan desordenades",
    "Sort by value": "Ordena per valor",
    "Add row": "Afegeix una fila",
    "Remove threshold": "Elimina el llindar",
    "Add all entities": "Afegeix totes les entitats",
    "Move up": "Mou amunt",
    "Move down": "Mou avall",
    "Remove chip": "Elimina el xip",
    "Tap action": "Acció en tocar",
    "Hold action": "Acció en mantenir premut",
    "Double tap action": "Acció en tocar dues vegades",
    "Indicator {number}": "Indicador {number}",
    "When (trigger)": "Quan (activador)",
    "Condition {number}": "Condició {number}",
    "Override {number}": "Substitució {number}",
    "Remove override": "Elimina la substitució",
    "Condition": "Condició",
    "Display overrides (leave empty to use defaults)": "Substitucions de visualització (deixa-ho buit per utilitzar els valors per defecte)",
    "Color override": "Color alternatiu",
    "Badge color override": "Color alternatiu de la insígnia",
    "No extra conditions": "Cap condició addicional",
    "Remove indicator": "Elimina l'indicador",
    "When": "Quan",
    "The primary trigger — the indicator shows when this rule is true.": "L'activador principal: l'indicador es mostra quan aquesta regla es compleix.",
    "And if (optional)": "I si (opcional)",
    "Add condition": "Afegeix una condició",
    "Every extra condition must also be true for the indicator to show.": "Totes les condicions addicionals també s'han de complir perquè es mostri l'indicador.",
    "Display (defaults)": "Visualització (valors per defecte)",
    "Base color": "Color base",
    "Conditional display (optional)": "Visualització condicional (opcional)",
    "Add override": "Afegeix una substitució",
    "Override any display property when a condition matches. First match wins. Empty fields fall back to the defaults above.": "Substitueix qualsevol propietat de visualització quan es compleixi una condició. Preval la primera que es compleixi. Els camps buits utilitzen els valors per defecte de dalt.",
    "Remove": "Elimina",
    "Nested group — edit child rules via YAML for now.": "Grup imbricat: de moment, edita'n les regles filles amb YAML.",
    "Rule": "Regla",
    "Remove area": "Elimina l'àrea",
    "Add area": "Afegeix una àrea",
    "The card automatically uses the first area icon and joins all area names with “+”. Override either via Advanced styling.": "La targeta utilitza automàticament la icona de la primera àrea i uneix tots els noms d'àrea amb «+». Pots canviar qualsevol dels dos a Estil avançat.",
    "Choose an area first. The remaining settings will appear after selection.": "Tria primer una àrea. La resta d'opcions apareixeran després de la selecció.",
    "Loading the Home Assistant area registry…": "S'està carregant el registre d'àrees de Home Assistant…",
    "Card actions": "Accions de la targeta",
    "Tap, hold & double tap actions for the whole card": "Accions en tocar, en mantenir premut i en tocar dues vegades per a tota la targeta",
    "Advanced styling": "Estil avançat",
    "Customize sizes, colors and spacing": "Personalitza mides, colors i espaiat",
    "Leave a value empty to use the built-in default.": "Deixa un valor buit per utilitzar el valor per defecte.",
    "Title color": "Color del títol",
    "Icon color": "Color de la icona",
    "Chips": "Xips",
    "Activity indicators": "Indicadors d'activitat",
    "Chip order controls the visual order on the card. Each chip type can be added once.": "L'ordre dels xips determina l'ordre visual a la targeta. Cada tipus de xip només es pot afegir una vegada.",
    "Activity Indicators": "Indicadors d'activitat",
    "Pick an entity to add it as an activity indicator. The editor auto-detects a role, which you can adjust afterward.": "Tria una entitat per afegir-la com a indicador d'activitat. L'editor detecta un rol automàticament, que després pots ajustar.",
    "Click again to reset": "Torna a fer clic per restablir",
    "{count} entity": { one: "{count} entitat", many: "{count} entitats", other: "{count} entitats" },
    "{count} extra condition": { one: "{count} condició addicional", many: "{count} condicions addicionals", other: "{count} condicions addicionals" },
  },
};
// <translations-end>

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, AdvancedAreaCard);
}
if (!customElements.get("advanced-area-card-editor")) {
  customElements.define("advanced-area-card-editor", AdvancedAreaCardEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === CARD_TYPE)) {
  window.customCards.push({
    type: CARD_TYPE,
    name: "Advanced Area",
    description: "Area summary card with chips, thresholds, and activity indicators.",
    preview: true,
    documentationURL: "https://github.com/riaan/advanced-area-card",
  });
}

console.info(`%c ADVANCED-AREA-CARD %c ${VERSION} `, "color: white; background: #1f6b8f; font-weight: 700;", "color: #1f6b8f; background: white; font-weight: 700;");
