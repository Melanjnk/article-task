import type { ArticleImage } from "@/domain/article";

function publicLabel(value: ArticleImage["isPublic"]): string {
  if (value === true) return "yes";
  if (value === false) return "no";
  return "unknown";
}

export function ImageReview({ images }: { images: ArticleImage[] }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-800">Image validation</h2>
      <div className="mt-3 space-y-3">
        {images.map((image) => (
          <article
            key={`${image.label}-${image.url}`}
            className="rounded-md border border-slate-100 bg-slate-50 p-3 text-sm"
          >
            <div className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.previewUrl ?? image.url}
                alt={image.alt || image.label || "Article image"}
                className="h-16 w-20 shrink-0 rounded border border-slate-200 object-cover bg-white"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-900">
                    {image.label ?? "Image"}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs">
                    Google Drive: {image.isGoogleDrive ? "yes" : "no"}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs">
                    Local media: {image.isLocalMedia ? "yes" : "no"}
                  </span>
                  <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs">
                    Public access: {publicLabel(image.isPublic)}
                  </span>
                </div>
                <p className="mt-2 break-all text-xs text-slate-600">{image.url}</p>
                {image.driveFileId ? (
                  <p className="mt-1 text-xs text-slate-500">
                    File ID: {image.driveFileId}
                  </p>
                ) : null}
                <p className="mt-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Alt text
                  </span>
                  <br />
                  <span className="text-slate-900">{image.alt || "—"}</span>
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
