import Link from "next/link";
import { Wordmark } from "./landing/logo";

export default function Brand() {
  return <Link href="/" className="brand" aria-label="Concordat AI home"><Wordmark markSize={34}/></Link>;
}
