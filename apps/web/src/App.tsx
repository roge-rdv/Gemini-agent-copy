import { FormEvent, useEffect, useMemo, useState } from "react";

type Generation = {
  id: string;
  createdAt: string;
  mediaFileName: string;
  mediaMimeType: string;
  context: {
    goal: string;
    audience: string;
    cta: string;
    hashtags: string[];
    tone: string;
  };
  outputs: {
    x: string;
    previews: string;
    bot: string;
  };
  analysisSummary: string;
  metrics: {
    clicks: number;
    engagement: number;
  };
};

const API_URL = "http://localhost:3001";

export const App = () => {
  const [file, setFile] = useState<File | null>(null);
  const [goal, setGoal] = useState("");
  const [audience, setAudience] = useState("");
  const [cta, setCta] = useState("");
  const [hashtags, setHashtags] = useState("#marketing #copy");
  const [tone, setTone] = useState("pt-br humanizado provocativo");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [current, setCurrent] = useState<Generation | null>(null);
  const [history, setHistory] = useState<Generation[]>([]);

  const canSubmit = useMemo(() => {
    return Boolean(file && goal.trim() && audience.trim() && cta.trim());
  }, [file, goal, audience, cta]);

  const fetchHistory = async () => {
    const response = await fetch(`${API_URL}/api/generations`);
    if (!response.ok) return;
    const data = (await response.json()) as Generation[];
    setHistory(data);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) return;

    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.append("media", file);
    formData.append("goal", goal);
    formData.append("audience", audience);
    formData.append("cta", cta);
    formData.append("hashtags", hashtags);
    formData.append("tone", tone);

    try {
      const response = await fetch(`${API_URL}/api/generate`, {
        method: "POST",
        body: formData
      });

      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error ? JSON.stringify(body.error) : "Failed to generate");
      }

      const data = (await response.json()) as Generation;
      setCurrent(data);
      await fetchHistory();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Unknown error";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (value: string) => {
    await navigator.clipboard.writeText(value);
  };

  const saveMetrics = async (id: string, clicks: number, engagement: number) => {
    await fetch(`${API_URL}/api/generations/${id}/metrics`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clicks, engagement })
    });
    await fetchHistory();
  };

  return (
    <main className="layout">
      <section className="panel hero">
        <h1>Gemini Copy Agent</h1>
        <p>Interprete imagem ou video e gere copy final com contexto para X, canal de previas e uso em bot.</p>
      </section>

      <section className="panel grid">
        <form onSubmit={onSubmit} className="form">
          <label>
            Midia
            <input
              type="file"
              accept="image/*,video/*"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
              required
            />
          </label>

          <label>
            Objetivo
            <textarea value={goal} onChange={(event) => setGoal(event.target.value)} required />
          </label>

          <label>
            Publico alvo
            <textarea value={audience} onChange={(event) => setAudience(event.target.value)} required />
          </label>

          <label>
            CTA
            <input value={cta} onChange={(event) => setCta(event.target.value)} required />
          </label>

          <label>
            Hashtags
            <input value={hashtags} onChange={(event) => setHashtags(event.target.value)} />
          </label>

          <label>
            Tom
            <input value={tone} onChange={(event) => setTone(event.target.value)} />
          </label>

          <button type="submit" disabled={!canSubmit || loading}>
            {loading ? "Gerando..." : "Gerar copy final"}
          </button>

          {error && <p className="error">{error}</p>}
        </form>

        <div className="output">
          <h2>Resultado atual</h2>
          {!current && <p>Gere um copy para ver os resultados aqui.</p>}
          {current && (
            <>
              <article>
                <h3>Analise da midia</h3>
                <p>{current.analysisSummary}</p>
              </article>
              <article>
                <h3>Copy X</h3>
                <pre>{current.outputs.x}</pre>
                <button onClick={() => copyText(current.outputs.x)}>Copiar X</button>
              </article>
              <article>
                <h3>Copy Previews</h3>
                <pre>{current.outputs.previews}</pre>
                <button onClick={() => copyText(current.outputs.previews)}>Copiar previews</button>
              </article>
              <article>
                <h3>Copy Bot</h3>
                <pre>{current.outputs.bot}</pre>
                <button onClick={() => copyText(current.outputs.bot)}>Copiar bot</button>
              </article>
            </>
          )}
        </div>
      </section>

      <section className="panel">
        <h2>Historico e aprendizado</h2>
        <div className="history">
          {history.length === 0 && <p>Sem geracoes ainda.</p>}
          {history.map((item) => (
            <div className="history-card" key={item.id}>
              <header>
                <strong>{item.mediaFileName}</strong>
                <span>{new Date(item.createdAt).toLocaleString()}</span>
              </header>
              <p>{item.outputs.x}</p>
              <div className="metrics">
                <span>Clicks: {item.metrics.clicks}</span>
                <span>Engagement: {item.metrics.engagement}</span>
                <button
                  onClick={() =>
                    saveMetrics(
                      item.id,
                      item.metrics.clicks + 1,
                      Number((item.metrics.engagement + 0.01).toFixed(2))
                    )
                  }
                >
                  Simular performance +
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};
