import type { ErrorComponentProps } from "@tanstack/react-router";

export function AppErrorComponent({ reset }: ErrorComponentProps) {
  return (
    <main className="mx-auto max-w-xl p-8 text-ink">
      <h1 className="mb-4 text-3xl">Не удалось открыть атлас</h1>
      <p className="mb-4">Попробуйте загрузить страницу ещё раз.</p>
      <button type="button" className="rounded-xl bg-accent px-4 py-3 text-accent-ink" onClick={reset}>Повторить</button>
    </main>
  );
}
