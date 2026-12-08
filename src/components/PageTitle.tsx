import { FaceToggle } from "@/components/FaceToggle";

export function PageTitle({
  title,
  children,
  tight = false,
}: {
  title: string;
  children?: React.ReactNode;
  /** Less space below, for pages whose controls follow straight on. */
  tight?: boolean;
}) {
  return (
    <header className={`max-w-3xl ${tight ? "mb-5 sm:mb-6" : "mb-6 sm:mb-10"}`}>
      <h1 className="font-pixel text-[30px] leading-none sm:text-[56px]">
        <FaceToggle>{title}</FaceToggle>
      </h1>
      {children && (
        <div className="mt-3 text-[1.05rem] sm:mt-4 sm:text-[1.1rem] leading-relaxed text-ink-soft">
          {children}
        </div>
      )}
    </header>
  );
}
