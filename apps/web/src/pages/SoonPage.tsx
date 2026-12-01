export function SoonPage({ title, text }: { title: string; text: string }) {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-balance">{title}</h1>
      <p className="text-muted-foreground">{text}</p>
    </section>
  );
}
