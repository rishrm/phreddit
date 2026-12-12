const CONTENT = {
  connecting: {
    title: "Starting Phreddit",
    description: "Checking your session."
  },
  waking: {
    title: "Still connecting",
    description: "This is taking longer than usual. Please give it a moment."
  },
  error: {
    title: "Phreddit could not connect",
    description: "The discussion server is not responding right now."
  }
};

export default function BootstrapScreen({ phase, error, onRetry }) {
  const isError = phase === "error";
  const content = CONTENT[phase] || CONTENT.connecting;

  return (
    <main className="bootstrap-screen">
      <section className="bootstrap-panel" aria-labelledby="bootstrap-title">
        <p className="bootstrap-brand">phreddit</p>
        <div
          className="bootstrap-status"
          role={isError ? "alert" : "status"}
          aria-live={isError ? "assertive" : "polite"}
          aria-busy={!isError}
        >
          {!isError && <span className="bootstrap-spinner" aria-hidden="true" />}
          <h1 id="bootstrap-title">{content.title}</h1>
          <p>{error || content.description}</p>
          {isError && (
            <button type="button" onClick={onRetry}>
              Retry connection
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
