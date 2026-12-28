/**
 * What "Works with Claude" shows in the hero folder: an illustrative MCP conversation.
 * Two compact columns on large screens so all of it sits above the pocket.
 */
export function ClaudeScene() {
  const posts = [
    { title: "Dark mode", votes: 269, status: "Planned", dot: "bg-[#F0A52B]" },
    { title: "CSV export for requests", votes: 88, status: "Review", dot: "bg-[#A855F7]" },
    { title: "Slack alerts per board", votes: 41, status: "Pending", dot: "bg-[#9AA0A8]" },
  ];
  const question = "rounded-2xl bg-[#EFEBDF] px-3.5 py-2 text-sm text-[#2A1D00]";

  return (
    <div
      role="img"
      aria-label="Claude listing the most voted feedback from Featul and drafting a changelog entry"
      className="flex h-full flex-col gap-3 bg-[#FAF9F6] p-4 text-left sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-[#2A1D00]">
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#D97757] text-sm text-white">✳</span>
          Claude
        </span>
        <span className="flex items-center gap-2 rounded-full border border-[#E8E2D2] bg-white px-3 py-1 text-[13px] text-[#5C5340]">
          <span className="size-2 rounded-full bg-[#2FBF6B]" />
          Featul connected
        </span>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col gap-1.5">
          <p className={`mb-1 self-end ${question}`}>What’s getting the most votes this week?</p>
          {posts.map((post) => (
            <div key={post.title} className="flex items-center gap-3 rounded-xl border border-[#E8E2D2] bg-white px-3.5 py-1.5">
              <span className={`size-2.5 shrink-0 rounded-full ${post.dot}`} />
              <span className="grow truncate text-sm font-medium text-[#202020]">{post.title}</span>
              <span className="hidden text-xs text-[#77705F] sm:block">{post.status}</span>
              <span className="text-[13px] font-bold text-[#2F7BD8]">{post.votes} votes</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5">
          <p className={`self-end ${question}`}>Draft a changelog entry for dark mode.</p>
          <div className="rounded-xl border border-[#E8E2D2] bg-white p-3.5">
            <p className="flex items-center justify-between gap-3 text-sm font-semibold text-[#202020]">
              Dark mode is here
              <span className="rounded-full bg-[#FFF1C7] px-2.5 py-0.5 text-xs font-semibold text-[#6B4F00]">Draft</span>
            </p>
            <p className="mt-1 text-[13px] leading-5 text-[#5C5340]">
              Switch themes from your profile menu. It follows your system setting by default.
            </p>
          </div>
          <p className="text-[13px] leading-5 text-[#3D382C]">Saved to your changelog. Publish it when it ships.</p>
        </div>
      </div>
    </div>
  );
}
