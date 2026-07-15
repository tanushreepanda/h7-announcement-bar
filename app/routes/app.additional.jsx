import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { useEffect, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SETTINGS_FILE_PATH = path.join(__dirname, "../data/announcement-settings.json");

function createAnnouncementId() {
  return `announcement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createGroup() {
  return {
    id: createAnnouncementId(),
    template: "all",
    displayType: "marquee",
    backgroundColor: "#0f766e",
    textColor: "#ffffff",
    items: [
      {
        id: createAnnouncementId(),
        text: "Welcome to our store",
        url: "",
      },
    ],
  };
}

function normalizeItem(item) {
  return {
    id: item?.id || createAnnouncementId(),
    text: item?.text || "",
    url: item?.url || "",
  };
}

function normalizeGroup(group) {
  return {
    id: group?.id || createAnnouncementId(),
    template: group?.template || "all",
    displayType: group?.displayType || "marquee",
    backgroundColor: group?.backgroundColor || "#0f766e",
    textColor: group?.textColor || "#ffffff",
    items: Array.isArray(group?.items) && group.items.length > 0
      ? group.items.map((item) => normalizeItem(item))
      : [{ id: createAnnouncementId(), text: "", url: "" }],
  };
}

async function readSettings() {
  try {
    const fileContents = await fs.readFile(SETTINGS_FILE_PATH, "utf8");
    const settings = JSON.parse(fileContents);
    const groups = Array.isArray(settings?.groups) && settings.groups.length > 0
      ? settings.groups.map((group) => normalizeGroup(group))
      : [normalizeGroup(settings)];

    return {
      displayType: settings.displayType || groups[0]?.displayType || "marquee",
      backgroundColor: settings.backgroundColor || groups[0]?.backgroundColor || "#0f766e",
      textColor: settings.textColor || groups[0]?.textColor || "#ffffff",
      items: Array.isArray(settings.items) && settings.items.length > 0
        ? settings.items.map((item) => normalizeItem(item))
        : groups[0]?.items || [],
      groups,
    };
  } catch {
    return {
      displayType: "marquee",
      backgroundColor: "#0f766e",
      textColor: "#ffffff",
      items: [{ id: createAnnouncementId(), text: "Welcome to our store", url: "" }],
      groups: [createGroup()],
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
  const settingsValue = formData.get("settings")?.toString();

  let settings = {
    displayType: "marquee",
    backgroundColor: "#0f766e",
    textColor: "#ffffff",
    items: [{ id: createAnnouncementId(), text: "Welcome to our store", url: "" }],
    groups: [createGroup()],
  };

  try {
    if (settingsValue) {
      const parsed = JSON.parse(settingsValue);
      settings = {
        displayType: parsed.displayType || "marquee",
        backgroundColor: parsed.backgroundColor || "#0f766e",
        textColor: parsed.textColor || "#ffffff",
        items: Array.isArray(parsed.items) && parsed.items.length > 0
          ? parsed.items.map((item) => normalizeItem(item))
          : [{ id: createAnnouncementId(), text: "", url: "" }],
        groups: Array.isArray(parsed.groups) && parsed.groups.length > 0
          ? parsed.groups.map((group) => normalizeGroup(group))
          : [createGroup()],
      };
    }
  } catch {
    settings = {
      displayType: "marquee",
      backgroundColor: "#0f766e",
      textColor: "#ffffff",
      items: [{ id: createAnnouncementId(), text: "Welcome to our store", url: "" }],
      groups: [createGroup()],
    };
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

  const [groups, setGroups] = useState(Array.isArray(loaderData.groups) && loaderData.groups.length > 0 ? loaderData.groups : [createGroup()]);
  const [activeGroupId, setActiveGroupId] = useState((Array.isArray(loaderData.groups) && loaderData.groups[0]?.id) || "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (Array.isArray(actionData.groups) && actionData.groups.length > 0) {
      setGroups(actionData.groups);
      setActiveGroupId(actionData.groups[0].id || activeGroupId);
    } else if (Array.isArray(loaderData.groups) && loaderData.groups.length > 0) {
      setGroups(loaderData.groups);
      setActiveGroupId(loaderData.groups[0].id || activeGroupId);
    }
    setSaved(Boolean(actionData.saved));
  }, [actionData.groups, actionData.saved, loaderData.groups]);

  const errors = actionData.errors || [];
  const activeGroup = groups.find((group) => group.id === activeGroupId) || groups[0] || createGroup();

  const updateGroup = (groupId, field, value) => {
    setGroups((currentGroups) =>
      currentGroups.map((group) =>
        group.id === groupId ? { ...group, [field]: value } : group,
      ),
    );
  };

  const updateItem = (groupId, itemId, field, value) => {
    setGroups((currentGroups) =>
      currentGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              items: group.items.map((item) =>
                item.id === itemId ? { ...item, [field]: value } : item,
              ),
            }
          : group,
      ),
    );
  };

  const deleteItem = (groupId, itemId) => {
    setGroups((currentGroups) =>
      currentGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              items: group.items.filter((item) => item.id !== itemId),
            }
          : group,
      ),
    );
  };

  const moveItem = (groupId, index, direction) => {
    setGroups((currentGroups) =>
      currentGroups.map((group) => {
        if (group.id !== groupId) {
          return group;
        }
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= group.items.length) {
          return group;
        }
        const updated = [...group.items];
        const [movedItem] = updated.splice(index, 1);
        updated.splice(nextIndex, 0, movedItem);
        return { ...group, items: updated };
      }),
    );
  };

  const addItem = (groupId) => {
    setGroups((currentGroups) =>
      currentGroups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              items: [...group.items, { id: createAnnouncementId(), text: "", url: "" }],
            }
          : group,
      ),
    );
  };

  const addGroup = () => {
    const nextGroup = createGroup();
    setGroups((currentGroups) => [...currentGroups, nextGroup]);
    setActiveGroupId(nextGroup.id);
  };

  const deleteGroup = (groupId) => {
    setGroups((currentGroups) => {
      const filtered = currentGroups.filter((group) => group.id !== groupId);
      if (filtered.length === 0) {
        return [createGroup()];
      }
      return filtered;
    });
    if (activeGroupId === groupId) {
      const remaining = groups.filter((group) => group.id !== groupId);
      setActiveGroupId(remaining[0]?.id || "");
    }
  };

  const settingsPayload = JSON.stringify({
    groups,
    displayType: activeGroup?.displayType || "marquee",
    backgroundColor: activeGroup?.backgroundColor || "#0f766e",
    textColor: activeGroup?.textColor || "#ffffff",
    items: activeGroup?.items || [],
  });

  return (
    <s-page heading="Announcement bar settings">
      <s-section heading="Configure announcement groups by page/template">
        <fetcher.Form method="post">
          <input type="hidden" name="settings" value={settingsPayload} />
          <div style={{ display: "grid", gap: "16px", maxWidth: "880px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>Page / template groups</h3>
              <button
                type="button"
                onClick={addGroup}
                style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#008060",
                  color: "#ffffff",
                  cursor: "pointer",
                }}
              >
                Add page group
              </button>
            </div>

            {groups.map((group, index) => (
              <div
                key={group.id}
                style={{
                  display: "grid",
                  gap: "12px",
                  padding: "14px",
                  borderRadius: "10px",
                  border: activeGroup?.id === group.id ? "2px solid #008060" : "1px solid #e2e8f0",
                  background: "#ffffff",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <strong>Group {index + 1}</strong>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => setActiveGroupId(group.id)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: "1px solid #c9cdd4",
                        backgroundColor: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      {activeGroup?.id === group.id ? "Editing" : "Edit"}
                    </button>
                    {groups.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => deleteGroup(group.id)}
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
                    ) : null}
                  </div>
                </div>

                {activeGroup?.id === group.id ? (
                  <div style={{ display: "grid", gap: "12px" }}>
                    <label style={{ display: "grid", gap: "6px" }}>
                      <span>Template / page name</span>
                      <input
                        value={group.template}
                        onChange={(event) => updateGroup(group.id, "template", event.target.value)}
                        placeholder="all, home, product, collection, about, contact"
                        style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                      />
                    </label>

                    <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                      <label style={{ display: "grid", gap: "6px" }}>
                        <span>Display type</span>
                        <select
                          value={group.displayType}
                          onChange={(event) => updateGroup(group.id, "displayType", event.target.value)}
                          style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                        >
                          <option value="marquee">Marquee</option>
                          <option value="slider">Slider</option>
                        </select>
                      </label>

                      <label style={{ display: "grid", gap: "6px" }}>
                        <span>Background color</span>
                        <input
                          type="color"
                          value={group.backgroundColor}
                          onChange={(event) => updateGroup(group.id, "backgroundColor", event.target.value)}
                        />
                      </label>

                      <label style={{ display: "grid", gap: "6px" }}>
                        <span>Text color</span>
                        <input
                          type="color"
                          value={group.textColor}
                          onChange={(event) => updateGroup(group.id, "textColor", event.target.value)}
                        />
                      </label>
                    </div>

                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <h4 style={{ margin: 0 }}>Announcements</h4>
                        <button
                          type="button"
                          onClick={() => addItem(group.id)}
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

                      {group.items.map((item, index) => (
                        <div
                          key={item.id}
                          style={{
                            display: "grid",
                            gap: "10px",
                            padding: "14px",
                            borderRadius: "10px",
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            marginTop: "10px",
                          }}
                        >
                          <div style={{ display: "grid", gap: "6px" }}>
                            <label style={{ display: "grid", gap: "6px" }}>
                              <span>Announcement text</span>
                              <input
                                value={item.text}
                                onChange={(event) => updateItem(group.id, item.id, "text", event.target.value)}
                                placeholder="Announcement text"
                                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                              />
                            </label>

                            <label style={{ display: "grid", gap: "6px" }}>
                              <span>Optional URL</span>
                              <input
                                value={item.url}
                                onChange={(event) => updateItem(group.id, item.id, "url", event.target.value)}
                                placeholder="https://example.com"
                                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
                              />
                            </label>
                          </div>

                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => moveItem(group.id, index, -1)}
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
                              onClick={() => moveItem(group.id, index, 1)}
                              disabled={index === group.items.length - 1}
                              style={{
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: "1px solid #c9cdd4",
                                backgroundColor: index === group.items.length - 1 ? "#f3f4f6" : "#ffffff",
                                cursor: index === group.items.length - 1 ? "not-allowed" : "pointer",
                              }}
                            >
                              Move down
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteItem(group.id, item.id)}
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
                  </div>
                ) : null}
              </div>
            ))}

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
            backgroundColor: activeGroup?.backgroundColor || "#0f766e",
            color: activeGroup?.textColor || "#ffffff",
            fontWeight: 600,
            maxWidth: "680px",
            minHeight: "64px",
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {activeGroup?.items?.length > 0 ? (
            activeGroup.displayType === "slider" ? (
              <div>{activeGroup.items[0].text || "Your announcement appears here"}</div>
            ) : (
              <div>{activeGroup.items.map((item) => item.text).join(" • ")}</div>
            )
          ) : (
            <div>No announcements configured yet.</div>
          )}
        </div>
        <p style={{ marginTop: "10px" }}>
          Use a template name such as <strong>home</strong>, <strong>product</strong>, <strong>collection</strong>, or a custom page key like <strong>about</strong>. The storefront will match the current page to the correct group.
        </p>
      </s-section>
    </s-page>
  );
}
