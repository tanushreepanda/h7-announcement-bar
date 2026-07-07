import { useEffect, useState } from "react";

const STORAGE_KEY = "h7-announcement-bar-settings";

export default function AdditionalPage() {
  const [title, setTitle] = useState("Welcome to our store");
  const [backgroundColor, setBackgroundColor] = useState("#0f766e");
  const [textColor, setTextColor] = useState("#ffffff");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const storedSettings = window.localStorage.getItem(STORAGE_KEY);

      if (!storedSettings) {
        return;
      }

      const parsedSettings = JSON.parse(storedSettings);

      if (parsedSettings.title) {
        setTitle(parsedSettings.title);
      }

      if (parsedSettings.backgroundColor) {
        setBackgroundColor(parsedSettings.backgroundColor);
      }

      if (parsedSettings.textColor) {
        setTextColor(parsedSettings.textColor);
      }
    } catch {
      // Ignore invalid stored data.
    }
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();

    const settings = { title, backgroundColor, textColor };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };

  return (
    <s-page heading="Announcement bar settings">
      <s-section heading="Configure your announcement bar">
        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gap: "12px", maxWidth: "480px" }}>
            <label style={{ display: "grid", gap: "6px" }}>
              <span>Announcement title</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Type your announcement"
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid #c9cdd4" }}
              />
            </label>

            <label style={{ display: "grid", gap: "6px" }}>
              <span>Background color</span>
              <input
                type="color"
                value={backgroundColor}
                onChange={(event) => setBackgroundColor(event.target.value)}
              />
            </label>

            <label style={{ display: "grid", gap: "6px" }}>
              <span>Text color</span>
              <input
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

            {saved ? <p>Settings saved for your preview.</p> : null}
          </div>
        </form>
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
