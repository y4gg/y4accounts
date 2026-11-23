export function BrandMark({ showName = true }: { showName?: boolean }) {
  return (
    <div className="brand" aria-label="Y4 Accounts">
      <span className="brand-mark">Y</span>
      {showName ? <span>Y4 Accounts</span> : null}
    </div>
  );
}
