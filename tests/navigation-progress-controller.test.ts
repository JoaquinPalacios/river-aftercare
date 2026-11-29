/** @vitest-environment jsdom */

import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it } from "vitest";

import {
  getNavigationProgressSnapshot,
  installNavigationProgressInstrumentation,
  resetNavigationProgressForTests,
  subscribeToNavigationProgress,
} from "@/lib/navigation-progress";

describe("navigation progress instrumentation", () => {
  afterEach(() => {
    resetNavigationProgressForTests();
    window.history.replaceState({}, "", "/");
  });

  it("observes clicks without preventDefault or custom routing", () => {
    const source = readFileSync(
      "lib/navigation-progress/controller.ts",
      "utf8"
    );
    expect(source).not.toMatch(/event\.preventDefault\(/);
    expect(source).not.toContain("router.push");
    expect(source).not.toContain("router.replace");
    expect(source).toMatch(
      /const result = original\([\s\S]*?scheduleHistoryNavigation\([\s\S]*?return result/
    );
    expect(source).toMatch(
      /queueMicrotask\(\(\) => \{[\s\S]*?machine\.start\(fromHref, toHref\)/
    );
    expect(source).not.toMatch(
      /const result = original\([\s\S]*?machine\.start\(/
    );

    window.history.replaceState({}, "", "/");
    const uninstall = installNavigationProgressInstrumentation();
    const link = document.createElement("a");
    link.href = "/about";
    link.textContent = "About";
    document.body.append(link);

    const event = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
      button: 0,
    });
    link.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(getNavigationProgressSnapshot().phase).toBe("delaying");
    expect(getNavigationProgressSnapshot().visible).toBe(false);

    link.remove();
    uninstall();
  });

  it("invokes the original history method before deferred progress observation", async () => {
    const calls: string[] = [];
    const realPush = window.history.pushState.bind(window.history);
    window.history.pushState = ((
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) => {
      calls.push("original");
      return realPush(data, unused, url);
    }) as History["pushState"];

    const uninstall = installNavigationProgressInstrumentation();
    const returned = window.history.pushState({}, "", "/pricing");

    expect(calls).toEqual(["original"]);
    expect(returned).toBeUndefined();
    expect(window.location.pathname).toBe("/pricing");
    expect(getNavigationProgressSnapshot().phase).toBe("idle");

    await Promise.resolve();

    expect(getNavigationProgressSnapshot().phase).toBe("delaying");
    expect(getNavigationProgressSnapshot().visible).toBe(false);
    expect(getNavigationProgressSnapshot().toHref).toContain("/pricing");

    uninstall();
  });

  it("keeps only the latest history navigation from one turn", async () => {
    const uninstall = installNavigationProgressInstrumentation();
    window.history.pushState({}, "", "/pricing");
    window.history.replaceState({}, "", "/about");

    expect(getNavigationProgressSnapshot().phase).toBe("idle");
    await Promise.resolve();

    expect(getNavigationProgressSnapshot().phase).toBe("delaying");
    expect(getNavigationProgressSnapshot().toHref).toContain("/about");
    expect(getNavigationProgressSnapshot().toHref).not.toContain("/pricing");

    uninstall();
  });

  it("lets a click replace a history navigation that has not started", async () => {
    const uninstall = installNavigationProgressInstrumentation();
    window.history.pushState({}, "", "/pricing");

    const link = document.createElement("a");
    link.href = "/about";
    link.textContent = "About";
    document.body.append(link);
    link.addEventListener("click", (event) => event.preventDefault(), {
      once: true,
    });
    link.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 })
    );

    expect(getNavigationProgressSnapshot().phase).toBe("delaying");
    expect(getNavigationProgressSnapshot().toHref).toContain("/about");

    await Promise.resolve();

    expect(getNavigationProgressSnapshot().toHref).toContain("/about");
    expect(getNavigationProgressSnapshot().phase).toBe("delaying");

    link.remove();
    uninstall();
  });

  it("drops a deferred history navigation after cleanup or test reset", async () => {
    const uninstall = installNavigationProgressInstrumentation();
    window.history.pushState({}, "", "/pricing");
    uninstall();
    await Promise.resolve();
    expect(getNavigationProgressSnapshot().phase).toBe("idle");

    const again = installNavigationProgressInstrumentation();
    window.history.pushState({}, "", "/about");
    resetNavigationProgressForTests();
    await Promise.resolve();
    expect(getNavigationProgressSnapshot().phase).toBe("idle");
    again();
  });

  it("does not start for same-page, hash, or query history writes", async () => {
    window.history.replaceState({}, "", "/guides");
    const uninstall = installNavigationProgressInstrumentation();

    window.history.pushState({}, "", "/guides");
    window.history.pushState({}, "", "/guides#recovery");
    window.history.replaceState({}, "", "/guides?day=2");
    await Promise.resolve();

    expect(getNavigationProgressSnapshot().phase).toBe("idle");
    uninstall();
  });

  it("starts a back navigation immediately", () => {
    window.history.replaceState({}, "", "/pricing");
    const uninstall = installNavigationProgressInstrumentation();

    History.prototype.pushState.call(window.history, {}, "", "/guides");
    window.dispatchEvent(new PopStateEvent("popstate"));

    expect(window.location.pathname).toBe("/guides");
    expect(getNavigationProgressSnapshot().phase).toBe("delaying");
    expect(getNavigationProgressSnapshot().toHref).toContain("/guides");
    uninstall();
  });

  it("cancels a deferred history navigation when the user goes back", async () => {
    window.history.replaceState({}, "", "/pricing");
    const uninstall = installNavigationProgressInstrumentation();

    window.history.pushState({}, "", "/about");
    expect(getNavigationProgressSnapshot().phase).toBe("idle");

    History.prototype.pushState.call(window.history, {}, "", "/pricing");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await Promise.resolve();

    expect(window.location.pathname).toBe("/pricing");
    expect(getNavigationProgressSnapshot().phase).toBe("idle");
    uninstall();
  });

  it("does not subscribe to history twice when installed twice", async () => {
    const phases: string[] = [];
    const unsubscribe = subscribeToNavigationProgress((snapshot) => {
      phases.push(snapshot.phase);
    });
    const first = installNavigationProgressInstrumentation();
    const second = installNavigationProgressInstrumentation();

    window.history.pushState({}, "", "/about");
    await Promise.resolve();

    expect(phases.filter((phase) => phase === "delaying")).toEqual([
      "delaying",
    ]);

    second();
    first();
    unsubscribe();
  });
});
