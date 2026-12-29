import { useRef, useState } from "react";

// Replaces <pre> in the AI's Markdown answers and adds a Copy button
export default function CodeBlock({ children }) {
  const preRef = useRef(null);
  const [label, setLabel] = useState("Copy");
  const language = /language-([\w+#-]+)/.exec(children?.props?.className || "")?.[1];

  async function copy() {
    try {
      await navigator.clipboard.writeText(preRef.current.textContent.replace(/\n$/, ""));
      setLabel("Copied");
    } catch {
      setLabel("Copy failed");
    }
    setTimeout(() => setLabel("Copy"), 1500);
  }

  return (
    <div className="code-block">
      <div className="code-bar">
        <span>{language || "code"}</span>
        <button type="button" onClick={copy}>
          {label}
        </button>
      </div>
      <pre ref={preRef}>{children}</pre>
    </div>
  );
}
