// Built-in MDX components - React components that render to HTML
import React from "react";
import { renderQuizBlock } from "./quiz.js";
import { renderMermaid } from "./mermaid.js";
import { getSlidesRuntime, renderSlideBlock } from "./slides.js";
import {
  renderClozeBlock,
  renderFlashcardBlock,
  renderTabsBlock,
  renderTimelineBlock,
} from "./content-blocks.js";

interface CalloutProps {
  type?: "info" | "warning" | "danger" | "success" | "tip";
  title?: string;
  children: React.ReactNode;
}

export function Callout({ type = "info", title, children }: CalloutProps) {
  const titles: Record<string, string> = {
    info: "ℹ️ Info",
    warning: "⚠️ Warning",
    danger: "🚫 Danger",
    success: "✅ Success",
    tip: "💡 Tip",
  };

  return (
    <div className={`callout callout-${type}`}>
      <strong style={{ display: "block", marginBottom: "8px" }}>
        {title || titles[type]}
      </strong>
      <div>{children}</div>
    </div>
  );
}

interface CodeGroupProps {
  title?: string;
  children: React.ReactNode;
}

export function CodeGroup({ title, children }: CodeGroupProps) {
  return (
    <div className="code-group">
      {title && <div className="code-group-title">{title}</div>}
      <div style={{ margin: 0 }}>{children}</div>
    </div>
  );
}

interface StepsProps {
  children: React.ReactNode;
}

export function Steps({ children }: StepsProps) {
  return (
    <div className="steps">
      {React.Children.map(children, (child) => (
        <div className="step-item">{child}</div>
      ))}
    </div>
  );
}

interface CardProps {
  title: string;
  icon?: string;
  href?: string;
  children: React.ReactNode;
}

export function Card({ title, icon, href, children }: CardProps) {
  const Wrapper = href ? "a" : "div";
  return (
    <Wrapper href={href} className="card">
      <div className="card-title">
        {icon && <span>{icon}</span>}
        <span>{title}</span>
      </div>
      <div className="card-description">{children}</div>
    </Wrapper>
  );
}

interface CardGroupProps {
  cols?: number;
  children: React.ReactNode;
}

export function CardGroup({ cols = 2, children }: CardGroupProps) {
  return (
    <div
      className="card-group"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
    >
      {children}
    </div>
  );
}

interface TabsProps {
  items?: string[];
  source?: string;
  children: React.ReactNode;
}

