// Spinner for lazy chunks, in the same style as the boot spinner.
export default function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex justify-center py-12">
      <span
        aria-hidden="true"
        className="size-8 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-[spin_3s_linear_infinite]"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
