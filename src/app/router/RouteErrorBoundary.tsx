import {
  useRouteError,
  isRouteErrorResponse,
  useNavigate,
} from "react-router-dom";

export default function RouteErrorBoundary() {
  const error = useRouteError();
  const navigate = useNavigate();

  // "Failed to fetch dynamically imported module" — chunk yuklanmadi (deploy'dan keyin bo'lishi mumkin)
  const isChunkError =
    error instanceof Error &&
    (error.message.includes("Failed to fetch dynamically imported module") ||
      error.message.includes("Importing a module script failed"));

  const is404 = isRouteErrorResponse(error) && error.status === 404;

  if (isChunkError) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <div style={styles.icon}>⚠️</div>
          <h1 style={styles.title}>Sahifa yuklanmadi</h1>
          <p style={styles.description}>
            Yangi versiya chiqarilgan bo'lishi mumkin. Sahifani yangilang.
          </p>
          <button style={styles.btn} onClick={() => window.location.reload()}>
            Yangilash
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
          <h1 style={styles.title}>404 — Sahifa topilmadi</h1>
          <p style={styles.description}>
            Siz kirishga urinayotgan sahifa mavjud emas.
          </p>
          <button style={styles.btn} onClick={() => navigate("/")}>
            Bosh sahifaga qaytish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.icon}>❌</div>
        <h1 style={styles.title}>Xatolik yuz berdi</h1>
        <p style={styles.description}>
          {error instanceof Error ? error.message : "Noma'lum xatolik"}
        </p>
        <button style={styles.btn} onClick={() => navigate("/")}>
          Bosh sahifaga qaytish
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
