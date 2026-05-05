import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useGetTrendingProducts, useGetDealProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";

const HERO_SLIDES = [
  {
    title: "Step Into Style",
    subtitle: "The biggest names in footwear. Up to 60% off.",
    cta: "Shop Now",
    href: "/category/sports",
    bg: "from-gray-900 via-gray-800 to-gray-900",
    accent: "#ff3f6c",
    img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1200&q=80",
  },
  {
    title: "Run Further, Run Better",
    subtitle: "Premium running shoes from Nike, Adidas & more.",
    cta: "Explore Running",
    href: "/category/sports",
    bg: "from-blue-900 via-blue-800 to-indigo-900",
    accent: "#60a5fa",
    img: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=1200&q=80",
  },
  {
    title: "New Season, New Kicks",
    subtitle: "Fresh arrivals every week. Be the first to own them.",
    cta: "What's New",
    href: "/category/casual",
    bg: "from-rose-900 via-pink-900 to-rose-900",
    accent: "#ff3f6c",
    img: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=1200&q=80",
  },
];

const CATEGORY_PILLS = [
  { name: "Men", href: "/category/mens", emoji: "👟" },
  { name: "Women", href: "/category/womens", emoji: "👠" },
  { name: "Sports", href: "/category/sports", emoji: "🏃" },
  { name: "Casual", href: "/category/casual", emoji: "😎" },
  { name: "Kids", href: "/category/kids", emoji: "👶" },
  { name: "Formal", href: "/category/formal", emoji: "💼" },
  { name: "Sandals", href: "/category/sandals", emoji: "🩴" },
  { name: "Sale", href: "/category/sports", emoji: "🔥" },
];

function HeroCarousel() {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setCurrent((c) => (c + 1) % HERO_SLIDES.length), 5000);
    return () => clearInterval(t);
  }, []);

  const slide = HERO_SLIDES[current];

  return (
    <div className="relative w-full h-[300px] sm:h-[420px] overflow-hidden rounded-none">
      <div
        className={`absolute inset-0 bg-gradient-to-r ${slide.bg} transition-all duration-700`}
      >
        <img
          src={slide.img}
          alt={slide.title}
          className="absolute right-0 top-0 h-full w-1/2 object-cover object-center opacity-30 mix-blend-luminosity"
        />
      </div>
      <div className="relative z-10 flex flex-col justify-center h-full px-8 sm:px-16 max-w-2xl">
        <p className="text-[10px] sm:text-xs tracking-widest uppercase font-bold mb-2" style={{ color: slide.accent }}>
          StepStyle Exclusive
        </p>
        <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">{slide.title}</h1>
        <p className="text-sm sm:text-base text-white/70 mt-2 max-w-md">{slide.subtitle}</p>
        <Link href={slide.href}>
          <Button className="mt-6 w-fit font-bold text-sm px-8 py-5 rounded-none" style={{ backgroundColor: slide.accent, color: "white" }}>
            {slide.cta}
          </Button>
        </Link>
      </div>

      <div className="absolute bottom-4 right-4 flex gap-1.5 z-10">
        {HERO_SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`h-1.5 rounded-full transition-all ${i === current ? "w-6 bg-white" : "w-1.5 bg-white/40"}`}
          />
        ))}
      </div>

      <button
        onClick={() => setCurrent((c) => (c - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
        className="absolute left-2 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 transition"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={() => setCurrent((c) => (c + 1) % HERO_SLIDES.length)}
        className="absolute right-2 top-1/2 -translate-y-1/2 z-10 h-8 w-8 rounded-full bg-black/30 text-white flex items-center justify-center hover:bg-black/50 transition"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

function ProductRail({ title, href, products, isLoading }: any) {
  return (
    <section className="py-6">
      <div className="flex items-center justify-between mb-4 px-4">
        <h2 className="text-lg font-black uppercase tracking-wide text-gray-900">{title}</h2>
        <Link href={href} className="text-primary text-sm font-bold flex items-center gap-1 hover:underline">
          VIEW ALL <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto px-4 pb-2 no-scrollbar snap-x snap-mandatory">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="shrink-0 w-[180px] sm:w-[220px] snap-start">
                <Skeleton className="aspect-[4/3] w-full rounded-t-lg" />
                <div className="p-3 space-y-1.5">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ))
          : (products ?? []).map((p: any) => (
              <div key={p.id} className="shrink-0 w-[180px] sm:w-[220px] snap-start">
                <ProductCard product={p} />
              </div>
            ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const { data: trending, isLoading: trendingLoading } = useGetTrendingProducts({ limit: 12 });
  const { data: deals, isLoading: dealsLoading } = useGetDealProducts({ limit: 12 });
  const { data: categories } = useListCategories();

  return (
    <div className="bg-white min-h-screen">
          <HeroCarousel />

          <div className="container mx-auto">
            <div className="px-4 py-6">
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {CATEGORY_PILLS.map((cat) => (
                  <Link key={cat.name} href={cat.href} className="shrink-0">
                    <div className="flex flex-col items-center gap-1.5 w-16 group">
                      <div className="h-14 w-14 rounded-full border-2 border-gray-100 bg-gray-50 flex items-center justify-center text-2xl group-hover:border-primary transition-colors">
                        {cat.emoji}
                      </div>
                      <span className="text-[10px] font-semibold text-gray-700 uppercase">{cat.name}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <ProductRail title="Trending Now" href="/shop" products={trending} isLoading={trendingLoading} />

            <div className="mx-4 my-2 rounded-xl bg-gradient-to-r from-primary/10 to-rose-100 p-6 flex items-center justify-between overflow-hidden relative">
              <div>
                <p className="text-xs font-bold text-primary uppercase tracking-widest">Limited Time</p>
                <h3 className="text-2xl font-black text-gray-900 mt-1">Deals of the Day</h3>
                <p className="text-sm text-gray-600 mt-1">Up to 45% off on top brands</p>
                <Link href="/shop?sortBy=discount">
                  <Button className="mt-3 bg-primary hover:bg-primary/90 text-white font-bold text-xs px-4 py-2 h-8 rounded">
                    GRAB DEALS
                  </Button>
                </Link>
              </div>
              <div className="text-7xl absolute right-6 opacity-20">🔥</div>
            </div>

            <ProductRail title="Deals of the Day" href="/shop?sortBy=discount" products={deals} isLoading={dealsLoading} />

            <div className="mx-4 my-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(categories ?? []).slice(0, 4).map((cat: any) => (
                <Link key={cat.id} href={`/category/${cat.slug}`}>
                  <div className="border border-gray-100 rounded-lg p-4 text-center hover:border-primary hover:shadow-sm transition-all cursor-pointer">
                    <p className="font-bold text-sm text-gray-900">{cat.name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{cat.productCount} products</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-0 border-t border-gray-100 mt-4">
              {[
                { label: "Free Delivery", sub: "On orders above ₹499", icon: "🚚" },
                { label: "Easy Returns", sub: "7-day return policy", icon: "↩️" },
                { label: "Secure Payments", sub: "100% safe checkout", icon: "🔒" },
              ].map((f) => (
                <div key={f.label} className="flex flex-col items-center justify-center py-6 text-center border-r border-gray-100 last:border-r-0">
                  <span className="text-2xl mb-1">{f.icon}</span>
                  <p className="text-xs font-bold text-gray-900">{f.label}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{f.sub}</p>
                </div>
              ))}
            </div>
          </div>
    </div>
  );
}
