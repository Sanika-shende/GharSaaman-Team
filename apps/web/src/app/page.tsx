import Link from 'next/link'; 
import BeforeAfterSlider from "./BeforeAfterSlider";

export const metadata = {
  title: 'Home | GharSaaman',
  description:
    'Design, customize and furnish your dream home with GharSaaman.',
};

const categories = [
  {
    name: 'Living Room',
    image: '/img/sofa-wall.jpg',
    description: 'Create a welcoming space for everyone.',
  },
  {
    name: 'Bedroom',
    image: '/img/hero-evening.jpg',
    description: 'Design your perfect relaxing corner.',
  },
  {
    name: 'Home Decor',
    image: '/img/golden.jpg', 
    description: 'Add beautiful details to your home.',
  },
  { 
    name: 'Wall & Finishes',
    image: '/img/tv-wall.jpg',
    description: 'Give your interiors a fresh new look.',
  },
];

const features = [
  {
    number: '01',
    title: 'Plan Your Home',
    description: 'Create and organize your room layouts.',
  },
  {
    number: '02',
    title: 'Visualize in 3D',
    description: 'See how your design ideas look in 3D.',
  },
  {
    number: '03',
    title: 'AI Design Studio',
    description: 'Explore smart interior design possibilities.',
  },
  {
    number: '04',
    title: 'Customize Spaces',
    description: 'Personalize walls, floors and furniture.',
  },
  {
    number: '05',
    title: 'Shop Products',
    description: 'Discover furniture and home accessories.',
  },
  {
    number: '06',
    title: 'Manage Your Design',
    description: 'Keep your home projects organized.',
  },
];

