import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { useTrackRecords, TrackRecordText } from "./TrackRecord";

function Row({ symbols }: { symbols: string[] }) {
  const records = useTrackRecords(symbols);
  return <>{symbols.map(s => <TrackRecordText key={s} text={records.get(s)} />)}</>;
}

describe("useTrackRecords", () => {
  it("shows the sentence for each symbol from one request", async () => {
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({
      records: [{ symbol: "NHY.OL", text: "Overskudd alle 4 årene." }, { symbol: "X.OL", text: null }],
    }) }));
    global.fetch = fetchMock as unknown as typeof fetch;
    render(<Row symbols={["NHY.OL", "X.OL"]} />);
    expect(await screen.findByText("Overskudd alle 4 årene.")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("renders nothing when the request fails", async () => {
    global.fetch = vi.fn(() => Promise.reject(new Error("offline"))) as unknown as typeof fetch;
    const { container } = render(<Row symbols={["NHY.OL"]} />);
    await new Promise(r => setTimeout(r, 0));
    expect(container.textContent).toBe("");
  });
});
