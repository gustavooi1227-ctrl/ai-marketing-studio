export function Documento({ titulo, atualizado, children }: { titulo: string; atualizado: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 text-sm leading-relaxed text-suave [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-base [&_h2]:font-medium [&_h2]:text-texto [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3">
      <h1 className="text-3xl font-semibold tracking-tight text-texto md:text-4xl">{titulo}</h1>
      <p className="mt-2 text-xs">Última atualização: {atualizado}</p>
      <p className="mt-6 rounded-lg border border-linha bg-grafite p-3 text-xs">
        Versão inicial, válida para o modo local sem conta. Será revisada por advogado antes da abertura das assinaturas.
      </p>
      {children}
    </article>
  );
}
