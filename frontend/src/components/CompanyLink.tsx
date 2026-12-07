import { companyHash } from "./viewHash";

/** Company name that links to its own page (#aksje-SYMBOL). A real link, so middle-click and keyboard work. */
export default function CompanyLink({ symbol, name }: { symbol: string; name: string }) {
  return (
    <a className="box-name stock-link" href={companyHash(symbol)} title={`${name} – vis selskapsside`}>
      {name}
    </a>
  );
}
