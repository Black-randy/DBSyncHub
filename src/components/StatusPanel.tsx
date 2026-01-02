interface Props {
  status?: string;
  error?: string;
  dumpPath?: string;
}

export default function StatusPanel({ status, error, dumpPath }: Props) {
  if (!status && !error && !dumpPath) return null;

  return (
    <section className="panel status">
      <header className="panel__header">
        <div>
          <p className="eyebrow">Status</p>
          <h2>Latest update</h2>
        </div>
      </header>

      {status && <p className="status__message">{status}</p>}
      {error && <p className="status__error">{error}</p>}
      {dumpPath && (
        <p className="status__message">
          Dump saved at <span className="status__path">{dumpPath}</span>
        </p>
      )}
    </section>
  );
}
