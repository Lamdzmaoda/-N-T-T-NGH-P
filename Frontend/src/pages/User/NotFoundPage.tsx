import { useEffect, useRef } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import "@/styles/errors/not-found.css";

const content = {
  code: "404",
  title: "Không tìm thấy trang",
  documentTitle: "404 · Không tìm thấy trang",
  homeHref: "/",
  homeLabel: "Về trang chủ",
};

function NotFoundContent() {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="not-found-content mx-auto flex w-full max-w-2xl flex-col items-center text-center">
      <h1 id="not-found-code" ref={heading} tabIndex={-1} className="not-found-code font-extrabold tabular-nums outline-none">
        <span className="sr-only">Lỗi </span>
        {content.code}
      </h1>
      <p className="not-found-message font-semibold">{content.title}</p>
      <Link
        to={content.homeHref}
        replace
        className="not-found-action inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
        {content.homeLabel}
      </Link>
    </div>
  );
}

function HomeMark() {
  return (
    <footer className="not-found-footer flex items-end justify-center">
      <Link
        to={content.homeHref}
        replace
        aria-label={content.homeLabel}
        className="not-found-mark grid size-11 place-items-center rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <span aria-hidden="true" className="not-found-emblem grid size-5 rotate-45 place-items-center rounded-sm border">
          <span className="size-1.5 rounded-full" />
        </span>
      </Link>
    </footer>
  );
}

export default function NotFoundPage() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = content.documentTitle;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  return (
    <main aria-labelledby="not-found-code" data-disable-page-motion className="not-found-page app-page-surface grid min-h-dvh min-w-0 overflow-clip px-5 sm:px-8">
      <NotFoundContent />
      <HomeMark />
    </main>
  );
}
