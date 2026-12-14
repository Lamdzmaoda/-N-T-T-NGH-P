import { useLayoutEffect, type ReactNode } from "react";
import { useLocation } from "react-router";
import { useShouldReduceMotion } from "@animate-ui/react/utils/motion";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const CARD_SELECTOR = '[data-slot="card"]';

function findRoot(): HTMLElement | null {
  const main = document.querySelector<HTMLElement>("main");
  if (main) return main;

  const inset = document.querySelector<HTMLElement>(
    '[data-slot="sidebar-inset"]'
  );
  if (!inset) return null;

  for (const child of Array.from(inset.children)) {
    if (child instanceof HTMLElement && child.tagName !== "HEADER") {
      return child;
    }
  }
  return null;
}

function resolveScope(root: HTMLElement): HTMLElement {
  if (root.children.length !== 1) return root;
  const only = root.firstElementChild;
  if (!(only instanceof HTMLElement)) return root;
  if (only.matches(CARD_SELECTOR)) return root;
  return only;
}

// Thẻ card trong một khối nhiều card được tách ra để stagger từng thẻ
function collectRevealTargets(root: HTMLElement): HTMLElement[] {
  const scope = resolveScope(root);
  const targets: HTMLElement[] = [];

  for (const child of Array.from(scope.children)) {
    if (!(child instanceof HTMLElement) || child.matches("script,style")) {
      continue;
    }
    const cards = child.matches(CARD_SELECTOR)
      ? [child]
      : Array.from(child.querySelectorAll<HTMLElement>(CARD_SELECTOR));
    if (cards.length >= 2) {
      targets.push(...cards);
    } else {
      targets.push(child);
    }
  }
  return targets;
}

function findScroller(el: HTMLElement): HTMLElement | undefined {
  let node: HTMLElement | null = el;
  while (node) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
    node = node.parentElement;
  }
  return undefined;
}

export function AppMotion({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const shouldReduceMotion = useShouldReduceMotion();

  useLayoutEffect(() => {
    if (shouldReduceMotion) return;
    // Tab ẩn thì GSAP ticker không chạy, bỏ qua để nội dung không bị kẹt ở trạng thái ẩn
    if (document.visibilityState !== "visible") return;
    const root = findRoot();
    if (!root || root.hasAttribute("data-disable-page-motion") || root.classList.contains("dash-enter")) return;

    const targets = collectRevealTargets(root);
    if (targets.length === 0) return;

    const contexts: ReturnType<typeof gsap.context>[] = [];
    const scroller = findScroller(root);
    const fold = window.innerHeight * 0.95;
    let entering = targets.filter((el) => el.getBoundingClientRect().top < fold);
    let belowFold = targets.filter((el) => !entering.includes(el));
    // Viewport 0 (panel ẩn) hoặc layout chưa đo được: coi tất cả là phần tử vào trang
    if (entering.length === 0 && belowFold.length > 0) {
      entering = targets;
      belowFold = [];
    }

    if (entering.length > 0) {
      contexts.push(
        gsap.context(() => {
          gsap.fromTo(
            entering,
            { autoAlpha: 0, y: 26, scale: 0.985 },
            {
              autoAlpha: 1,
              y: 0,
              scale: 1,
              duration: 0.6,
              ease: "power3.out",
              stagger: 0.07,
              clearProps: "opacity,visibility,transform,translate,rotate,scale",
            }
          );
        }, root)
      );
    }

    if (belowFold.length > 0 && scroller) {
      contexts.push(
        gsap.context(() => {
          gsap.set(belowFold, { autoAlpha: 0, y: 26 });
          ScrollTrigger.batch(belowFold, {
            scroller,
            start: "top 95%",
            once: true,
            onEnter: (batch) => {
              gsap.to(batch, {
                autoAlpha: 1,
                y: 0,
                duration: 0.55,
                ease: "power2.out",
                stagger: 0.08,
                overwrite: true,
                clearProps: "opacity,visibility,transform,translate,rotate,scale",
              });
            },
          });
        }, root)
      );
    }

    ScrollTrigger.refresh();

    return () => {
      contexts.forEach((ctx) => ctx.revert());
    };
  }, [pathname, shouldReduceMotion]);

  return <>{children}</>;
}

export default AppMotion;
