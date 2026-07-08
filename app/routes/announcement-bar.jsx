import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE_PATH = path.join(__dirname, "../data/announcement-settings.json");

async function readSettings() {
  try {
    const fileContents = await fs.readFile(SETTINGS_FILE_PATH, "utf8");
    return JSON.parse(fileContents);
  } catch {
    return {
      title: "Welcome to our store",
      backgroundColor: "#0f766e",
      textColor: "#ffffff",
    };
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
