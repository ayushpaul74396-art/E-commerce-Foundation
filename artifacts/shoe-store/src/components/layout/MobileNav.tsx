import { Link, useLocation } from "wouter";
import { Home, Grid, Heart, ShoppingBag, User } from "lucide-react";
import { useGetCart, useGetWishlist, getGetCartQueryKey, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useUser } from "@clerk/react";
import { Badge } from "@/components/ui/badge";

export function MobileNav() {
  const [location] = useLocation();
  const { user } = useUser();
  const { data: cart } = useGetCart({ query: { enabled: !!user, queryKey: getGetCartQueryKey() } });
  const { data: wishlist } = useGetWishlist({ query: { enabled: !!user, queryKey: getGetWishlistQueryKey() } });

  const cartCount = cart?.itemCount || 0;
  const wishlistCount = wishlist?.total || 0;

  const navItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Categories", href: "/category/all", icon: Grid },
    { name: "Wishlist", href: "/wishlist", icon: Heart, badge: wishlistCount },
    { name: "Cart", href: "/cart", icon: ShoppingBag, badge: cartCount },
    { name: "Profile", href: user ? "/orders" : "/sign-in", icon: User },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-bottom pb-env">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          const Icon = item.icon;
          
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-primary' : 'text-gray-500 hover:text-gray-900'}`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                {item.badge ? (
                  <Badge className="absolute -top-1.5 -right-2 h-3.5 w-3.5 p-0 flex items-center justify-center text-[8px] bg-primary text-white border-white border">
                    {item.badge}
                  </Badge>
                ) : null}
              </div>
              <span className="text-[10px] font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