export default function HomePage() {
  return (
    <div className="bg-white text-[#173D2B]">

      {/* HERO SECTION */}
      <section className="overflow-hidden bg-[#173D2B] text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">

            {/* LEFT CONTENT */}
            <div className="py-5">
              <p className="mb-6 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#DCE9DF]">
                Welcome to GharSaaman
              </p>

              <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
                Create a Home
                <span className="block text-[#A9C5B1]">
                  You Love Living In.
                </span>
              </h1>

              <p className="mt-6 max-w-md text-base leading-8 text-[#DCE9DF]">
                Design your spaces, explore inspiring interiors,
                visualize your ideas and find everything you need
                to create your dream home.
              </p>

              <div className="mt-9 flex flex-wrap gap-4">
                <Link
                  href="/design/new"
                  className="rounded-lg bg-white px-7 py-4 text-sm font-bold text-[#173D2B] transition hover:bg-[#EAF1EC]"
                >
                  Start Designing →
                </Link>

                <Link
                  href="/shop"
                  className="rounded-lg border border-white/50 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  Explore Shop
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap gap-8 border-t border-white/20 pt-7">
                <div>
                  <p className="text-xl font-extrabold">2D / 3D</p>
                  <p className="mt-1 text-xs text-[#C7D8CC]">
                    Visualization
                  </p>
                </div>

                <div>
                  <p className="text-xl font-extrabold">AI Studio</p>
                  <p className="mt-1 text-xs text-[#C7D8CC]">
                    Smart Design
                  </p>
                </div>

                <div>
                  <p className="text-xl font-extrabold">Shop</p>
                  <p className="mt-1 text-xs text-[#C7D8CC]">
                    Home Products
                  </p>
                </div>
              </div>
            </div>

            {/* RIGHT SIDE HERO IMAGE */}
            <div className="relative w-full">
              <div className="absolute -inset-3 rounded-3xl bg-[#668875]/30 blur-xl" />

              <div className="relative overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
                <img
                  src="/img/gharsaaman-hero.png"
                  alt="Luxury modern GharSaaman living room"
                  className="h-[360px] w-full object-cover object-center sm:h-[460px] lg:h-[540px]"
                />
              </div>

              <div className="absolute bottom-5 left-5 rounded-xl bg-white px-5 py-4 shadow-xl">
                <p className="text-sm font-bold text-[#173D2B]">
                  Your Home, Your Vision
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Plan. Design. Visualize.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* INTERIOR CATEGORIES */}
      <section className="bg-[#EAF1EC] px-5 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">

          <div className="mb-12 text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-[#668875]">
              Explore Ideas
            </p>

            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              Find Inspiration for Every Space
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-600">
              Discover beautiful interiors and create spaces
              that match your personality and lifestyle.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.name}
                href="/shop"
                className="group overflow-hidden rounded-2xl bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
              >
                <div className="overflow-hidden">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-60 w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                </div>

                <div className="p-5">
                  <h3 className="text-lg font-extrabold">
                    {category.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {category.description}
                  </p>

                  <span className="mt-4 inline-block text-sm font-bold text-[#668875]">
                    Explore Space →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* AI STUDIO */}
      <section className="bg-white px-5 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl items-center gap-12 md:grid-cols-2">

          <div className="relative">
            <img
              src="/img/style-modern-indian.gif"
              alt="Modern Indian interior design"
              className="h-[350px] w-full rounded-2xl object-cover shadow-xl sm:h-[430px]"
            />

            <div className="absolute -bottom-5 right-4 rounded-xl bg-[#EAF1EC] p-5 shadow-lg">
              <p className="font-bold text-[#173D2B]">
                Inspired by Your Style
              </p>

              <p className="mt-1 text-xs text-gray-600">
                Discover new possibilities.
              </p>
            </div>
          </div> 

          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-[#668875]">
              Smart Interior Design
            </p>

            <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
              Give Your Ideas a Beautiful New Look
            </h2>

            <p className="mt-5 leading-8 text-gray-600">
              Explore our AI Studio and discover new possibilities
              for your home interiors. Bring your ideas to life
              with a smarter design experience.
            </p>

            <Link
              href="/studio"
              className="mt-8 inline-block rounded-lg bg-[#173D2B] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#24563D]"
            >
              Explore AI Studio →
            </Link>
          </div>
        </div>
      </section>

      {/* BEFORE AND AFTER SLIDER */}
      <BeforeAfterSlider />
      
      {/* 3D VISUALIZATION SECTION */}
      <section className="overflow-hidden bg-[#F4F7F2] py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2">

          {/* LEFT CONTENT */}
          <div>
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#668875]">
              Experience Your Space
            </p>

            <h2 className="text-4xl font-bold leading-tight text-[#173D2B] sm:text-5xl">
              Visualize Your Home in 3D
            </h2>

            <p className="mt-6 max-w-lg text-lg leading-8 text-gray-600">
              Explore your dream living space from different angles.
              Experience your furniture, interiors and room design
              in a more realistic way.
            </p>

            <Link
              href="/design/new"
              className="mt-8 inline-flex rounded-full bg-[#173D2B] px-8 py-4 font-semibold text-white transition hover:bg-[#28563D]"
            >
              Start Designing
            </Link>
          </div> 

          {/* RIGHT SIDE - 3D ROOM IMAGE */}
          <div
            className="group relative mx-auto w-full max-w-2xl"
            style={{ perspective: "1200px" }}
          >
            <div className="overflow-hidden rounded-3xl shadow-2xl transition-transform duration-500 ease-out group-hover:[transform:rotateY(-8deg)_rotateX(4deg)_scale(1.03)]">
              <img
                src="/img/cutaway.jpg"
                alt="3D modern living room visualization"
                className="h-[350px] w-full object-cover sm:h-[460px]"
              />
            </div>

            {/* FLOATING LABEL */}
            <div className="absolute bottom-5 left-5 rounded-xl bg-white/95 px-5 py-3 shadow-lg">
              <p className="text-sm font-bold text-[#173D2B]">
                Interactive 3D Experience
              </p>

              <p className="text-xs text-gray-500">
                Move your cursor to explore
              </p>
            </div>
          </div>

        </div>
      </section>


      
      {/* WHY GHARSAAMAN - PREMIUM FEATURE SECTION */}
      <section className="bg-[#F4F7F2] px-5 py-24 sm:px-6">
        <div className="mx-auto max-w-7xl">

          {/* SECTION HEADING */}
          <div className="mb-14 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#668875]">
                The GharSaaman Experience
              </p>

              <h2 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight text-[#173D2B] sm:text-5xl">
                Everything Your Home Needs,
                <span className="block text-[#668875]">
                  All in One Place.
                </span>
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-gray-600">
              From planning your dream space to finding the perfect
              finishing touches, create a home that feels truly yours.
            </p>
          </div>

          {/* FEATURE IMAGE GRID */}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">

            {/* CARD 1 */}
            <Link
              href="/design/new"
              className="group relative min-h-[380px] overflow-hidden rounded-3xl shadow-sm lg:col-span-2"
            >
              <img
                src="/img/empty-room.jpg"
                alt="Home planning and room layout"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-8 text-white sm:p-10">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  01 / Planning
                </span>

                <h3 className="mt-3 text-3xl font-bold">
                  Plan Your Home
                </h3>

                <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
                  Create room layouts and bring your dream home
                  ideas to life.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Start Planning →
                </span>
              </div>
            </Link>

            {/* CARD 2 */}
            <Link
              href="/design/new"
              className="group relative min-h-[380px] overflow-hidden rounded-3xl shadow-sm"
            >
              <img
                src="/img/cutaway.jpg"
                alt="Three dimensional room visualization"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-7 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  02 / Visualization
                </span>

                <h3 className="mt-3 text-2xl font-bold">
                  Visualize in 3D
                </h3>

                <p className="mt-3 text-sm leading-6 text-white/85">
                  Explore your interior ideas in 3D.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Explore 3D →
                </span>
              </div>
            </Link>

            {/* CARD 3 */}
            <Link
              href="/studio"
              className="group relative min-h-[320px] overflow-hidden rounded-3xl shadow-sm"
            >
              <img
                src="/img/style-modern-indian.gif"
                alt="AI interior design studio"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-7 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  03 / Smart Design
                </span>

                <h3 className="mt-3 text-2xl font-bold">
                  AI Design Studio
                </h3>

                <p className="mt-3 text-sm leading-6 text-white/85">
                  Discover creative interior possibilities.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Explore AI Studio →
                </span>
              </div>
            </Link>

            {/* CARD 4 */}
            <Link
              href="/design/new"
              className="group relative min-h-[320px] overflow-hidden rounded-3xl shadow-sm"
            >
              <img
                src="/img/tv-wall.jpg"
                alt="Customized modern interior space"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-7 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  04 / Personalization
                </span>

                <h3 className="mt-3 text-2xl font-bold">
                  Customize Spaces
                </h3>

                <p className="mt-3 text-sm leading-6 text-white/85">
                  Make every corner reflect your style.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Customize Now →
                </span>
              </div>
            </Link>

            {/* CARD 5 */}
            <Link
              href="/shop"
              className="group relative min-h-[320px] overflow-hidden rounded-3xl shadow-sm"
            >
              <img
                src="/img/sofa-wall.jpg"
                alt="Furniture and home accessories"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-7 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  05 / Furniture
                </span>

                <h3 className="mt-3 text-2xl font-bold">
                  Shop Products
                </h3>

                <p className="mt-3 text-sm leading-6 text-white/85">
                  Find furniture and accessories for your home.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Explore Shop →
                </span>
              </div>
            </Link>

            {/* CARD 6 */}
            <Link
              href="/design"
              className="group relative min-h-[320px] overflow-hidden rounded-3xl shadow-sm lg:col-span-2"
            >
              <img
                src="/img/hero-evening.jpg"
                alt="Beautiful completed home interior"
                className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#10291D]/90 via-[#10291D]/20 to-transparent" />

              <div className="absolute bottom-0 left-0 p-8 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C7D8CC]">
                  06 / Your Projects
                </span>

                <h3 className="mt-3 text-2xl font-bold">
                  Manage Your Design
                </h3>

                <p className="mt-3 max-w-md text-sm leading-6 text-white/85">
                  Keep your home design projects organized
                  and bring every idea together.
                </p>

                <span className="mt-5 inline-block text-sm font-bold">
                  Explore Designs →
                </span>
              </div>
            </Link>

          </div>
        </div>
      </section>


      {/* FINAL CTA */}
      <section className="bg-[#668875] px-5 py-16 text-center text-white sm:px-6">
        <div className="mx-auto max-w-3xl">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
            Ready to Create Your Dream Home?
          </h2>

          <p className="mt-5 leading-7 text-white/90">
            Start planning, designing and discovering your
            perfect home with GharSaaman.
          </p>

          <Link
            href="/design/new"
            className="mt-8 inline-block rounded-lg bg-white px-8 py-4 text-sm font-bold text-[#173D2B] transition hover:bg-[#EAF1EC]"
          >
            Start Designing Now →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#173D2B] px-5 py-12 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">

          <div className="max-w-sm">
            <h2 className="font-display text-2xl font-extrabold">
              GharSaaman
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#DCE9DF]">
              Design your home, customize your space and discover
              everything you need in one place.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm font-semibold text-[#DCE9DF]">
            <Link href="/" className="hover:text-white">
              Home
            </Link>

            <Link href="/design" className="hover:text-white">
              Design
            </Link>

            <Link href="/studio" className="hover:text-white">
              AI Studio
            </Link>

            <Link href="/shop" className="hover:text-white">
              Shop
            </Link>

            <Link href="/login" className="hover:text-white">
              Login
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-white/20 pt-6 text-center text-xs text-[#DCE9DF]">
          © {new Date().getFullYear()} GharSaaman. All rights reserved.
        </div>
      </footer>

    </div>
  );
} 