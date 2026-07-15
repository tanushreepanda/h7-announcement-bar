import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE_PATH = path.join(__dirname, "../data/announcement-settings.json");

function createAnnouncementId() {
  return `announcement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_ITEM = {
  id: createAnnouncementId(),
  text: "Welcome to our store",
  url: "",
};

const DEFAULT_GROUP = {
  id: createAnnouncementId(),
  template: "all",
  displayType: "marquee",
  backgroundColor: "#0f766e",
  textColor: "#ffffff",
  items: [DEFAULT_ITEM],
};

const DEFAULT_SETTINGS = {
  displayType: "marquee",
  backgroundColor: "#0f766e",
  textColor: "#ffffff",
  items: [DEFAULT_ITEM],
  groups: [DEFAULT_GROUP],
};

function normalizeItem(item) {
  return {
    id: item?.id || createAnnouncementId(),
    text: item?.text || "",
    url: item?.url || "",
  };
}

function normalizeGroup(group, fallbackGroup = DEFAULT_GROUP) {
  const items = Array.isArray(group?.items) && group.items.length > 0
    ? group.items.map((item) => normalizeItem(item))
    : (fallbackGroup?.items || DEFAULT_GROUP.items).map((item) => normalizeItem(item));

  return {
    id: group?.id || createAnnouncementId(),
    template: group?.template || fallbackGroup?.template || "all",
    displayType: group?.displayType || fallbackGroup?.displayType || DEFAULT_GROUP.displayType,
    backgroundColor: group?.backgroundColor || fallbackGroup?.backgroundColor || DEFAULT_GROUP.backgroundColor,
    textColor: group?.textColor || fallbackGroup?.textColor || DEFAULT_GROUP.textColor,
    items,
  };
}

function normalizeSettings(settings) {
  const value = settings || {};
  const fallbackGroup = normalizeGroup(DEFAULT_GROUP);
  const groups = Array.isArray(value.groups) && value.groups.length > 0
    ? value.groups.map((group) => normalizeGroup(group, fallbackGroup))
    : [normalizeGroup(value, fallbackGroup)];

  const firstGroup = groups[0] || fallbackGroup;

  return {
    displayType: value.displayType || firstGroup.displayType || DEFAULT_SETTINGS.displayType,
    backgroundColor: value.backgroundColor || firstGroup.backgroundColor || DEFAULT_SETTINGS.backgroundColor,
    textColor: value.textColor || firstGroup.textColor || DEFAULT_SETTINGS.textColor,
    items: Array.isArray(value.items) && value.items.length > 0
      ? value.items.map((item) => normalizeItem(item))
      : firstGroup.items,
    groups,
  };
}

async function readSettings() {
  try {
    const fileContents = await fs.readFile(SETTINGS_FILE_PATH, "utf8");
    const parsed = JSON.parse(fileContents);
    return normalizeSettings(parsed);
  } catch {
    return normalizeSettings(DEFAULT_SETTINGS);
  }
}

function normalizeTemplateName(value) {
  return String(value || "").trim().toLowerCase();
}

function getCandidateTemplateNames(pathname) {
  const normalizedPath = String(pathname || "").trim();
  if (!normalizedPath || normalizedPath === "/") {
    return ["home", "all", "*"];
  }

  const withoutSlash = normalizedPath.replace(/^\/+|\/+$/g, "");
  const segments = withoutSlash.split("/").filter(Boolean);
  const names = [];

  if (segments[0] === "products") {
    names.push("product");
  } else if (segments[0] === "collections") {
    names.push("collection");
  } else if (segments[0] === "pages") {
    names.push("page");
  } else if (segments[0] === "cart") {
    names.push("cart");
  }

  if (segments.length > 0) {
    names.push(segments[0]);
  }
  if (segments.length > 1) {
    names.push(segments[segments.length - 1]);
  }

  names.push("all", "*");
  return Array.from(new Set(names.filter(Boolean)));
}

function selectGroupForRequest(settings, { path, template, suffix }) {
  const groups = Array.isArray(settings?.groups) ? settings.groups : [];
  if (groups.length === 0) {
    return normalizeGroup(settings || DEFAULT_SETTINGS);
  }

  const requestedTemplate = normalizeTemplateName(template);
  const requestedSuffix = normalizeTemplateName(suffix);
  const candidates = [];

  if (requestedSuffix) {
    candidates.push(requestedSuffix);
  }

  if (requestedTemplate) {
    candidates.push(requestedTemplate);
  }

  if (requestedTemplate && requestedSuffix) {
    candidates.push(`${requestedTemplate}.${requestedSuffix}`);
  }

  const pathCandidates = getCandidateTemplateNames(path);
  for (const candidate of pathCandidates) {
    if (!candidates.includes(candidate)) {
      candidates.push(candidate);
    }
  }

  for (const candidate of candidates) {
    const exactMatch = groups.find((group) => normalizeTemplateName(group.template) === candidate);
    if (exactMatch) {
      return exactMatch;
    }
  }

  return groups.find((group) => ["all", "*", ""].includes(normalizeTemplateName(group.template))) || groups[0] || normalizeGroup(DEFAULT_SETTINGS);
}

export const loader = async ({ request }) => {
  const settings = await readSettings();
  const url = new URL(request.url);
  const matchedGroup = selectGroupForRequest(settings, {
    path: url.searchParams.get("path") || "",
    template: url.searchParams.get("template") || "",
    suffix: url.searchParams.get("suffix") || "",
  });

  return new Response(JSON.stringify({
    displayType: matchedGroup.displayType || settings.displayType,
    backgroundColor: matchedGroup.backgroundColor || settings.backgroundColor,
    textColor: matchedGroup.textColor || settings.textColor,
    items: matchedGroup.items || settings.items,
    template: matchedGroup.template || "all",
  }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
};
