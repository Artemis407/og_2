import { useEffect, useMemo, useRef, useState } from "react";

type Step = { type: "type"; text: string } | { type: "delete"; count: number } | { type: "pause"; ms: number };

const BASE = `import { createServerFn } from "@tanstack/react-start";
import { openai } from "@/lib/ai";
import { db } from "@/db/client";

export const summarizeProject = createServerFn({ method: "POST" })
  .inputValidator(schema.parse)
  .handler(async ({ data }) => {
    const events = await db.events.forProject(data.id);
`;

const STEPS: Step[] = [
  { type: "type", text: BASE },
  { type: "pause", ms: 420 },
  { type: "type", text: `    const summary = await openai.chat(events);\n` },
  { type: "pause", ms: 260 },
  { type: "type", text: `    return { summary, cached: false };` },
  { type: "pause", ms: 700 },
  { type: "delete", count: 30 },
  { type: "type", text: `summary, tokens: summary.usage, cached: true };\n` },
  { type: "pause", ms: 340 },
  { type: "type", text: `  });\n\n// edge cache: 60s · region: iad1\n` },
  { type: "pause", ms: 1500 },
];

const KEYWORDS =
  /\b(import|from|export|const|let|async|await|return|function|new|type|interface|if|else|for|of|true|false|null)\b/g;

function highlight(line: string) {
  if (line.trimStart().startsWith("//")) {
    return <span className="text-muted-foreground/60">{line}</span>;
  }
  const nodes: React.ReactNode[] = [];
  const pattern = /("[^"]*"|`[^`]*`|\/\/.*$|\b\d+\b|[A-Za-z_$][\w$]*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(line))) {
    if (m.index > last) nodes.push(line.slice(last, m.index));
    const tok = m[0];
    let cls = "text-foreground/90";
    if (tok.startsWith('"') || tok.startsWith("`")) cls = "text-emerald-300/90";
    else if (/^\d+$/.test(tok)) cls = "text-orange-300/90";
    else if (tok.startsWith("//")) cls = "text-muted-foreground/60";
    else if (KEYWORDS.test(tok)) cls = "text-violet-300";
    else if (/^[A-Z]/.test(tok)) cls = "text-cyan-300";
    else if (line[pattern.lastIndex] === "(") cls = "text-blue-300";
    KEYWORDS.lastIndex = 0;
    nodes.push(
      <span key={`${m.index}-${tok}`} className={cls}>
        {tok}
      </span>,
    );
    last = m.index + tok.length;
  }
  if (last < line.length) nodes.push(line.slice(last));
  return nodes;
}

const FULL_TEXT = STEPS.reduce((acc, s) => (s.type === "type" ? acc + s.text : acc), "");

export function CodeEditor() {
  const [text, setText] = useState("");
  const [reduced, setReduced] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced) {
      setText(FULL_TEXT);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const run = async () => {
      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, ms);
        });
      while (!cancelled) {
        let buffer = "";
        setText("");
        for (const step of STEPS) {
          if (cancelled) return;
          if (step.type === "pause") {
            await wait(step.ms);
          } else if (step.type === "type") {
            for (const char of step.text) {
              if (cancelled) return;
              buffer += char;
              setText(buffer);
              await wait(char === "\n" ? 70 : 14 + Math.random() * 32);
            }
          } else {
            for (let i = 0; i < step.count; i++) {
              if (cancelled) return;
              buffer = buffer.slice(0, -1);
              setText(buffer);
              await wait(22);
            }
          }
        }
        await wait(1200);
      }
    };
    void run();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reduced]);

  const lines = useMemo(() => text.split("\n"), [text]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [text]);

  const lineCount = lines.length;
  const col = (lines[lineCount - 1]?.length ?? 0) + 1;

  return (
    <div className="relative rounded-xl border border-violet-brand/30 bg-[hsl(230_40%_5%)] shadow-[0_0_60px_-24px_hsl(262_90%_60%/0.8)]">
      <div
        className="pointer-events-none absolute -inset-px rounded-xl opacity-70"
        style={{ background: "linear-gradient(140deg, hsl(214 95% 60% / 0.18), transparent 45%, hsl(262 90% 66% / 0.18))" }}
        aria-hidden="true"
      />
      <div className="relative flex items-center gap-3 border-b border-site-line px-4 py-3">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[hsl(0_70%_60%)]" />
          <span className="size-2.5 rounded-full bg-[hsl(45_90%_58%)]" />
          <span className="size-2.5 rounded-full bg-[hsl(150_65%_50%)]" />
        </div>
        <div className="ml-2 rounded-md border border-site-line bg-white/[0.03] px-3 py-1 font-instrument text-[11px] text-muted-foreground">
          app.ts
        </div>
        <div className="ml-auto flex items-center gap-1.5 rounded-full border border-emerald-400/30 px-2.5 py-1 font-instrument text-[9px] uppercase tracking-[0.2em] text-emerald-300">
          <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" /> Live
        </div>
      </div>

      <div
        ref={scrollRef}
        className="relative h-[300px] overflow-hidden px-3 py-3 font-instrument text-[11.5px] leading-[1.65] sm:h-[380px] sm:text-[12.5px]"
        aria-hidden="true"
      >
        {lines.map((line, i) => (
          <div key={i} className="flex gap-3 whitespace-pre">
            <span className="w-6 shrink-0 select-none text-right text-muted-foreground/35">{i + 1}</span>
            <span className="min-w-0">
              {highlight(line)}
              {i === lines.length - 1 && !reduced ? (
                <span className="ml-px inline-block h-[1.05em] w-[7px] translate-y-[2px] bg-cyan-brand animate-caret" />
              ) : null}
            </span>
          </div>
        ))}
      </div>
      <span className="sr-only">
        An editor animation showing TypeScript code for an Artemis AI project-summary server function.
      </span>

      <div className="relative flex items-center justify-between border-t border-site-line px-4 py-2 font-instrument text-[10px] text-muted-foreground">
        <span>
          Ln {lineCount}, Col {col}
        </span>
        <span className="flex items-center gap-4">
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span>TypeScript</span>
          <span className="size-2 rounded-full bg-emerald-400 shadow-[0_0_8px_hsl(150_65%_50%)]" />
        </span>
      </div>
    </div>
  );
}
