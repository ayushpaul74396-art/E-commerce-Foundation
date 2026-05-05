import { Link, useLocation } from "wouter";
import { useUser, Show } from "@clerk/react";
import {
  useGetCart,
  useUpdateCartItem,
  useRemoveCartItem,
  getGetCartQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";

function CartItem({ item, onUpdate, onRemove }: any) {
  const product = item.product;
  const updateCart = useUpdateCartItem();
  const removeCart = useRemoveCartItem();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleQty = (qty: number) => {
    updateCart.mutate(
      { itemId: item.id, data: { quantity: qty } },
      {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }),
      }
    );
  };

  const handleRemove = () => {
    removeCart.mutate(
      { itemId: item.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Removed from bag" });
        },
      }
    );
  };

  return (
    <div className="flex gap-4 py-4 border-b border-gray-100" data-testid={`cart-item-${item.id}`}>
      <Link href={`/product/${product.id}`} className="shrink-0">
        <div className="h-28 w-24 bg-gray-50 rounded-lg overflow-hidden">
          <img
            src={product.images?.[0] ?? ""}
            alt={product.title}
            className="w-full h-full object-cover mix-blend-multiply"
          />
        </div>
      </Link>
      <div className="flex-1 min-w-0">
        <p className="text-xs text-gray-500 font-medium uppercase">{product.brand}</p>
        <Link href={`/product/${product.id}`}>
          <p className="text-sm font-semibold text-gray-900 hover:text-primary line-clamp-2 mt-0.5">{product.title}</p>
        </Link>
        {item.size && <p className="text-xs text-gray-500 mt-1">Size: {item.size}</p>}
        {item.color && <p className="text-xs text-gray-500">Color: {item.color}</p>}

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center border border-gray-200 rounded">
            <button
              onClick={() => item.quantity > 1 ? handleQty(item.quantity - 1) : handleRemove()}
              className="h-7 w-7 flex items-center justify-center hover:bg-gray-100 transition"
              data-testid={`button-decrease-${item.id}`}
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
            <button
              onClick={() => handleQty(item.quantity + 1)}
              className="h-7 w-7 flex items-center justify-center hover:bg-gray-100 transition"
              data-testid={`button-increase-${item.id}`}
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <div className="text-right">
            <p className="font-bold text-gray-900">₹{(product.finalPrice * item.quantity).toLocaleString("en-IN")}</p>
            {product.discountPercent > 0 && (
              <p className="text-xs text-green-600">{product.discountPercent}% off</p>
            )}
          </div>
        </div>
      </div>
      <button
        onClick={handleRemove}
        className="shrink-0 text-gray-400 hover:text-red-500 transition self-start"
        data-testid={`button-remove-${item.id}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

export function CartPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const { data: cart, isLoading } = useGetCart({ query: { enabled: !!user, queryKey: getGetCartQueryKey() } });

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <ShoppingBag className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-900">Your bag is empty</h2>
        <p className="text-sm text-gray-500">Sign in to view your saved items</p>
        <Button onClick={() => setLocation("/sign-in")} className="bg-primary text-white font-bold">
          SIGN IN
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex gap-4 py-4 border-b">
                <Skeleton className="h-28 w-24 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-4 w-24" />
                </div>
              </div>
            ))}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <ShoppingBag className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-900">Your bag is empty</h2>
        <p className="text-sm text-gray-500">Add some shoes to get started!</p>
        <Link href="/shop">
          <Button className="bg-primary text-white font-bold">SHOP NOW</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-5xl">
        <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide mb-6">
          My Bag ({cart?.itemCount ?? 0} items)
        </h1>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 bg-white rounded-xl border border-gray-100 p-4">
            {items.map((item: any) => (
              <CartItem key={item.id} item={item} />
            ))}
          </div>

          <div className="lg:w-80 shrink-0">
            <div className="bg-white rounded-xl border border-gray-100 p-5 sticky top-28">
              <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4">Price Details</h3>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-gray-700">
                  <span>Price ({cart?.itemCount} items)</span>
                  <span>₹{(cart?.subtotal ?? 0 + (cart?.discount ?? 0)).toLocaleString("en-IN")}</span>
                </div>
                {(cart?.discount ?? 0) > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Discount</span>
                    <span>-₹{cart?.discount?.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-700">
                  <span>Delivery Charges</span>
                  <span className={cart?.deliveryFee === 0 ? "text-green-600 font-medium" : ""}>
                    {cart?.deliveryFee === 0 ? "FREE" : `₹${cart?.deliveryFee}`}
                  </span>
                </div>
                <div className="h-px bg-gray-100 my-2" />
                <div className="flex justify-between font-black text-base text-gray-900">
                  <span>Total Amount</span>
                  <span>₹{cart?.total?.toLocaleString("en-IN")}</span>
                </div>
                {(cart?.discount ?? 0) > 0 && (
                  <p className="text-xs text-green-600 font-semibold">
                    You save ₹{cart?.discount?.toLocaleString("en-IN")} on this order
                  </p>
                )}
              </div>

              <Button
                onClick={() => setLocation("/checkout")}
                className="w-full mt-6 h-12 bg-primary hover:bg-primary/90 text-white font-black uppercase rounded-none text-sm flex items-center justify-center gap-2"
                data-testid="button-checkout"
              >
                PLACE ORDER <ArrowRight className="h-4 w-4" />
              </Button>

              <p className="text-[10px] text-center text-gray-400 mt-3">
                Safe and Secure Payments. 100% Authentic products.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
