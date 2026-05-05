import { useState } from "react";
import { useRoute, Link } from "wouter";
import { useUser } from "@clerk/react";
import {
  useGetProduct,
  useGetSimilarProducts,
  useListProductReviews,
  useAddToCart,
  useAddToWishlist,
  useGetWishlist,
  useCreateProductReview,
  getGetProductQueryKey,
  getGetSimilarProductsQueryKey,
  getListProductReviewsQueryKey,
  getGetWishlistQueryKey,
} from "@workspace/api-client-react";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Heart,
  ShoppingBag,
  Star,
  Truck,
  RotateCcw,
  Shield,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";

function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${i < Math.round(rating) ? "fill-yellow-400 text-yellow-400" : "text-gray-200 fill-gray-200"}`}
        />
      ))}
    </div>
  );
}

function RatingBar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-600 w-8 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full bg-green-500 rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-500 w-6 text-right">{count}</span>
    </div>
  );
}

export function ProductDetailPage() {
  const [, params] = useRoute("/product/:id");
  const productId = parseInt(params?.id ?? "0", 10);
  const { user } = useUser();
  const { toast } = useToast();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [currentImg, setCurrentImg] = useState(0);
  const [pincode, setPincode] = useState("");
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", content: "" });
  const [showReviewForm, setShowReviewForm] = useState(false);

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { enabled: !!productId, queryKey: getGetProductQueryKey(productId) },
  });

  const { data: similar } = useGetSimilarProducts(productId, { limit: 8 }, {
    query: { enabled: !!productId, queryKey: getGetSimilarProductsQueryKey(productId) },
  });

  const { data: reviewsData, refetch: refetchReviews } = useListProductReviews(productId, { page: 1, limit: 10 }, {
    query: { enabled: !!productId, queryKey: getListProductReviewsQueryKey(productId) },
  });

  const { data: wishlist } = useGetWishlist({ query: { enabled: !!user, queryKey: getGetWishlistQueryKey() } });
  const addToCart = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const createReview = useCreateProductReview();

  const inWishlist = wishlist?.items?.some((item: any) => item.productId === productId);

  const handleAddToCart = () => {
    if (!user) {
      toast({ title: "Sign in to continue", description: "Please login to add items to bag" });
      return;
    }
    addToCart.mutate(
      { data: { productId, quantity: 1, size: selectedSize ?? undefined, color: selectedColor ?? undefined } },
      {
        onSuccess: () => toast({ title: "Added to bag!", description: product?.title }),
        onError: () => toast({ title: "Failed to add to bag", variant: "destructive" }),
      }
    );
  };

  const handleWishlist = () => {
    if (!user) {
      toast({ title: "Sign in to wishlist" });
      return;
    }
    addToWishlist.mutate(
      { data: { productId } },
      { onSuccess: () => toast({ title: "Added to wishlist!" }) }
    );
  };

  const handleSubmitReview = () => {
    if (!user) {
      toast({ title: "Sign in to review" });
      return;
    }
    createReview.mutate(
      { id: productId, data: reviewForm },
      {
        onSuccess: () => {
          toast({ title: "Review submitted!" });
          setShowReviewForm(false);
          setReviewForm({ rating: 5, title: "", content: "" });
          refetchReviews();
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="aspect-square rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const images = product.images?.length > 0 ? product.images : ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80"];
  const finalPrice = Math.round(product.basePrice * (1 - product.discountPercent / 100));
  const variants = (product as any).variants ?? [];
  const sizes: string[] = [...new Set<string>(variants.map((v: any) => String(v.size ?? "")))].filter(Boolean);
  const colors: string[] = [...new Set<string>(variants.map((v: any) => String(v.color ?? "")))].filter(Boolean);
  const highlights = (product as any).highlights as string[] ?? [];
  const specs = (product as any).specifications as Record<string, string> ?? {};
  const ratingBreakdown = (product as any).ratingBreakdown ?? {};
  const reviews = reviewsData?.reviews ?? [];
  const totalReviews = reviewsData?.total ?? 0;

  return (
    <div className="bg-white min-h-screen">
      <div className="container mx-auto px-4 py-4 sm:py-8">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="lg:w-[480px] shrink-0">
            <div className="relative aspect-square bg-gray-50 rounded-xl overflow-hidden">
              <img
                src={images[currentImg]}
                alt={product.title}
                className="w-full h-full object-cover mix-blend-multiply"
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImg((c) => (c - 1 + images.length) % images.length)}
                    className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white shadow flex items-center justify-center hover:shadow-md"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setCurrentImg((c) => (c + 1) % images.length)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-white shadow flex items-center justify-center hover:shadow-md"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div className="flex gap-2 mt-3 overflow-x-auto">
                {images.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentImg(i)}
                    className={`shrink-0 h-16 w-16 rounded-lg border-2 overflow-hidden transition-all ${
                      i === currentImg ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover mix-blend-multiply" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold">{product.categoryName}</p>
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 mt-1 leading-tight">{product.title}</h1>
            <p className="text-gray-500 font-semibold mt-0.5">{product.brand}</p>

            {(product.averageRating ?? 0) > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex items-center bg-green-600 text-white text-xs font-bold px-2 py-1 rounded gap-1">
                  <span>{(product.averageRating ?? 0).toFixed(1)}</span>
                  <Star className="h-3 w-3 fill-white" />
                </div>
                <span className="text-sm text-gray-500">{product.reviewCount} ratings</span>
              </div>
            )}

            <div className="flex items-baseline gap-3 mt-4">
              <span className="text-3xl font-black text-gray-900">₹{finalPrice.toLocaleString("en-IN")}</span>
              {product.discountPercent > 0 && (
                <>
                  <span className="text-lg text-gray-400 line-through">₹{product.basePrice.toLocaleString("en-IN")}</span>
                  <span className="text-green-600 font-bold text-sm">({product.discountPercent}% OFF)</span>
                </>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">Inclusive of all taxes</p>

            {colors.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
                  Color: <span className="text-gray-900">{selectedColor ?? "Select"}</span>
                </p>
                <div className="flex gap-2 flex-wrap">
                  {colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`px-3 py-1.5 text-xs font-medium border rounded-full transition-all ${
                        selectedColor === color
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 hover:border-gray-400 text-gray-700"
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="mt-5">
                <p className="text-xs font-bold uppercase tracking-wide text-gray-500 mb-2">
                  Size: <span className="text-gray-900">{selectedSize ?? "Select Size"}</span>
                </p>
                <div className="flex gap-2 flex-wrap">
                  {sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`h-10 min-w-[3rem] px-3 text-sm font-medium border-2 rounded transition-all ${
                        selectedSize === size
                          ? "border-gray-900 bg-gray-900 text-white"
                          : "border-gray-200 hover:border-gray-400 text-gray-700"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-primary mt-2 cursor-pointer hover:underline">Size Guide</p>
              </div>
            )}

            <div className="flex gap-3 mt-6">
              <Button
                onClick={handleAddToCart}
                disabled={addToCart.isPending}
                className="flex-1 h-12 text-sm font-black uppercase bg-yellow-400 hover:bg-yellow-500 text-gray-900 rounded-none"
                data-testid="button-add-to-cart"
              >
                <ShoppingBag className="h-4 w-4 mr-2" />
                ADD TO BAG
              </Button>
              <Button
                onClick={handleWishlist}
                variant="outline"
                className={`h-12 w-12 shrink-0 rounded-none border-2 ${inWishlist ? "border-primary bg-primary/5 text-primary" : "border-gray-300"}`}
                data-testid="button-wishlist"
              >
                <Heart className={`h-5 w-5 ${inWishlist ? "fill-primary" : ""}`} />
              </Button>
            </div>

            <div className="mt-4">
              <div className="flex items-center gap-2 border border-gray-200 rounded px-3 py-2">
                <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
                <input
                  type="text"
                  placeholder="Enter pincode to check delivery"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/, "").slice(0, 6))}
                  className="flex-1 text-sm outline-none"
                  maxLength={6}
                />
                {pincode.length === 6 && (
                  <button className="text-primary text-xs font-bold">CHECK</button>
                )}
              </div>
              {pincode.length === 6 && (
                <p className="text-xs text-green-600 mt-1 font-medium">
                  Free delivery by {new Date(Date.now() + 4 * 86400000).toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric" })}
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 mt-5 py-4 border-t border-b border-gray-100">
              <div className="flex flex-col items-center gap-1 text-center">
                <Truck className="h-5 w-5 text-gray-500" />
                <p className="text-[10px] font-semibold text-gray-700">Free Delivery</p>
                <p className="text-[10px] text-gray-400">Above ₹499</p>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <RotateCcw className="h-5 w-5 text-gray-500" />
                <p className="text-[10px] font-semibold text-gray-700">7 Day Returns</p>
                <p className="text-[10px] text-gray-400">Easy Returns</p>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <Shield className="h-5 w-5 text-gray-500" />
                <p className="text-[10px] font-semibold text-gray-700">Secure Pay</p>
                <p className="text-[10px] text-gray-400">100% Safe</p>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs text-gray-500 font-semibold">Sold by: <span className="text-gray-900">{(product as any).sellerName ?? "StepStyle Retail"}</span></p>
              <div className="flex items-center gap-1 mt-1">
                <Star className="h-3 w-3 fill-green-500 text-green-500" />
                <span className="text-xs font-medium text-green-600">{(product as any).sellerRating ?? 4.5} seller rating</span>
              </div>
            </div>
          </div>
        </div>

        {/* Below fold */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {highlights.length > 0 && (
              <div>
                <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-3">Product Highlights</h3>
                <ul className="space-y-1.5">
                  {highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {Object.keys(specs).length > 0 && (
              <div>
                <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-3">Specifications</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(specs).map(([key, val], i) => (
                      <tr key={key} className={i % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                        <td className="py-2 px-3 font-semibold text-gray-600 w-1/3">{key}</td>
                        <td className="py-2 px-3 text-gray-900">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-black text-sm uppercase tracking-wide text-gray-900">
                  Customer Reviews ({totalReviews})
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs font-bold"
                  onClick={() => setShowReviewForm(!showReviewForm)}
                >
                  Write Review
                </Button>
              </div>

              {showReviewForm && (
                <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-3">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button key={s} onClick={() => setReviewForm({ ...reviewForm, rating: s })}>
                        <Star className={`h-6 w-6 ${s <= reviewForm.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300 fill-gray-200"}`} />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Review title"
                    value={reviewForm.title}
                    onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                    className="w-full border border-gray-200 rounded px-3 py-2 text-sm"
                  />
                  <Textarea
                    placeholder="Share your experience..."
                    value={reviewForm.content}
                    onChange={(e) => setReviewForm({ ...reviewForm, content: e.target.value })}
                    rows={3}
                  />
                  <Button onClick={handleSubmitReview} disabled={createReview.isPending} className="bg-primary text-white">
                    Submit Review
                  </Button>
                </div>
              )}

              {(product.averageRating ?? 0) > 0 && (
                <div className="flex gap-6 mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="text-center shrink-0">
                    <div className="text-4xl font-black text-gray-900">{(product.averageRating ?? 0).toFixed(1)}</div>
                    <StarRating rating={product.averageRating ?? 0} />
                    <p className="text-xs text-gray-500 mt-1">{totalReviews} ratings</p>
                  </div>
                  <div className="flex-1 space-y-1">
                    <RatingBar label="5★" count={ratingBreakdown.five ?? 0} total={totalReviews} />
                    <RatingBar label="4★" count={ratingBreakdown.four ?? 0} total={totalReviews} />
                    <RatingBar label="3★" count={ratingBreakdown.three ?? 0} total={totalReviews} />
                    <RatingBar label="2★" count={ratingBreakdown.two ?? 0} total={totalReviews} />
                    <RatingBar label="1★" count={ratingBreakdown.one ?? 0} total={totalReviews} />
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {reviews.map((review: any) => (
                  <div key={review.id} className="border-b border-gray-100 pb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex items-center bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded gap-0.5">
                        <span>{review.rating}</span>
                        <Star className="h-2.5 w-2.5 fill-white" />
                      </div>
                      <span className="text-sm font-bold text-gray-900">{review.title}</span>
                    </div>
                    <p className="text-sm text-gray-600">{review.content}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{review.userName} · {new Date(review.createdAt).toLocaleDateString("en-IN")}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {(similar ?? []).length > 0 && (
          <div className="mt-10">
            <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4">Similar Products</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(similar ?? []).slice(0, 8).map((p: any) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
