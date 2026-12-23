/** En-tête de section : surtitre avec losange, titre, sous-titre. */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  tone = "clair",
  id,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  tone?: "clair" | "sombre";
  id?: string;
}) {
  const sombre = tone === "sombre";
  return (
    <div className="mx-auto max-w-2xl text-center">
      {eyebrow && (
        <p className={`surtitre ${sombre ? "text-or!" : ""}`}>
          <span className="losange text-[0.5rem] text-or" />
          {eyebrow}
          <span className="losange text-[0.5rem] text-or" />
        </p>
      )}
      <h2 id={id} className={`mt-3 font-display text-3xl font-bold md:text-4xl ${sombre ? "text-creme" : "text-vert"}`}>
        {title}
      </h2>
      {subtitle && <p className={`mt-4 text-base md:text-lg ${sombre ? "text-creme/80" : "text-vert-texte/85"}`}>{subtitle}</p>}
    </div>
  );
}
