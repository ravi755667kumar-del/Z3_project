export function WorkspaceMark({ kind }: { kind: string }) {
  if (kind === "gmail") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#4285f4" d="M6 15v24h7V20z" />
        <path fill="#34a853" d="M35 20v19h7V15z" />
        <path fill="#ea4335" d="m6 15 6-5 12 10 12-10 6 5-18 15z" />
        <path fill="#c5221f" d="M35 20v19h7V15z" />
        <path fill="#fbbc04" d="M6 15v24h7V20z" />
      </svg>
    );
  }
  if (kind === "meet") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#00832d" d="M8 13a4 4 0 0 1 4-4h17a4 4 0 0 1 4 4v6l9-6v22l-9-6v6a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" />
        <path fill="#2684fc" d="M8 13a4 4 0 0 1 4-4h9v15H8z" />
        <path fill="#00ac47" d="M21 9h8a4 4 0 0 1 4 4v6l-12 5z" />
        <path fill="#ffba00" d="m33 19 9-6v22l-9-6z" />
      </svg>
    );
  }
  if (kind === "drive") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#00832d" d="m15 7 8 0-13 23-4-7z" />
        <path fill="#0066da" d="m10 30 4 7h23l4-7z" />
        <path fill="#ffba00" d="M23 7h8l14 23h-8z" />
        <path fill="#ea4335" d="m31 7 14 23-4 7-14-23z" />
      </svg>
    );
  }
  if (kind === "docs") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#1a73e8" d="M11 6h18l10 10v25a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3" />
        <path fill="#669df6" d="M29 6v10h10z" />
        <path fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" d="M15 23h18M15 29h18M15 35h12" />
      </svg>
    );
  }
  if (kind === "sheets") {
    return (
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#188038" d="M11 6h18l10 10v25a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3" />
        <path fill="#34a853" d="M29 6v10h10z" />
        <path fill="none" stroke="#fff" strokeWidth="2.3" d="M15 22h18M15 28h18M15 34h18M21 20v17M27 20v17" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285f4" d="M11 8h26a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3" />
      <path fill="#ea4335" d="M11 8h26a3 3 0 0 1 3 3v5H8v-5a3 3 0 0 1 3-3" />
      <path fill="#fff" d="M8 16h32v5H8zM16 26h5v5h-5zm11 0h5v5h-5z" />
    </svg>
  );
}
