import { FaceToggle } from "@/components/FaceToggle";

export function PageTitle({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-6 max-w-3xl sm:mb-10">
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
