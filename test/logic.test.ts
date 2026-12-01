import test from "node:test";
import assert from "node:assert/strict";
import { Counters } from "../src/limits";
import { canManage, rank, roleChangeError } from "../src/roles";
import { accessFrom, accessListError, dayWindow, markDay, markWindowError, productionDay } from "../src/marks";

test("roles: only the Owner makes a Manager, nobody gives the Owner role", () => {
  assert.match(roleChangeError(["Manager"], "Manager") ?? "", /Only the Owner/);
  assert.equal(roleChangeError(["Owner"], "Manager"), null);
  assert.match(roleChangeError(["Owner"], "Owner") ?? "", /cannot be given/);
  assert.match(roleChangeError(["Supervisor"], "Supervisor") ?? "", /Only the Owner or an admin/);
  assert.equal(roleChangeError(["Supervisor"], "Operator"), null);
  assert.match(roleChangeError(["Owner"], "Janitor") ?? "", /Unknown role/);
});

test("roles: you manage yourself and people below you, never above", () => {
  assert.equal(rank(["Operator"]), 0);
  assert.equal(canManage("a", ["Operator"], "a", ["Operator"]), true);
  assert.equal(canManage("a", ["Supervisor"], "b", ["Operator"]), true);
  assert.equal(canManage("a", ["Supervisor"], "b", ["Manager"]), false);
  assert.equal(canManage("a", ["Manager"], "b", ["Manager"]), false);
  assert.equal(canManage("a", ["Owner"], "b", ["Manager"]), true);
});

test("attendance: the production day runs 06:00 to 06:00 Nepal time", () => {
  assert.equal(productionDay(new Date("2026-11-23T00:14:00Z")), "2026-11-22"); // 05:59 Nepal
  assert.equal(productionDay(new Date("2026-11-23T00:15:00Z")), "2026-11-23"); // 06:00 Nepal
  assert.equal(dayWindow("2026-11-23").from.toISOString(), "2026-11-23T00:15:00.000Z");
  assert.equal(markDay("2026-02-30"), null);
  assert.equal(markDay("2026-11-23"), "2026-11-23");
});

test("attendance: Supervisor 1 day back, Manager 30, Owner any, nobody the future", () => {
  const now = new Date("2026-11-23T06:00:00Z");
  assert.equal(markWindowError(["Supervisor"], "2026-11-22", now), null);
  assert.match(markWindowError(["Supervisor"], "2026-11-21", now) ?? "", /today and yesterday/);
  assert.equal(markWindowError(["Manager"], "2026-10-24", now), null);
  assert.match(markWindowError(["Manager"], "2026-10-23", now) ?? "", /last 30 days/);
  assert.equal(markWindowError(["Owner"], "2025-01-01", now), null);
  assert.match(markWindowError(["Owner"], "2026-11-24", now) ?? "", /future/);
  assert.match(markWindowError(["Security"], "2026-11-23", now, "view") ?? "", /do not have access/);
  assert.equal(markWindowError(["Store"], "2026-11-22", now, "edit"), null);
  assert.match(markWindowError(["Store"], "2026-11-21", now, "edit") ?? "", /today and yesterday/);
});

test("attendance access: the Owner always, the list next, then the role", () => {
  const id = "3f2a1c4e-0000-4000-8000-000000000001";
  assert.equal(accessFrom(null, id, ["Owner"]), "edit");
  assert.equal(accessFrom({ [id]: "none" }, id, ["Owner"]), "edit");
  assert.equal(accessFrom(null, id, ["Manager"]), "edit");
  assert.equal(accessFrom({ [id]: "view" }, id, ["Manager"]), "view");
  assert.equal(accessFrom({ [id]: "none" }, id, ["Supervisor"]), "none");
  assert.equal(accessFrom(null, id, ["Store"]), "none");
  assert.equal(accessFrom({ [id]: "edit" }, id, ["Store"]), "edit");
  assert.equal(accessFrom({ [id]: "admin" }, id, ["Store"]), "none");
  assert.equal(accessListError({ [id]: "view" }), null);
  assert.ok(accessListError({ [id]: "admin" }));
  assert.ok(accessListError({ "not-an-id": "view" }));
  assert.ok(accessListError(["view"]));
});

test("limits: locks after the allowed failures, and clear lets the key try again", () => {
  const c = new Counters(60_000);
  for (let i = 0; i < 4; i++) c.fail("k", 5, 60_000);
  assert.equal(c.locked("k"), false);
  c.fail("k", 5, 60_000);
  assert.equal(c.locked("k"), true);
  assert.equal(c.locked("other"), false);
  c.clear("k");
  assert.equal(c.locked("k"), false);
});

test("limits: hit reports true only after the maximum", () => {
  const c = new Counters(60_000);
  assert.equal(c.hit("ip", 2), false);
  assert.equal(c.hit("ip", 2), false);
  assert.equal(c.hit("ip", 2), true);
  assert.equal(c.hit("someone-else", 2), false);
});

test("limits: made-up keys cannot grow memory without limit", () => {
  const c = new Counters(60_000);
  for (let i = 0; i < 25_000; i++) c.hit(`k${i}`, 5);
  // @ts-expect-error reading the private map to check its size
  assert.ok(c.m.size <= 20_000);
});
