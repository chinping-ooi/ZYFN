import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { DashboardAccountBalancesCard } from "@/components/dashboard_account_balances_card";

const state = vi.hoisted(() => ({ hidden: false }));
vi.mock("@/lib/hooks/use_hide_amounts", () => ({
  use_hide_amounts: () => ({ amounts_hidden: state.hidden, toggle_amounts_hidden: () => {} }),
}));

it("renders missing TNG/FD as zero instead of a dash, with missing status retained", () => {
  const rows = ["tng", "fixed_deposits"].map((id) => ({ id, name: id, sub_label: "", balance_sen: 99999,
    available: false, incomplete: true }));
  const render = () => renderToStaticMarkup(createElement(DashboardAccountBalancesCard, { rows }));
  state.hidden = false;
  const html = render();
  expect(html).toContain("0.00");
  expect(html).not.toContain("—");
  expect(html).not.toContain("999.99");
  expect(html).toContain("No monthly balance supplied");
  expect(html).toContain("Total assets");
  expect(html).toContain("Pending data");
  state.hidden = true;
  expect(render()).not.toContain("0.00");
  state.hidden = false;
});
