import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, ShieldCheck } from "lucide-react";
import Navbar from "./navbar";
import Footer from "./footer";

export function ArticleLayout({
  category,
  title,
  standfirst,
  toc,
  children,
}: {
  category: string;
  title: string;
  standfirst: string;
  toc: Array<{ id: string; label: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="lp">
      <Navbar root="/" />
      <main>
        <article>
          <header className="lp-article-head">
            <div className="lp-container lp-article-head-inner">
              <Link href="/#insights" className="lp-article-back">
                <ArrowLeft className="h-3.5 w-3.5" />
                All insights
              </Link>
              <p className="lp-mono mt-8 text-[10px] text-[#8a8a8a] dark:text-night-muted">{category}</p>
              <h1 className="lp-article-title">{title}</h1>
              <p className="lp-article-standfirst">{standfirst}</p>
              <div className="lp-article-meta">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3 w-3 text-[#0066ff] dark:text-night-blue" />
                  Concordat AI · Product education
                </span>
                <span className="h-1 w-1 rounded-full bg-black/15 dark:bg-white/15" />
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3 w-3 text-[#12a150] dark:text-night-green" />
                  Examples use synthetic demonstration data
                </span>
              </div>
            </div>
          </header>

          <div className="lp-container">
            <div className="lp-article-layout">
              <div className="lp-article-body">{children}</div>
              <aside className="lp-article-aside" aria-label="In this guide">
                <div className="lp-article-toc">
                  <p>In this guide</p>
                  <ol>
                    {toc.map((item) => (
                      <li key={item.id}>
                        <a href={`#${item.id}`}>{item.label}</a>
                      </li>
                    ))}
                  </ol>
                  <div className="lp-article-toc-cta">
                    <p>See how these ideas become one workspace.</p>
                    <Link
                      href="/#tour"
                      className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#141414] dark:text-night-ink"
                    >
                      Take the product tour <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </article>
        <Footer root="/" />
      </main>
    </div>
  );
}

export function KeyPoints({ points }: { points: string[] }) {
  return (
    <div className="lp-article-keypoints">
      <p>Key points</p>
      <ul>
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </div>
  );
}

export function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="lp-article-callout">
      <p className="lp-article-callout-title">{title}</p>
      {children}
    </div>
  );
}
