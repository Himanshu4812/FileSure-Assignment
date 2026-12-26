interface FooterProps {
  sourceNote: string | null;
  totalRaw: number;
  totalUnique: number;
}

export function Footer({ sourceNote, totalRaw, totalUnique }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="proto-wrap foot">
        <div className="guarantee">
          <b>Transparent Processing Guarantee</b>
          Every number on this page comes straight from the loaded filings (
          {totalRaw} raw records, {totalUnique} unique). Source rows are never
          deleted, missing years are never invented, and anomalies are flagged
          instead of silently changed.
          {sourceNote && (
            <>
              <br />
              <span className="foot-note">Dataset note: {sourceNote}</span>
            </>
          )}
        </div>

        <div className="sig">
          Built for FileSure
          <br />
          A Company&apos;s Story
          <br />
          <a href="#top">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
