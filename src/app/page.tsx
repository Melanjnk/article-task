import { ReviewDashboard } from "@/components/review-dashboard";
import { processDemoQueue } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const queue = await processDemoQueue({
    checkDrivePublic: false,
    writeOutput: true,
  });

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <ReviewDashboard queue={queue} />
    </main>
  );
}
