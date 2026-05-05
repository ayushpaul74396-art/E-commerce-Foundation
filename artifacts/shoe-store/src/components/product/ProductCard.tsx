import { useState } from "react";
import { Link } from "wouter";
import { Heart, Star, ShoppingBag } from "lucide-react";
import { useUser } from "@clerk/react";
import { useAddToCart, useAddToWishlist, useGetWishlist, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface Product {
  id: number;
  title: string;
  brand: string;
  basePrice: number;
  discountPercent: number;
  finalPrice: number;
  images: string[];
  categoryName?: string;
  averageRating?: number;
  reviewCount?: number;
  totalStock?: number;
}

interface ProductCardProps {
  product: Product;
  className?: string;
}

export function ProductCard({ product, className = "" }: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const { user } = useUser();
  const { toast } = useToast();
  const addToCart = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const { data: wishlist } = useGetWishlist({ query: { enabled: !!user, queryKey: getGetWishlistQueryKey() } });

  const inWishlist = wishlist?.items?.some((item: any) => item.productId === product.id) ?? false;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: "Sign in to add to bag", description: "Please login to continue" });
      return;
    }
    addToCart.mutate(
      { data: { productId: product.id, quantity: 1 } },
      {
        onSuccess: () => toast({ title: "Added to bag!", description: product.title }),
        onError: () => toast({ title: "Failed to add", variant: "destructive" }),
      }
    );
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast({ title: "Sign in to wishlist", description: "Please login to continue" });
      return;
    }
    addToWishlist.mutate(
      { data: { productId: product.id } },
      {
        onSuccess: () => toast({ title: inWishlist ? "Already in wishlist" : "Added to wishlist!" }),
        onError: () => toast({ title: "Failed", variant: "destructive" }),
      }
    );
  };

  const discount = product.discountPercent;
  const image = !imgError && product.images?.[0] ? product.images[0] : "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=60";

  return (
    <Link
      href={`/product/${product.id}`}
      data-testid={`card-product-${product.id}`}
      className={`group relative bg-white border border-gray-100 rounded-lg overflow-hidden hover:shadow-md transition-all duration-200 cursor-pointer block ${className}`}
    >
      <div className="relative aspect-[4/3] bg-gray-50 overflow-hidden">
        <img
          src={image}
          alt={product.title}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
        />
        {discount > 0 && (
          <span className="absolute top-2 left-2 bg-primary text-white text-[11px] font-bold px-2 py-0.5 rounded">
            {discount}% OFF
          </span>
        )}
        <button
          onClick={handleWishlist}
          data-testid={`button-wishlist-${product.id}`}
          className={`absolute top-2 right-2 h-7 w-7 rounded-full flex items-center justify-center transition-all ${
            inWishlist
              ? "bg-primary text-white"
              : "bg-white/80 text-gray-500 hover:bg-white hover:text-primary opacity-0 group-hover:opacity-100"
          } shadow-sm`}
        >
          <Heart className={`h-3.5 w-3.5 ${inWishlist ? "fill-current" : ""}`} />
        </button>
        <button
          onClick={handleAddToCart}
          data-testid={`button-addcart-${product.id}`}
          className="absolute bottom-0 left-0 right-0 bg-gray-900 text-white text-xs font-bold py-2 translate-y-full group-hover:translate-y-0 transition-transform duration-200 flex items-center justify-center gap-1"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          ADD TO BAG
        </button>
      </div>

      <div className="p-3">
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide truncate">{product.brand}</p>
        <p className="text-sm text-gray-900 font-medium line-clamp-1 mt-0.5">{product.title}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <span className="font-bold text-gray-900 text-sm">₹{product.finalPrice.toLocaleString("en-IN")}</span>
          {discount > 0 && (
            <>
              <span className="text-xs text-gray-400 line-through">₹{product.basePrice.toLocaleString("en-IN")}</span>
              <span className="text-xs text-green-600 font-semibold">({discount}% OFF)</span>
            </>
          )}
        </div>
        {(product.averageRating ?? 0) > 0 && (
          <div className="flex items-center gap-1 mt-1">
            <div className="flex items-center bg-green-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded gap-0.5">
              <span>{product.averageRating?.toFixed(1)}</span>
              <Star className="h-2.5 w-2.5 fill-white" />
            </div>
            <span className="text-[10px] text-gray-400">({product.reviewCount})</span>
          </div>
        )}
      </div>
    </Link>
  );
}
