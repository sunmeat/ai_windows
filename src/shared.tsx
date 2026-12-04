import { useEffect, useState, type ReactNode } from "react";
import { ArrowDownToLine, Check, Copy, ChevronRight } from "lucide-react";

export function useStored<T>(key: string, fallback: T) {
  const storageKey = "windows-lab:" + key;
  const [value, setValue] = useState<T>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) ?? "null") as T ?? fallback; }
    catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(value)); }
    catch { /* Storage can be disabled. */ }
  }, [value, storageKey]);
  return [value, setValue] as const;
}

export function download(name: string, content: string | Blob, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(typeof content === "string" ? new Blob([content], { type }) : content);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function CopyButton({ value }: { value: string }) {
  const [state, setState] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("Скопійовано");
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none";
      const focused = document.activeElement as HTMLElement | null;
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      focused?.focus();
      setState(copied ? "Скопійовано" : "Виділи текст і скопіюй вручну");
    }
  }
  return <button className="button quiet small" type="button" onClick={copy} disabled={!value}>
    {state === "Скопійовано" ? <Check size={16} /> : <Copy size={16} />}
    <span aria-live="polite">{state || "Копіювати"}</span>
  </button>;
}

export function DownloadButton({ action, children }: { action: () => void; children: ReactNode }) {
  return <button type="button" className="button quiet small" onClick={action}><ArrowDownToLine size={17}/>{children}</button>;
}

export function Field({ label, value, set, multiline = false, type = "text", help }: {
  label: string; value: string; set: (value: string) => void; multiline?: boolean; type?: string; help?: string;
}) {
  return <label className="field">
    <span>{label}</span>
    {multiline ? <textarea value={value} onChange={event => set(event.target.value)} rows={4}/>
      : <input type={type} value={value} onChange={event => set(event.target.value)} />}
    {help && <small>{help}</small>}
  </label>;
}

export function Select({ label, value, set, options }: {
  label: string; value: string; set: (value: string) => void; options: [string, string][];
}) {
  return <label className="field"><span>{label}</span><select value={value} onChange={event => set(event.target.value)}>
    {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
  </select></label>;
}

export function Flow({ items }: { items: string[][] }) {
  const [selected, setSelected] = useState(0);
  return <section className="flow-panel" aria-label="Інтерактивна схема">
    <div className="flow-steps">{items.map(([label], index) =>
      <button type="button" key={label} onClick={() => setSelected(index)} aria-pressed={selected === index}>
        <span>{index + 1}</span>{label}{index < items.length - 1 && <ChevronRight size={16} aria-hidden="true"/>}
      </button>)}</div>
    <p aria-live="polite">{items[selected]?.[1]}</p>
  </section>;
}
