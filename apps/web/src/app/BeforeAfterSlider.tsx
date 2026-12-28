
"use client";

import { useState } from "react";

export default function BeforeAfterSlider() {
  const [position, setPosition] = useState(50);

  return (
    <section className="bg-[#173D2B] px-5 py-20 text-white">
      <div className="mx-auto max-w-6xl">

        {/* Heading */}
        <div className="mb-10 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#A9C5B1]">
            AI Room Transformation
          </p>

          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            See the Magic of Interior Design
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#DCE9DF]">
            Drag the slider and discover how an ordinary
            room can become a beautiful luxury space.
          </p>
        </div>

        {/* Slider */}
        <div className="relative mx-auto aspect-[16/10] w-full overflow-hidden rounded-2xl border-4 border-white/20 shadow-2xl">

          {/* AFTER IMAGE */}
          <img
            src="/img/luxury-room.jpg"
            alt="Luxury transformed living room"
            className="absolute inset-0 h-full w-full object-cover"
          />

          {/* BEFORE IMAGE */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{
              clipPath: `inset(0 ${100 - position}% 0 0)`
            }}
          >
            <img
              src="/img/empty-room.jpg"
              alt="Empty living room before transformation"
              className="h-full w-full object-cover"
            />
          </div>

          {/* Labels */}
          <span className="absolute left-4 top-4 rounded-md bg-[#173D2B] px-4 py-2 text-sm font-bold text-white shadow-lg">
            BEFORE
          </span>

          <span className="absolute right-4 top-4 rounded-md bg-white px-4 py-2 text-sm font-bold text-[#173D2B] shadow-lg">
            AFTER
          </span>

          {/* Divider */}
          <div
            className="pointer-events-none absolute bottom-0 top-0 z-10 w-1 bg-white"
            style={{ left: `${position}%` }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-[#173D2B] text-xl font-bold text-white shadow-xl">
              ↔
            </div>
          </div>

          {/* Drag Control */}
          <input
            type="range"
            min="0"
            max="100"
            value={position}
            onChange={(e) => setPosition(Number(e.target.value))}
            aria-label="Compare before and after room design"
            className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
          />

        </div>

        <p className="mt-5 text-center text-sm text-[#DCE9DF]">
          ← Drag to explore the transformation →
        </p>

      </div>
    </section>
  );
}
