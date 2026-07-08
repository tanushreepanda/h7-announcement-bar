import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE_PATH = path.join(__dirname, "../data/announcement-settings.json");

const DEFAULT_TITLE = "Welcome to our store";
const DEFAULT_BACKGROUND_COLOR = "#0f766e";
const DEFAULT_TEXT_COLOR = "#ffffff";

async function readSettings() {
  try {
    const fileContents = await fs.readFile(SETTINGS_FILE_PATH, "utf8");
    const settings = JSON.parse(fileContents);

    return {
      title: settings.title || DEFAULT_TITLE,
      backgroundColor: settings.backgroundColor || DEFAULT_BACKGROUND_COLOR,
      textColor: settings.textColor || DEFAULT_TEXT_COLOR,
    };
  } catch {
    return {
      title: DEFAULT_TITLE,
      backgroundColor: DEFAULT_BACKGROUND_COLOR,
      textColor: DEFAULT_TEXT_COLOR,
    };
  }
}

async function writeSettings(settings) {
  await fs.writeFile(SETTINGS_FILE_PATH, JSON.stringify(settings, null, 2), "utf8");
}

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return await readSettings();
};

export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const title = formData.get("title")?.toString() || DEFAULT_TITLE;
  const backgroundColor = formData.get("backgroundColor")?.toString() || DEFAULT_BACKGROUND_COLOR;
  const textColor = formData.get("textColor")?.toString() || DEFAULT_TEXT_COLOR;

  await writeSettings({ title, backgroundColor, textColor });

  return new Response(JSON.stringify({
    saved: true,
    errors: [],
    title,
    backgroundColor,
    textColor,
  }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
    },
  });
};

export default function AdditionalPage() {
  const loaderData = useLoaderData();
  const fetcher = useFetcher();
  const actionData = fetcher.data || {};

  const [title, setTitle] = useState(loaderData.title);
  const [backgroundColor, setBackgroundColor] = useState(loaderData.backgroundColor);
  const [textColor, setTextColor] = useState(loaderData.textColor);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (actionData.title) {
      setTitle(actionData.title);
    }
    if (actionData.backgroundColor) {
      setBackgroundColor(actionData.backgroundColor);
    }
    if (actionData.textColor) {
      setTextColor(actionData.textColor);
    }
    setSaved(Boolean(actionData.saved));
  }, [actionData.title, actionData.backgroundColor, actionData.textColor, actionData.saved]);

  const errors = actionData.errors || [];

  return (
    <s-page heading="Announcement bar settings">
      <s-section heading="Configure your announcement bar">
        <fetcher.Form method="post">
          <div style={{ display: "grid", gap: "12px", maxWidth: "480px" }}>
            <label style={{ display: "grid", gap: "6px" }}>
              <span>Announcement title</span>
              <input
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Type your announcement"
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
              />
            </label>

            <label style={{ display: "grid", gap: "6px" }}>
              <span>Background color</span>
              <input
                name="backgroundColor"
                type="color"
                value={backgroundColor}
                onChange={(event) => setBackgroundColor(event.target.value)}
              />
            </label>

            <label style={{ display: "grid", gap: "6px" }}>
              <span>Text color</span>
              <input
                name="textColor"
                type="color"
                value={textColor}
                onChange={(event) => setTextColor(event.target.value)}
              />
            </label>

            <button
              type="submit"
              style={{
                padding: "10px 14px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: "#008060",
                color: "#ffffff",
                cursor: "pointer",
                width: "fit-content",
              }}
            >
              Save settings
            </button>

            {errors.length > 0 ? (
              <ul style={{ color: "#c00", margin: 0, paddingLeft: "16px" }}>
                {errors.map((error, index) => (
                  <li key={index}>{error.message}</li>
                ))}
              </ul>
            ) : saved ? (
              <p>Settings saved successfully.</p>
            ) : null}
          </div>
        </fetcher.Form>
      </s-section>

      <s-section heading="Live preview">
        <div
          style={{
            padding: "14px 16px",
            borderRadius: "8px",
            backgroundColor,
            color: textColor,
            fontWeight: 600,
            maxWidth: "480px",
            textAlign: "center",
          }}
        >
          {title || "Your announcement appears here"}
        </div>
        <p style={{ marginTop: "10px" }}>
          Add the app block to your theme under App embeds and it will show the
          announcement bar with the same styling.
        </p>
      </s-section>
    </s-page>
  );
}
