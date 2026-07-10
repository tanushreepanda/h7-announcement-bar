import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE_PATH = path.join(__dirname, "../data/announcement-settings.json");

const DEFAULT_SETTINGS = {
  displayType: "marquee",
  backgroundColor: "#0f766e",
  textColor: "#ffffff",
  items: [
    {
      id: "announcement-1",
      text: "Welcome to our store",
      url: "",
    },
  ],
};

async function readSettings() {
  try {
    const fileContents = await fs.readFile(SETTINGS_FILE_PATH, "utf8");
    const settings = JSON.parse(fileContents);

    return {
      displayType: settings.displayType || DEFAULT_SETTINGS.displayType,
      backgroundColor: settings.backgroundColor || DEFAULT_SETTINGS.backgroundColor,
      textColor: settings.textColor || DEFAULT_SETTINGS.textColor,
      items: Array.isArray(settings.items) && settings.items.length > 0
        ? settings.items
        : DEFAULT_SETTINGS.items,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const loader = async () => {
  const settings = await readSettings();
  return new Response(JSON.stringify(settings), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
};
