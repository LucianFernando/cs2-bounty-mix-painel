import { Component } from "react";

export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 40,
            color: "#e4e4e7",
            background: "#040406",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h1 style={{ fontSize: 24, fontWeight: 900, marginBottom: 12 }}>
            Algo deu errado
          </h1>
          <pre
            style={{
              fontSize: 13,
              color: "#a1a1aa",
              marginBottom: 24,
              maxWidth: 600,
              wordBreak: "break-word",
            }}
          >
            {this.state.error.message}
          </pre>
          <button
            onClick={() => {
              localStorage.removeItem("cs2-bounty-state");
              window.location.reload();
            }}
            style={{
              background: "#6d28ff",
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "12px 24px",
              fontWeight: 900,
              fontSize: 12,
              textTransform: "uppercase",
              letterSpacing: "0.2em",
              cursor: "pointer",
            }}
          >
            Resetar dados e recarregar
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
