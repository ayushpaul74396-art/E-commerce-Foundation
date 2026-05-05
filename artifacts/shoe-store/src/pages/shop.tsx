import { useState, useEffect } from "react";
import { Link } from "wouter";
import { useListProducts, useListCategories, getListProductsQueryKey } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product/ProductCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SlidersHorizontal, ChevronDown } from "lucide-react";

const BRANDS = ["Nike", "Adidas", "Puma", "Reebok", "New Balance", "Converse", "Vans", "Skechers", "Bata", "Woodland", "Campus", "Clarks", "Crocs", "Birkenstock"];
const SIZES = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];
const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "discount", label: "Discount" },
  { value: "rating", label: "Rating" },
];

interface FiltersProps {
  filters: any;
  setFilters: (f: any) => void;
}

function FilterPanel({ filters, setFilters }: FiltersProps) {
  const { data: categories } = useListCategories();

  return (
    <div className="space-y-6">
      <div>
        <h4 className="font-bold text-xs uppercase tracking-wide text-gray-500 mb-3">Categories</h4>
        <div className="space-y-2">
          {(categories ?? []).map((cat: any) => (
            <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={filters.category === cat.slug}
                onCheckedChange={(checked) =>
                  setFilters({ ...filters, category: checked ? cat.slug : undefined, page: 1 })
                }
              />
              <span className="text-sm text-gray-700">{cat.name}</span>
              <span className="ml-auto text-xs text-gray-400">{cat.productCount}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-bold text-xs uppercase tracking-wide text-gray-500 mb-3">Price Range</h4>
        <Slider
          min={0}
          max={25000}
          step={500}
          value={[filters.minPrice ?? 0, filters.maxPrice ?? 25000]}
          onValueChange={([min, max]) =>
            setFilters({ ...filters, minPrice: min || undefined, maxPrice: max < 25000 ? max : undefined, page: 1 })
          }
          className="mb-2"
        />
        <div className="flex justify-between text-xs text-gray-500">
          <span>₹{(filters.minPrice ?? 0).toLocaleString("en-IN")}</span>
          <span>₹{(filters.maxPrice ?? 25000).toLocaleString("en-IN")}</span>
        </div>
      </div>

      <div>
        <h4 className="font-bold text-xs uppercase tracking-wide text-gray-500 mb-3">Brands</h4>
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {BRANDS.map((brand) => (
            <label key={brand} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={filters.brand === brand}
                onCheckedChange={(checked) =>
                  setFilters({ ...filters, brand: checked ? brand : undefined, page: 1 })
                }
              />
              <span className="text-sm text-gray-700">{brand}</span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-bold text-xs uppercase tracking-wide text-gray-500 mb-3">Sizes</h4>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((size) => (
            <button
              key={size}
              onClick={() =>
                setFilters({
                  ...filters,
                  sizes: filters.sizes === size ? undefined : size,
                  page: 1,
                })
              }
              className={`px-3 py-1.5 text-xs font-medium border rounded transition-colors ${
                filters.sizes === size
                  ? "border-primary bg-primary text-white"
                  : "border-gray-200 text-gray-700 hover:border-primary hover:text-primary"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-bold text-xs uppercase tracking-wide text-gray-500 mb-3">Min Discount</h4>
        <div className="flex flex-wrap gap-2">
          {[10, 20, 30, 40, 50].map((d) => (
            <button
              key={d}
              onClick={() =>
                setFilters({ ...filters, minDiscount: filters.minDiscount === d ? undefined : d, page: 1 })
              }
              className={`px-3 py-1.5 text-xs font-medium border rounded transition-colors ${
                filters.minDiscount === d
                  ? "border-primary bg-primary text-white"
                  : "border-gray-200 text-gray-700 hover:border-primary"
              }`}
            >
              {d}%+
            </button>
          ))}
        </div>
      </div>

      <Button
        variant="outline"
        className="w-full"
        onClick={() => setFilters({ page: 1 })}
      >
        Clear All Filters
      </Button>
    </div>
  );
}

interface ShopPageProps {
  defaultCategory?: string;
  defaultSearch?: string;
}

export function ShopPage({ defaultCategory, defaultSearch }: ShopPageProps) {
  const [filters, setFilters] = useState<any>({
    category: defaultCategory,
    search: defaultSearch,
    sortBy: "newest",
    page: 1,
    limit: 24,
  });

  useEffect(() => {
    setFilters((f: any) => ({ ...f, category: defaultCategory, search: defaultSearch, page: 1 }));
  }, [defaultCategory, defaultSearch]);

  const { data, isLoading } = useListProducts(
    {
      category: filters.category,
      brand: filters.brand,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
      sizes: filters.sizes,
      minDiscount: filters.minDiscount,
      minRating: filters.minRating,
      search: filters.search,
      sortBy: filters.sortBy,
      page: filters.page,
      limit: filters.limit,
    },
    {
      query: {
        queryKey: getListProductsQueryKey({
          category: filters.category,
          brand: filters.brand,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
          sizes: filters.sizes,
          minDiscount: filters.minDiscount,
          minRating: filters.minRating,
          search: filters.search,
          sortBy: filters.sortBy,
          page: filters.page,
          limit: filters.limit,
        }),
      },
    }
  );

  const products = data?.products ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-100 sticky top-16 z-30">
        <div className="container mx-auto px-4 h-12 flex items-center gap-4">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-2 text-sm font-semibold text-gray-700 h-8 px-3 border border-gray-200 rounded">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                FILTER
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle className="font-black uppercase tracking-wide">Filters</SheetTitle>
              </SheetHeader>
              <div className="mt-6">
                <FilterPanel filters={filters} setFilters={setFilters} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-gray-500 hidden sm:block">{total} products</span>
            <Select value={filters.sortBy} onValueChange={(v) => setFilters({ ...filters, sortBy: v, page: 1 })}>
              <SelectTrigger className="h-8 text-xs font-semibold w-44 border-gray-200">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value} className="text-xs">
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          <div className="hidden lg:block w-56 shrink-0">
            <div className="bg-white rounded-lg border border-gray-100 p-4 sticky top-28">
              <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4">Filters</h3>
              <FilterPanel filters={filters} setFilters={setFilters} />
            </div>
          </div>

          <div className="flex-1">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i}>
                    <Skeleton className="aspect-[4/3] w-full rounded-t-lg" />
                    <div className="p-3 space-y-1.5">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="text-6xl mb-4">👟</div>
                <h3 className="text-lg font-bold text-gray-900">No products found</h3>
                <p className="text-sm text-gray-500 mt-1">Try adjusting your filters</p>
                <Button onClick={() => setFilters({ page: 1 })} className="mt-4 bg-primary text-white">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {products.map((product: any) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filters.page <= 1}
                  onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-600">
                  Page {filters.page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={filters.page >= totalPages}
                  onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
