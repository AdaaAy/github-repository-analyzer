export function formatStars(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}k`;
  }
  return count.toString();
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileIcon(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase();
  const icons: Record<string, string> = {
    ts: "🔷",
    tsx: "⚛️",
    js: "🟡",
    jsx: "⚛️",
    json: "📋",
    md: "📝",
    css: "🎨",
    html: "🌐",
    py: "🐍",
    rs: "🦀",
    go: "🐹",
    prisma: "🗄️",
    yaml: "⚙️",
    yml: "⚙️",
    toml: "⚙️",
    env: "🔑",
    lock: "🔒",
    sh: "💻",
    dockerfile: "🐳",
  };
  return icons[ext ?? ""] ?? "📄";
}

export function truncateString(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength) + "...";
}

export function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
