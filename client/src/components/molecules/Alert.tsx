export function Alert({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-destructive rounded-lg border border-current px-4 py-3 font-medium">
      {children}
    </p>
  );
}
