import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Scenario from "./Scenario";
import { FavoritesProvider } from "../context/FavoritesContext";

function renderScenario() {
  return render(<FavoritesProvider><Scenario /></FavoritesProvider>);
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

  it("shows winners and losers with prices", async () => {
    renderScenario();
    expect(screen.getByRole("heading", { name: /Kan tjene på det/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Kan tape på det/ })).toBeInTheDocument();
    expect(await screen.findByText("70.50")).toBeInTheDocument();
  });

  it("loads Brønnøysund data on demand", async () => {
    renderScenario();
    fireEvent.click(screen.getAllByRole("button", { name: "Vis selskapsinfo" })[0]);
    expect(await screen.findByText(/Eivind Kallevik/)).toBeInTheDocument();
  });

  it("still lists companies when prices fail", async () => {
    global.fetch = vi.fn(() => Promise.resolve({ ok: false })) as unknown as typeof fetch;
    renderScenario();
    expect(await screen.findByText(/Klarte ikke hente kurser/)).toBeInTheDocument();
    expect(screen.getByText("Norsk Hydro")).toBeInTheDocument();
  });
});