export function Tabs({ items = [], source, children }: TabsProps) {
  // ```tabs JSON fences arrive as <Tabs source="..."> — render through the
  // shared block renderer so both pipelines emit identical markup.
  if (source !== undefined) {
    return <div dangerouslySetInnerHTML={{ __html: renderTabsBlock(source) }} />;
  }
  // No client-side hydration: every panel is rendered and switching is done
  // by the delegated click handler in the page template (initTabs).
  const panels = React.Children.toArray(children);

  return (
    <div className="tabs-container">
      <div className="tabs" role="tablist">
        {items.map((item, index) => (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={index === 0}
            data-tab-index={index}
            className={`tab ${index === 0 ? "active" : ""}`}
          >
            {item}
          </button>
        ))}
      </div>
      {panels.map((panel, index) => (
        <div
          key={index}
          role="tabpanel"
          data-tab-panel={index}
          className="tab-content"
          hidden={index !== 0}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}

interface TabProps {
  children: React.ReactNode;
}

/** Transparent wrapper so `<Tab>` inside `<Tabs>` matches the documented
 *  usage — panels are selected by position, not by this element. */
export function Tab({ children }: TabProps) {
  return <>{children}</>;
}

interface AccordionProps {
  title: string;
  children: React.ReactNode;
}

export function Accordion({ title, children }: AccordionProps) {
  // Rendered via renderToStaticMarkup — React state/handlers never run on
  // the client, so the collapsible uses native <details>/<summary>.
  return (
    <details className="accordion">
      <summary className="accordion-summary">{title}</summary>
      <div className="accordion-content">{children}</div>
    </details>
  );
}

interface BadgeProps {
  color?: "green" | "orange" | "red" | "blue" | "purple" | "gray";
  children: React.ReactNode;
}

export function Badge({ color = "gray", children }: BadgeProps) {
  return <span className={`badge badge-${color}`}>{children}</span>;
}

interface MermaidProps {
  children: string;
}

export function Mermaid({ children }: MermaidProps) {
  const source = typeof children === "string" ? children : "";
  const diagram = renderMermaid(source);
  const chartHtml =
    diagram.svg ??
    `<div class="mermaid-error"><strong>Mermaid:</strong> ${escapeHtml(diagram.error ?? "render error")}</div>`;
  return (
    <div className="mermaid-container">
      <div className="mermaid-toolbar">
        <button className="mermaid-btn mermaid-btn-chart" title="Chart view">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z" />
            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
          </svg>
        </button>
        <button className="mermaid-btn mermaid-btn-code" title="Show code">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m18 16 4-4-4-4" />
            <path d="m6 8-4 4 4 4" />
            <path d="m14.5 4-5 16" />
          </svg>
        </button>
        <button
          className="mermaid-btn mermaid-btn-fullscreen"
          title="Fullscreen"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="m15 15 6 6" />
            <path d="m15 9 6-6" />
            <path d="M21 16v5h-5" />
            <path d="M21 8V3h-5" />
            <path d="M3 16v5h5" />
            <path d="m3 21 6-6" />
            <path d="M3 8V3h5" />
            <path d="M9 9 3 3" />
          </svg>
        </button>
      </div>
      <div className="mermaid-zoom-controls">
        <button className="mermaid-btn mermaid-btn-zoom-in" title="Zoom in">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
        <button className="mermaid-btn mermaid-btn-zoom-out" title="Zoom out">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
      <div className="mermaid-chart">
        <div
          className="mermaid"
          style={{ textAlign: "center", padding: "16px" }}
          dangerouslySetInnerHTML={{ __html: chartHtml }}
        />
      </div>
      <pre className="mermaid-source">
        <code>{children}</code>
      </pre>
    </div>
  );
}

interface QuizProps {
  source: string;
}

export function Quiz({ source }: QuizProps) {
  // renderQuizBlock only emits markup built from escaped/inline-markdown
  // content — raw HTML inside quiz JSON is neutralized by the renderer.
  return <div dangerouslySetInnerHTML={{ __html: renderQuizBlock(source) }} />;
}

interface SourceProps {
  source: string;
}

export function Flashcard({ source }: SourceProps) {
  return (
    <div dangerouslySetInnerHTML={{ __html: renderFlashcardBlock(source) }} />
  );
}

export function Cloze({ source }: SourceProps) {
  return <div dangerouslySetInnerHTML={{ __html: renderClozeBlock(source) }} />;
}

export function Timeline({ source }: SourceProps) {
  return (
    <div dangerouslySetInnerHTML={{ __html: renderTimelineBlock(source) }} />
  );
}

interface SlidesProps {
  source: string;
  /** Fence info string after `slide` (attribute grammar). */
  info?: string;
  /** 1-based deck index in the page, assigned by remarkSlides. */
  index?: string;
}

export function Slides({ source, info = "", index = "1" }: SlidesProps) {
  const rt = getSlidesRuntime();
  const html =
    rt &&
    renderSlideBlock(source, info, {
      settings: rt.settings,
      mode: rt.mode,
      deckIndex: parseInt(index, 10) || 1,
      usedIds: rt.usedIds,
      renderFragment: rt.renderFragment,
    });
  if (!html) {
    // No runtime (or slides disabled): degrade to a plain code block.
    return (
      <pre>
        <code>{source}</code>
      </pre>
    );
  }
  // The mdsvr-deck markers let renderMdx shield the deck's pre-rendered
  // code/toolbar markup from the MDX post-processors; they are stripped
  // again when the placeholder is restored, so output matches the .md
  // pipeline byte-for-byte.
  return (
    <div
      dangerouslySetInnerHTML={{
        __html: `<!--mdsvr-deck-->${html}<!--/mdsvr-deck-->`,
      }}
    />
  );
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}

// Export all built-in components
export const builtinComponents = {
  Callout,
  CodeGroup,
  Steps,
  Card,
  CardGroup,
  Tabs,
  Tab,
  Accordion,
  Badge,
  Mermaid,
  Quiz,
  Flashcard,
  Cloze,
  Timeline,
  Slides,
};
