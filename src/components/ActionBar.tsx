interface Props {
  busyAction?: string;
  onSave: () => void;
  onTest: () => void;
  onDump: () => void;
}

export default function ActionBar({ busyAction, onSave, onTest, onDump }: Props) {
  const disabled = Boolean(busyAction);
  const dumping = busyAction?.toLowerCase().includes("dump");

  return (
    <section className="panel actions">
      <header className="panel__header">
        <div>
          <p className="eyebrow">Operations</p>
          <h2>Save, Test, Dump</h2>
          <p className="subtle">
            Save settings to disk, verify that credentials work, or generate a full SQL dump in
            one click.
          </p>
        </div>
      </header>

      <div className="button-row">
        <button className="btn ghost" onClick={onSave} disabled={disabled}>
          Save settings
        </button>
        <button className="btn" onClick={onTest} disabled={disabled}>
          Test connection
        </button>
        <button className="btn primary" onClick={onDump} disabled={disabled}>
          {dumping ? "Dumping..." : "Dump database"}
        </button>
      </div>

      {busyAction && <p className="hint">{busyAction}</p>}
    </section>
  );
}
