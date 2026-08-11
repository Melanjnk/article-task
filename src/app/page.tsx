import { ReviewDashboard } from "@/components/review-dashboard";
import { processArticle } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await processArticle({
    preferLiveGoogleDoc: true,
    checkDrivePublic: true,
    writeOutput: true,
  });

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <ReviewDashboard data={data} />
    </main>
  );
}
