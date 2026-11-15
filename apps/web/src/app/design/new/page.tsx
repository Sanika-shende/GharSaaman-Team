import { Suspense } from 'react';
import { NewProject } from './NewProject';

export const metadata = { title: 'New design' };

export default function NewDesignPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold">Start a new design</h1>
      <p className="mb-6 mt-1 text-sm text-ink-3">Step 1 of 3 · Floor plan → Room → Design</p>
      <Suspense>
        <NewProject />
      </Suspense>
    </div>
  );
}
