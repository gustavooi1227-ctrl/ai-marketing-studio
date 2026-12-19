export default function Titulo({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold md:text-3xl">{titulo}</h1>
      {sub && <p className="mt-1 text-sm text-white/50">{sub}</p>}
    </div>
  );
}
