import { useEffect, useState } from "react";

/**
 * Fetches the "how has the company done" sentence for a list of symbols in one call
 * (the API caps it at 40 and the CDN caches it for an hour). Failures leave the map empty,
 * so rows just render without the sentence.
 */
export function useTrackRecords(symbols: string[]): Map<string, string> {
  const [records, setRecords] = useState<Map<string, string>>(new Map());
  const key = [...new Set(symbols)].sort().join(",");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const chunks: string[][] = [];
    const list = key.split(",");
    for (let i = 0; i < list.length; i += 40) chunks.push(list.slice(i, i + 40));
    Promise.all(chunks.map(c =>
      fetch(`/api/yahoo/track-records?symbols=${encodeURIComponent(c.join(","))}`)
        .then(r => (r.ok ? r.json() : { records: [] }))
        .catch(() => ({ records: [] })),
    )).then(results => {
      if (cancelled) return;
      const m = new Map<string, string>();
      for (const res of results) for (const r of res.records ?? []) if (r.text) m.set(r.symbol, r.text);
      setRecords(m);
    });
    return () => { cancelled = true; };
  }, [key]);

  return records;
}

export function TrackRecordText({ text }: { text?: string }) {
  if (!text) return null;
  return <div className="track-record">{text}</div>;
}
