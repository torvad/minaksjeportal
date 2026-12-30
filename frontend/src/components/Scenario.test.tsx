import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Scenario from "./Scenario";
import { FavoritesProvider } from "../context/FavoritesContext";

function renderScenario() {
  return render(<FavoritesProvider><Scenario /></FavoritesProvider>);
}

function openFirst() {
  fireEvent.click(screen.getAllByRole("button", { name: /Vis aksjer/ })[0]);
}

describe("Scenario", () => {
  beforeEach(() => {
    global.fetch = vi.fn((url: string) => {
      if (url.includes("/api/brreg/")) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve({
          employees: 397, municipality: "OSLO", industry: "Hovedkontor",
          roles: [{ role: "Daglig leder", name: "Eivind Kallevik" }],
        }) });
      }
      return Promise.resolve({ ok: true, json: () => Promise.resolve({
        quotes: [{ symbol: "NHY.OL", price: 70.5, changePercent: 1.2 }],
      }) });
    }) as unknown as typeof fetch;
  });

  it("starts with a dashboard card per scenario", async () => {
    renderScenario();
    expect(screen.getByRole("heading", { name: /Kraft blir mye dyrere/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Krigen med Iran tar slutt/ })).toBeInTheDocument();
    expect(await screen.findByText("Norsk Hydro")).toBeInTheDocument();
  });

  it("expands a scenario in place and collapses it again", async () => {
    renderScenario();
    expect(screen.queryByRole("heading", { name: /Kan tjene på det/ })).not.toBeInTheDocument();
    openFirst();
    expect(screen.getByRole("heading", { name: /Kan tjene på det/ })).toBeInTheDocument();
    expect(await screen.findByText("70.50")).toBeInTheDocument();
    // The dashboard stays: both cards are still there while one is open
    expect(screen.getByRole("heading", { name: /Krigen med Iran tar slutt/ })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /Skjul aksjer/ });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggle);
    expect(screen.queryByRole("heading", { name: /Kan tjene på det/ })).not.toBeInTheDocument();
  });

  it("loads Brønnøysund data on demand", async () => {
    renderScenario();
    openFirst();
    fireEvent.click(screen.getAllByRole("button", { name: "Vis selskapsinfo" })[0]);
    expect(await screen.findByText(/Eivind Kallevik/)).toBeInTheDocument();
  });

  it("still lists companies when prices fail", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false })) as unknown as typeof fetch;
    renderScenario();
    expect(await screen.findByText(/Klarte ikke hente kurser/)).toBeInTheDocument();
    openFirst();
    expect(screen.getByText("Norsk Hydro")).toBeInTheDocument();
  });
});
