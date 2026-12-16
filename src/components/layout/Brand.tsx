import Link from "next/link";

export default function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="conexus-brand" aria-label={href === "/" ? "Conexus home" : "Conexus projects"}>
      <span aria-hidden="true">{"{"}</span>
      <span className="conexus-brand-name">conexus</span>
      <span aria-hidden="true">{"}"}</span>
    </Link>
  );
}
