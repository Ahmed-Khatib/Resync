import { redirect } from "next/navigation";
import "../landing/landing.css";
import "../upload/upload.css";
import "./supplement.css";
import LiveSupplement from "./live-supplement";

export const metadata = { title: "Supplement request draft | Resync" };

export default async function SupplementPage({ searchParams }) {
  if (Object.keys(await searchParams).length) redirect("/supplement");
  return <LiveSupplement />;
}
