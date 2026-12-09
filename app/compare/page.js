import "../landing/landing.css";
import "../upload/upload.css";
import "./compare.css";
import CompareWorkspace from "./compare-workspace";

export const metadata = { title: "Compare estimates | Resync" };

export default async function ComparePage({ searchParams }) {
  const { source, id } = await searchParams;
  return <CompareWorkspace comparisonId={typeof id === "string" ? id : null} isSample={source !== "upload" && !id} />;
}
