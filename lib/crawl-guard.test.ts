import assert from "node:assert/strict";
import { test } from "node:test";

import { checkPage, crawlTrimmed, isDeclaredBot, JS_COOKIE } from "./crawl-guard.ts";

const at = (path: string) => {
  const url = crawlTrimmed(new URL(path, "https://x.dev"));
  return url ? url.pathname + url.search : null;
};

test("a filter combination is trimmed to its most important filter", () => {
  assert.equal(
    at("/tools?category=desktop_apps&pricing=free&tag=windows&use=security"),
    "/tools?category=desktop_apps",
  );
  assert.equal(at("/tools?pricing=free&use=media&page=3"), "/tools?use=media");
});

test("several tags count as a combination; saved is dropped", () => {
  assert.equal(at("/tools?tag=design%2Cfrontend"), "/tools?tag=design");
  assert.equal(at("/tools?tag=frontend"), null);
  assert.equal(at("/tools?saved=1"), "/tools");
  assert.equal(at("/tools?saved=1&category=ides"), "/tools?category=ides");
});

test("one filter, a search or a sort is left alone", () => {
  assert.equal(at("/tools"), null);
  assert.equal(at("/tools?category=ides&sort=new&page=2"), null);
  assert.equal(at("/tools?q=agent&category=ides"), null);
});

test("model variants of a tool page fall back to the page", () => {
  assert.equal(at("/tools/qwen?model=qwen%2Fqwen3-coder"), "/tools/qwen");
  assert.equal(at("/tools/kimi-models?for=vision"), "/tools/kimi-models");
  assert.equal(at("/tools/qwen"), null);
  assert.equal(at("/tools/qwen/download?model=x"), null);
});

test("skills filter combinations are trimmed the same way", () => {
  assert.equal(
    at("/skills?agent=claude-code&creator=anthropic&category=frontend&use=media"),
    "/skills?category=frontend",
  );
  assert.equal(at("/skills?creator=anthropic&agent=claude-code"), "/skills?agent=claude-code");
  assert.equal(at("/skills?creator=anthropic&use=media"), "/skills?use=media");
});

test("one skills filter or a search is left alone", () => {
  assert.equal(at("/skills"), null);
  assert.equal(at("/skills?category=frontend"), null);
  assert.equal(at("/skills?category=frontend&agent="), null);
  assert.equal(at("/skills?q=review&agent=claude-code"), null);
});

test("crawlers that name themselves are told apart from browsers", () => {
  for (const ua of [
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (compatible; bingbot/2.0) Chrome/116.0.0.0 Safari/537.36",
    "facebookexternalhit/1.1",
    "Slackbot-LinkExpanding 1.0",
    "WhatsApp/2.24",
  ])
    assert.equal(isDeclaredBot(ua), true, ua);
  for (const ua of [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1",
    "",
    null,
  ])
    assert.equal(isDeclaredBot(ua), false, String(ua));
});

/** Runs the check page's script and reports where it sends the browser. */
function runCheck(cookiesWork: boolean) {
  const html = checkPage(new URL("https://x.dev/tools?tag=design"));
  const script = html.match(/<script>(.*)<\/script>/)![1];
  const went: string[] = [];
  let jar = "";
  const document = {
    get cookie() {
      return jar;
    },
    set cookie(value: string) {
      if (cookiesWork) jar = value.split(";")[0];
    },
    getElementById: () => ({ href: html.match(/id="f" href="([^"]*)"/)![1] }),
  };
  const location = {
    reload: () => went.push("reload"),
    replace: (to: string) => went.push(to),
  };
  new Function("document", "location", script)(document, location);
  return { went, jar };
}

test("the check page reloads a browser with cookies, and never loops one without", () => {
  assert.deepEqual(runCheck(true), { went: ["reload"], jar: `${JS_COOKIE}=1` });
  assert.deepEqual(runCheck(false), { went: ["/tools?tag=design"], jar: "" });
});

test("the check page cannot be made to carry markup from the URL", () => {
  const url = new URL('https://x.dev/tools/"><script>alert(1)</script>?model=x');
  const nasty = crawlTrimmed(new URL("https://x.dev/tools?tag=%22%3E%3Cscript%3Ealert(1)%3C/script%3E,b"))!;
  for (const html of [checkPage(url), checkPage(nasty)]) {
    assert.equal(html.match(/<script/g)!.length, 1);
    assert.ok(!html.includes("alert(1)</script>"));
  }
});
