import { Studio } from './Studio';

export const metadata = { title: 'AI Studio' };

export default function StudioPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-extrabold">AI Studio</h1>
        <p className="text-sm text-ink-3">Upload a photo of your room. Restyle all of it, repaint just one area, or furnish an empty flat. No account needed.</p>
      </div>
      <Studio />
    </div>
  );
}
