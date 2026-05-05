import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import {
  useGetWishlist,
  useRemoveFromWishlist,
  useAddToCart,
  getGetWishlistQueryKey,
  getGetCartQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Heart, Trash2, ShoppingBag } from "lucide-react";

export function WishlistPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const { data: wishlist, isLoading } = useGetWishlist({ query: { enabled: !!user, queryKey: getGetWishlistQueryKey() } });
  const removeFromWishlist = useRemoveFromWishlist();
  const addToCart = useAddToCart();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <Heart className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-900">Your wishlist is empty</h2>
        <p className="text-sm text-gray-500">Sign in to view your saved items</p>
        <Button onClick={() => setLocation("/sign-in")} className="bg-primary text-white font-bold">
          SIGN IN
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[4/3] rounded-t-lg" />
              <div className="p-3 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const items = wishlist?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <Heart className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-900">Your wishlist is empty</h2>
        <p className="text-sm text-gray-500">Save items you love by clicking the heart icon</p>
        <Link href="/shop">
          <Button className="bg-primary text-white font-bold">EXPLORE SHOES</Button>
        </Link>
      </div>
    );
  }

  const handleMoveToCart = (item: any) => {
    addToCart.mutate(
      { data: { productId: item.productId, quantity: 1 } },
      {
        onSuccess: () => {
          removeFromWishlist.mutate(
            { productId: item.productId },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
                queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
                toast({ title: "Moved to bag!" });
              },
            }
          );
        },
      }
    );
  };

  const handleRemove = (productId: number) => {
    removeFromWishlist.mutate(
      { productId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
          toast({ title: "Removed from wishlist" });
        },
      }
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4">
        <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide mb-6">
          My Wishlist ({items.length} items)
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item: any) => {
            const product = item.product;
            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-gray-100 overflow-hidden group hover:shadow-md transition-all"
                data-testid={`wishlist-item-${item.id}`}
              >
                <Link href={`/product/${product.id}`} className="block">
                  <div className="aspect-[4/3] bg-gray-50 overflow-hidden">
                    <img
                      src={product.images?.[0] ?? ""}
                      alt={product.title}
                      className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                </Link>

                <div className="p-3">
                  <p className="text-[10px] text-gray-400 font-semibold uppercase">{product.brand}</p>
                  <Link href={`/product/${product.id}`}>
                    <p className="text-sm font-medium text-gray-900 line-clamp-1 hover:text-primary mt-0.5">{product.title}</p>
                  </Link>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="font-bold text-sm">₹{product.finalPrice?.toLocaleString("en-IN")}</span>
                    {product.discountPercent > 0 && (
                      <span className="text-[10px] text-green-600 font-semibold">({product.discountPercent}% OFF)</span>
                    )}
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      className="flex-1 h-8 bg-primary hover:bg-primary/90 text-white text-xs font-bold"
                      onClick={() => handleMoveToCart(item)}
                      data-testid={`button-move-to-cart-${item.id}`}
                    >
                      <ShoppingBag className="h-3 w-3 mr-1" />
                      MOVE TO BAG
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 w-8 p-0 border-gray-200 text-gray-400 hover:text-red-500"
                      onClick={() => handleRemove(item.productId)}
                      data-testid={`button-remove-wishlist-${item.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
