export default function Loading() {
  return (
    <div style={{
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      minHeight: "calc(100vh - 64px)", // Assuming NavBar is roughly 64px
      background: "#090909",
      color: "#e4e4e7",
      fontFamily: "monospace",
      flexDirection: "column",
      gap: 16
    }}>
      <div style={{
        width: 32,
        height: 32,
        border: "2px solid #27272a",
        borderTop: "2px solid #e4e4e7",
        borderRadius: "50%",
        animation: "spin 1s linear infinite"
      }} />
      <div style={{ fontSize: 10, letterSpacing: "0.2em", color: "#71717a" }}>
        LOADING...
      </div>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
