import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";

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
      items: Array.isArray(settings.items) && settings.items.length > 0 ? settings.items : DEFAULT_SETTINGS.items,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

async function writeSettings(settings) {
  await fs.writeFile(SETTINGS_FILE_PATH, JSON.stringify(settings, null, 2), "utf8");
}

function createAnnouncementId() {
  return `announcement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return await readSettings();
};

export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  const settingsValue = formData.get("settings")?.toString();

  let settings = DEFAULT_SETTINGS;
  try {
    if (settingsValue) {
      const parsed = JSON.parse(settingsValue);
      settings = {
        displayType: parsed.displayType || DEFAULT_SETTINGS.displayType,
        backgroundColor: parsed.backgroundColor || DEFAULT_SETTINGS.backgroundColor,
        textColor: parsed.textColor || DEFAULT_SETTINGS.textColor,
        items: Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : DEFAULT_SETTINGS.items,
      };
    }
  } catch {
    settings = DEFAULT_SETTINGS;
  }

  await writeSettings(settings);

  return new Response(JSON.stringify({
    saved: true,
    errors: [],
    ...settings,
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

  const [displayType, setDisplayType] = useState(loaderData.displayType);
  const [backgroundColor, setBackgroundColor] = useState(loaderData.backgroundColor);
  const [textColor, setTextColor] = useState(loaderData.textColor);
  const [items, setItems] = useState(loaderData.items);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (actionData.displayType) {
      setDisplayType(actionData.displayType);
    }
    if (actionData.backgroundColor) {
      setBackgroundColor(actionData.backgroundColor);
    }
    if (actionData.textColor) {
      setTextColor(actionData.textColor);
    }
    if (Array.isArray(actionData.items)) {
      setItems(actionData.items);
    }
    setSaved(Boolean(actionData.saved));
  }, [actionData.displayType, actionData.backgroundColor, actionData.textColor, actionData.items, actionData.saved]);

  const errors = actionData.errors || [];

  const updateItem = (id, field, value) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const deleteItem = (id) => {
    setItems((currentItems) => currentItems.filter((item) => item.id !== id));
  };

  const moveItem = (index, direction) => {
    setItems((currentItems) => {
      const nextIndex = index + direction;
      if (nextIndex < 0 || nextIndex >= currentItems.length) {
        return currentItems;
      }
      const updated = [...currentItems];
      const [movedItem] = updated.splice(index, 1);
      updated.splice(nextIndex, 0, movedItem);
      return updated;
    });
  };

  const addItem = () => {
    setItems((currentItems) => [
      ...currentItems,
      { id: createAnnouncementId(), text: "", url: "" },
    ]);
  };

  const settingsPayload = JSON.stringify({
    displayType,
    backgroundColor,
    textColor,
    items,
  });

  return (
    <s-page heading="Announcement bar settings">
      <s-section heading="Configure your announcement bars">
        <fetcher.Form method="post">
          <input type="hidden" name="settings" value={settingsPayload} />
          <div style={{ display: "grid", gap: "16px", maxWidth: "680px" }}>
            <div style={{ display: "grid", gap: "12px" }}>
              <label style={{ display: "grid", gap: "6px" }}>
                <span>Display type</span>
                <select
                  name="displayType"
                  value={displayType}
                  onChange={(event) => setDisplayType(event.target.value)}
                  style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                >
                  <option value="marquee">Marquee</option>
                  <option value="slider">Slider</option>
                </select>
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
            </div>

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ margin: 0 }}>Announcements</h3>
                <button
                  type="button"
                  onClick={addItem}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: "#008060",
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  Add announcement
                </button>
              </div>

              {items.map((item, index) => (
                <div
                  key={item.id}
                  style={{
                    display: "grid",
                    gap: "10px",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    background: "#ffffff",
                  }}
                >
                  <div style={{ display: "grid", gap: "6px" }}>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span>Announcement text</span>
                      <input
                        value={item.text}
                        onChange={(event) => updateItem(item.id, "text", event.target.value)}
                        placeholder="Announcement text"
                        style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                      />
                    </label>

                    <label style={{ display: "grid", gap: "6px" }}>
                      <span>Optional URL</span>
                      <input
                        value={item.url}
                        onChange={(event) => updateItem(item.id, "url", event.target.value)}
                        placeholder="https://example.com"
                        style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                      />
                    </label>
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #c9cdd4",
                        backgroundColor: index === 0 ? "#f3f4f6" : "#ffffff",
                        cursor: index === 0 ? "not-allowed" : "pointer",
                      }}
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === items.length - 1}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #c9cdd4",
                        backgroundColor: index === items.length - 1 ? "#f3f4f6" : "#ffffff",
                        cursor: index === items.length - 1 ? "not-allowed" : "pointer",
                      }}
                    >
                      Move down
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item.id)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: "#ef4444",
                        color: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              style={{
                padding: "12px 16px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: "#008060",
                color: "#ffffff",
                cursor: "pointer",
                width: "fit-content",
              }}
            >
              Save announcement settings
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
            maxWidth: "680px",
            minHeight: "64px",
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {items.length > 0 ? (
            displayType === "slider" ? (
              <div>{items[0].text || "Your announcement appears here"}</div>
            ) : (
              <div>{items.map((item) => item.text).join(" • ")}</div>
            )
          ) : (
            <div>No announcements configured yet.</div>
          )}
        </div>
        <p style={{ marginTop: "10px" }}>
          Add the app block to your theme under App embeds and it will render the
          announcements as a {displayType}.
        </p>
      </s-section>
    </s-page>
  );
}
