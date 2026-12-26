"use client";

// The last resort: replaces the whole page, so it cannot use the site's own frame or styles
export default function GlobalError() {
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", color: "#173A00", background: "#FFFBE6", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center" }}>
        <title>Something went wrong | Breeze & Grains</title>
        <main style={{ padding: 24 }}>
          <h1>Something went wrong</h1>
          <p>Sorry, the website stopped working. If you were paying, please check your profile before paying again.</p>
          {/* A full reload on purpose: the running page is broken */}
          <button type="button" onClick={() => window.location.reload()} style={{ padding: "10px 24px", border: 0, borderRadius: 12, background: "#594B00", color: "#fff", fontSize: 16, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
