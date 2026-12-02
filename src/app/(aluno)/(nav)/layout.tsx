import { BottomNav } from "@/components/bottom-nav";

export default function NavLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <div className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-safe">{children}</div>
      <BottomNav />
    </>
  );
}
