import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <>
      <h1 className="px-5 py-4 font-display text-2xl font-extrabold">NŌTA</h1>
      <iframe
        src="/nota.html"
        title="NŌTA"
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          border: 0,
          zIndex: 80,
          background: "#090909",
        }}
      />
    </>
  );
}
