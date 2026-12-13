import { Buffer } from "node:buffer";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

// Local fixtures only. No live Supabase request or real account is used.
const root = resolve(".smoke-dist");
const artifacts = resolve(".smoke-artifacts");
const port = 8765;
const browserPort = 9228;
const chrome =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
await mkdir(artifacts, { recursive: true });
await stat(resolve(root, "index.html"));
const user = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "test@example.com",
  user_metadata: { full_name: "Moneca" },
  app_metadata: { provider: "email", providers: ["email"] },
  created_at: "2026-01-01T00:00:00Z",
};
const token = [
  Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString(
    "base64url",
  ),
  Buffer.from(
    JSON.stringify({
      sub: user.id,
      exp: Math.floor(Date.now() / 1000) + 3600,
      role: "authenticated",
    }),
  ).toString("base64url"),
  "local-test-only",
].join(".");
const session = {
  user,
  access_token: token,
  refresh_token: "local-test-refresh",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
};
const workspaces = [
  { id: "org-a", name: "UXONIC Studio", slug: "studio", logo_path: null },
  {
    id: "org-b",
    name: "Read-only workspace",
    slug: "readonly",
    logo_path: null,
  },
];
const plan = {
  status: "active",
  plan_code: "suite",
  plan_name: "UXONIC Suite",
  trial_ends_at: null,
  current_period_end: "2027-01-01T00:00:00Z",
};
let authRequests = 0;
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1:" + port);
    response.setHeader("Access-Control-Allow-Origin", "*");
    response.setHeader("Access-Control-Allow-Headers", "*");
    response.setHeader("Access-Control-Allow-Methods", "*");
    if (request.method === "OPTIONS") {
      response.writeHead(204).end();
      return;
    }
    const json = (value, code = 200) => {
      response.writeHead(code, { "Content-Type": "application/json" });
      response.end(JSON.stringify(value));
    };
    if (url.pathname.startsWith("/auth/v1/")) {
      if (url.pathname.endsWith("/token")) {
        authRequests++;
        json(session);
        return;
      }
      if (url.pathname.endsWith("/user")) {
        json(user);
        return;
      }
      if (url.pathname.endsWith("/logout")) {
        response.writeHead(204).end();
        return;
      }
      json({ message: "Unexpected auth request" }, 400);
      return;
    }
    if (url.pathname.startsWith("/functions/v1/billing-checkout")) {
      json({ enabled: false });
      return;
    }
    if (url.pathname.startsWith("/rest/v1/")) {
      let body = "";
      for await (const chunk of request) body += chunk;
      const data = body ? JSON.parse(body) : {};
      const table = url.pathname.split("/").pop();
      if (table === "memberships") {
        json(
          url.searchParams.get("select")?.includes("organizations")
            ? workspaces.map((organizations) => ({
                role: "admin",
                organizations,
              }))
            : [
                {
                  user_id: user.id,
                  role: "admin",
                  status: "active",
                  profile: { full_name: "Moneca", email: user.email },
                },
              ],
        );
        return;
      }
      if (table === "org_access") {
        const readonly = data.p_org === "org-b";
        json({
          org_id: data.p_org,
          role: "admin",
          org_status: "active",
          writable: !readonly,
          permissions: [
            "org.settings.manage",
            "org.billing.manage",
            "team.manage",
            "billing.documents.create",
            "crm.records.create",
            "erp.products.manage",
          ],
          modules: readonly ? ["billing"] : ["crm", "billing", "erp", "hr"],
          features: {},
          usage: { seats: 3 },
          subscription: { ...plan, status: readonly ? "expired" : "active" },
        });
        return;
      }
      if (table === "profiles") {
        json({ full_name: "Moneca", email: user.email, avatar_url: null });
        return;
      }
      if (table === "subscriptions") {
        json(plan);
        return;
      }
      if (table === "plans") {
        json([
          { code: "suite", name: "UXONIC Suite", kind: "suite", tagline: "All four apps", price_monthly_paise: 49900, price_yearly_paise: 499000, max_users: 5, max_contacts: 1000, max_invoices_per_month: null, max_employees: null, modules: ["crm", "billing", "erp", "hr"], features: {}, is_active: true, sort_order: 1 },
          { code: "crm", name: "UXONIC CRM", kind: "app", tagline: "Customer management", price_monthly_paise: 29900, price_yearly_paise: 299000, max_users: 2, max_contacts: 500, max_invoices_per_month: null, max_employees: null, modules: ["crm"], features: {}, is_active: true, sort_order: 2 },
        ]);
        return;
      }
      if (table === "crm_overview") {
        json({
          total_leads: 12,
          customers: 8,
          active_deals: 3,
          pipeline_value: 1000,
          my_open_tasks: 2,
          followups_due: 1,
        });
        return;
      }
      if (table === "billing_overview") {
        json({
          unpaid_count: 4,
          quotes_open: 2,
          revenue_month: 1000,
          outstanding: 500,
          overdue_amount: 100,
        });
        return;
      }
      if (table === "erp_overview") {
        json({ products: 24, low_stock_count: 3 });
        return;
      }
      if (table === "hr_overview") {
        json({
          today: "2026-12-07",
          holidays: [],
          team: { headcount: 7, present: 5, on_leave: 1, pending_leaves: 0 },
          me: { employee_id: "employee-a", attendance: null },
        });
        return;
      }
      if (table === "notifications" || table === "support_tickets") {
        if (request.method === "HEAD") {
          response.writeHead(200, { "Content-Range": "0-0/2" }).end();
          return;
        }
        json([
          {
            id: "notice-a",
            title: "Workspace ready",
            body: "Your team is connected.",
            read_at: null,
            created_at: "2026-12-05T00:00:00Z",
          },
        ]);
        return;
      }
      if (table === "organizations") {
        json({ ...workspaces[0], state_code: "33", gstin: null, address: {} });
        return;
      }
      if (table === "org_settings") {
        json({ org_id: "org-a" });
        return;
      }
      if (
        [
          "invoices",
          "quotations",
          "invoice_items",
          "quotation_items",
          "products",
          "product_categories",
          "warehouses",
          "stock_levels",
          "stock_movements",
          "suppliers",
          "purchase_orders",
          "leads",
          "contacts",
          "companies",
          "deals",
          "tasks",
          "activities",
          "pipelines",
          "pipeline_stages",
          "employees",
          "departments",
          "shifts",
          "leave_types",
          "hr_locations",
          "leave_requests",
          "payslips",
          "hr_leave_balances",
          "payments",
          "expenses",
          "expense_categories",
          "plans",
          "subscription_payments",
        ].includes(table)
      ) {
        response.setHeader("Content-Range", "*/0");
        json([]);
        return;
      }
      json({ message: "Unexpected data request: " + table }, 400);
      return;
    }
    let filename = resolve(root, "." + decodeURIComponent(url.pathname));
    if (filename !== root && !filename.startsWith(root + sep)) {
      response.writeHead(403).end();
      return;
    }
    try {
      if (!(await stat(filename)).isFile())
        filename = resolve(root, "index.html");
    } catch {
      filename = resolve(root, "index.html");
    }
    const types = {
      ".js": "application/javascript",
      ".html": "text/html",
      ".json": "application/json",
      ".ttf": "font/ttf",
      ".png": "image/png",
      ".css": "text/css",
    };
    response.setHeader(
      "Content-Type",
      types[extname(filename)] || "application/octet-stream",
    );
    response.end(await readFile(filename));
  } catch (error) {
    response.writeHead(500).end(String(error));
  }
});
await new Promise((done, reject) => {
  server.once("error", reject);
  server.listen(port, "127.0.0.1", done);
});
const browser = spawn(
  chrome,
  [
    "--headless=new",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=" + browserPort,
    "--user-data-dir=" + resolve(artifacts, "browser-" + Date.now()),
    "about:blank",
  ],
  { windowsHide: true, stdio: "ignore" },
);
let socket;
let id = 0;
const pending = new Map();
const exceptions = [];
function send(method, params = {}) {
  return new Promise((resolveCall, reject) => {
    const number = ++id;
    pending.set(number, { resolve: resolveCall, reject });
    socket.send(JSON.stringify({ id: number, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails)
    throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function waitFor(expression, label) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await evaluate(expression)) return;
    await delay(100);
  }
  throw new Error(
    "Timed out: " + label + "\n" + (await evaluate("document.body.innerText")),
  );
}
async function click(label) {
  const clicked = await evaluate(
    '(()=>{const node=[...document.querySelectorAll("[role=button],button")].find(x=>x.getClientRects().length>0&&!x.closest("[aria-hidden=true],[inert]")&&(x.getAttribute("aria-label")||x.innerText).trim().split(String.fromCharCode(10))[0]===' +
      JSON.stringify(label) +
      "); if(!node) return false; node.click(); return true;})()",
  );
  assert.equal(clicked, true, "Missing button: " + label);
}
async function input(label, value) {
  await evaluate(
    "(()=>{const node=[...document.querySelectorAll(" +
      JSON.stringify('input[aria-label="' + label + '"]') +
      ')].find(x=>x.getClientRects().length>0&&!x.closest("[aria-hidden=true],[inert]")); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(node,' +
      JSON.stringify(value) +
      '); node.dispatchEvent(new Event("input",{bubbles:true}));})()',
  );
}
async function screenshot(name) {
  const result = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  await writeFile(
    resolve(artifacts, name + ".png"),
    Buffer.from(result.data, "base64"),
  );
}
try {
  let pages;
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      pages = await (
        await fetch("http://127.0.0.1:" + browserPort + "/json")
      ).json();
      if (pages.length) break;
    } catch {}
    await delay(100);
  }
  assert.ok(pages?.length, "Chrome remote debugging did not start.");
  socket = new WebSocket(
    pages.find((page) => page.type === "page").webSocketDebuggerUrl,
  );
  await new Promise((resolveSocket) =>
    socket.addEventListener("open", resolveSocket, { once: true }),
  );
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown")
      exceptions.push(message.params.exceptionDetails);
    const handler = pending.get(message.id);
    if (handler) {
      pending.delete(message.id);
      if (message.error) handler.reject(message.error);
      else handler.resolve(message.result);
    }
  });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await send("Page.navigate", { url: "http://127.0.0.1:" + port });
  await waitFor(
    'document.body.innerText.includes("Grow smarter.")',
    "opening animation",
  );
  assert.equal(
    await evaluate('document.body.innerText.includes("Welcome to UXONIC")'),
    false,
    "Sign-in must wait until the opening animation finishes.",
  );
  await delay(750);
  await screenshot("opening-3d");
  await waitFor(
    'document.body.innerText.includes("Welcome to UXONIC")',
    "login",
  );
  await screenshot("login-light");
  await click("Create an account");
  await waitFor('document.body.innerText.includes("Create your account")', "sign-up navigation");
  await click("Back to sign in");
  await waitFor('document.body.innerText.includes("Welcome to UXONIC")', "sign-up return");
  await click("Forgot password?");
  await waitFor('document.body.innerText.includes("Forgot password")', "forgot-password navigation");
  await click("Back to sign in");
  await waitFor('document.body.innerText.includes("Welcome to UXONIC")', "forgot-password return");
  await click("Show password");
  assert.equal(await evaluate('[...document.querySelectorAll("input[aria-label=Password]")].find(x=>x.getClientRects().length>0)?.type'), "text");
  await click("Hide password");
  await click("Sign in");
  await waitFor(
    'document.body.innerText.includes("Enter a valid email.")',
    "form validation",
  );
  assert.equal(authRequests, 0, "Invalid form must not reach auth.");
  await input("Email", user.email);
  await input("Password", "testPassword1");
  await click("Sign in");
  let introReplayed = false;
  for (let attempt = 0; attempt < 35; attempt++) {
    introReplayed ||= await evaluate(
      '[...document.querySelectorAll("[aria-label]")].some(x => x.getAttribute("aria-label") === "UXONIC opening animation")',
    );
    if (await evaluate('document.body.innerText.includes("Quick Access")')) break;
    await delay(75);
  }
  assert.equal(introReplayed, false, "Opening animation must not replay after sign-in.");
  await waitFor(
    'document.body.innerText.includes("Hello, Moneca") && document.body.innerText.includes("Quick Access")',
    "home",
  );
  await screenshot("home-light");
  for (const [path, expected] of [
    ["/billing/invoices", "Create draft"],
    ["/billing/new", "Customer name"],
    ["/crm/list?kind=leads", "Create record"],
    ["/erp/products", "Add product"],
    ["/erp/product-edit", "Product name"],
    ["/erp/orders", "New purchase order"],
    ["/hr", "Check in with location"],
    ["/hr/employees", "Add employee"],
    ["/hr/leave", "Request leave"],
    ["/hr/payslips", "Payslips"],
  ]) {
    await send("Page.navigate", { url: "http://127.0.0.1:" + port + path });
    await waitFor(
      "document.body.innerText.includes(" + JSON.stringify(expected) + ")",
      path,
    );
    assert.equal(
      await evaluate(
        'document.body.innerText.includes("Something went wrong")',
      ),
      false,
      path,
    );
    await screenshot(
      path.replaceAll("/", "-").replaceAll("?", "-").replaceAll("=", "-"),
    );
  }
  await send("Page.navigate", { url: "http://127.0.0.1:" + port + "/home" });
  await waitFor(
    'document.body.innerText.includes("Hello, Moneca")',
    "home after module checks",
  );
  await click("CRM");
  await waitFor('document.body.innerText.includes("Reports")', "CRM shortcut");
  await click("Back");
  await waitFor('document.body.innerText.includes("Quick Access")', "return from CRM");
  await click("Books");
  await waitFor('document.body.innerText.includes("Invoices, quotations")', "Books modules");
  assert.equal(await evaluate('document.body.innerText.includes("Previous")'), false);
  await click("Orders");
  await waitFor('document.body.innerText.includes("All subscription plans") && document.body.innerText.includes("UXONIC CRM")', "Orders plans");
  await screenshot("orders-plans");
  await click("Home");
  await click("Create");
  await waitFor(
    'document.body.innerText.includes("Quick create")',
    "quick create",
  );
  await click("Close");
  await click("Profile");
  await waitFor(
    'document.body.innerText.includes("Subscription & billing history")',
    "profile",
  );
  await click("Settings");
  await waitFor('document.body.innerText.includes("Appearance")', "settings");
  await click("Dark");
  await click("Back");
  await waitFor(
    'document.body.innerText.includes("Subscription & billing history")',
    "profile return",
  );
  await screenshot("profile-dark");
  await click("Home");
  await waitFor(
    'document.body.innerText.includes("Hello, Moneca")',
    "home return",
  );
  await click("UXONIC Studio · Switch workspace");
  await waitFor(
    'document.body.innerText.includes("Your workspaces")',
    "workspace chooser",
  );
  await click("Read-only workspace");
  await waitFor(
    'document.body.innerText.includes("Workspace is read-only")',
    "read-only guard",
  );
  assert.equal(
    await evaluate('document.body.innerText.includes("New lead")'),
    false,
  );
  await click("Create");
  assert.equal(await evaluate('[...document.querySelectorAll("[role=button],button")].find(x=>x.innerText.trim().split(String.fromCharCode(10))[0]==="New invoice")?.getAttribute("aria-disabled")'), "true");
  await click("Close");
  await screenshot("readonly-dark");
  await click("Profile");
  await waitFor(
    'document.body.innerText.includes("Subscription & billing history")',
    "profile readonly",
  );
  await click("Log out");
  await waitFor(
    'document.body.innerText.includes("Welcome to UXONIC")',
    "logout",
  );
  await send("Page.navigate", { url: "http://127.0.0.1:" + port + "/home" });
  await waitFor(
    'document.body.innerText.includes("Welcome to UXONIC")',
    "protected route",
  );
  assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
  console.log(
    "UI smoke passed: 3D opening before sign-in, login, Home to CRM and back, Books, Orders plans, quick create, Profile, theme, workspace switch, read-only actions, logout and protected routes.",
  );
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    try {
      await send("Browser.close");
    } catch {}
    socket.close();
  }
  browser.kill();
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
}
