import Experience from "@/components/Experience";

export default function LunarMission() {
  return (
    <>
      <Experience />
      <noscript>
        <div className="screen" style={{ zIndex: 999 }}>
          This rover needs JavaScript. <a href="/">Back to the desk</a>
          <a href="/resume">Résumé</a>
          <a href="/contact">Contact</a>
        </div>
      </noscript>
    </>
  );
}
