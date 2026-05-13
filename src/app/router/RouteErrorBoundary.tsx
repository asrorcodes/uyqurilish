import { useEffect } from "react";
import {
  useRouteError,
  isRouteErrorResponse,
  useNavigate,
} from "react-router-dom";

const RELOAD_FLAG = "uyqurilish:chunk-reload";

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  // "Failed to fetch dynamically imported module" — chunk юкланмади
  // (одатда янги deploy'дан кейин эски index.html эски hash'ли файлни сўрайди).
  const isChunkError =
    error instanceof Error &&
    (error.message.includes("Failed to fetch dynamically imported module") ||
      error.message.includes("Importing a module script failed") ||
      error.message.includes("error loading dynamically imported module") ||
      error.message.includes("Unable to preload CSS"));

  const is404 = isRouteErrorResponse(error) && error.status === 404;

  useEffect(() => {
    if (!isChunkError) return;
    if (typeof window === "undefined") return;
    // Биринчи марта учраса — жим reload (фойдаланувчи нима бўлганини ҳам сезмайди).
    if (!window.sessionStorage.getItem(RELOAD_FLAG)) {
      window.sessionStorage.setItem(RELOAD_FLAG, "1");
      window.location.reload();
    }
  }, [isChunkError]);

  if (isChunkError) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>⏳</div>
          <h1 style={styles.title}>Янгиланмоқда…</h1>
          <p style={styles.description}>
            Илова янги версияга ўтмоқда. Бир неча сониядан сўнг ўзи қайта
            юкланади.
          </p>
          <button
            style={styles.btn}
            onClick={() => {
              window.sessionStorage.removeItem(RELOAD_FLAG);
              window.location.reload();
            }}
          >
            Ҳозир янгилаш
          </button>
        </div>
      </div>
    );
  }

  if (is404) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>🔍</div>
          <h1 style={styles.title}>404 — Саҳифа топилмади</h1>
          <p style={styles.description}>
            Сиз киришга уринаётган саҳифа мавжуд эмас.
          </p>
          <button style={styles.btn} onClick={() => navigate("/")}>
            Бош саҳифага қайтиш
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.icon}>❌</div>
        <h1 style={styles.title}>Хатолик юз берди</h1>
        <p style={styles.description}>
          {error instanceof Error ? error.message : "Номаълум хатолик"}
        </p>
        <button style={styles.btn} onClick={() => navigate("/")}>
          Бош саҳифага қайтиш
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "#f5f6fa",
  },
  card: {
    background: "#fff",
    borderRadius: 16,
    padding: "48px 40px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
    textAlign: "center",
    maxWidth: 420,
    width: "100%",
  },
  icon: {
    fontSize: 56,
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 700,
    color: "#1a1a2e",
    margin: "0 0 12px",
  },
  description: {
    fontSize: 15,
    color: "#6b7280",
    marginBottom: 28,
    lineHeight: 1.6,
  },
  btn: {
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    borderRadius: 8,
    padding: "12px 28px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  },
};
