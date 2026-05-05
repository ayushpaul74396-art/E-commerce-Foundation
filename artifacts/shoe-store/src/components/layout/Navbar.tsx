import { Link, useLocation } from "wouter";
import { useUser, SignOutButton, Show } from "@clerk/react";
import { Search, ShoppingBag, Heart, User, Menu } from "lucide-react";
import { useGetCart, useGetWishlist, getGetCartQueryKey, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const SECONDARY_NAV = [
  { name: "Men", href: "/category/men" },
  { name: "Women", href: "/category/women" },
  { name: "Kids", href: "/category/kids" },
  { name: "Sports", href: "/category/sports" },
  { name: "Brands", href: "/category/brands" },
  { name: "Sale", href: "/category/sale" },
];

export function Navbar() {
  const [, setLocation] = useLocation();
  const { user } = useUser();
  const { data: cart } = useGetCart({ query: { enabled: !!user, queryKey: getGetCartQueryKey() } });
  const { data: wishlist } = useGetWishlist({ query: { enabled: !!user, queryKey: getGetWishlistQueryKey() } });

  const cartCount = cart?.itemCount || 0;
  const wishlistCount = wishlist?.total || 0;

  return (
    <header className="sticky top-0 z-50 w-full bg-white border-b border-gray-100 shadow-sm">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 lg:hidden">
          <Button variant="ghost" size="icon" className="shrink-0 text-gray-700">
            <Menu className="h-6 w-6" />
          </Button>
        </div>

        <Link href="/" className="flex items-center shrink-0">
          <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="StepStyle" className="h-8" />
        </Link>

        <div className="hidden lg:flex items-center gap-6 ml-8">
          {SECONDARY_NAV.map((item) => (
            <Link key={item.name} href={item.href} className="text-sm font-semibold text-gray-800 hover:text-primary uppercase tracking-wide">
              {item.name}
            </Link>
          ))}
        </div>

        <div className="flex-1 max-w-xl hidden md:flex items-center ml-auto">
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input 
              placeholder="Search for products, brands and more" 
              className="w-full pl-10 bg-gray-50 border-transparent focus-visible:ring-primary focus-visible:bg-white"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-6 shrink-0 ml-auto md:ml-6">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex flex-col items-center gap-1 h-auto py-1 px-2 text-gray-700 hover:text-primary hover:bg-transparent">
                <User className="h-5 w-5" />
                <span className="text-[10px] font-bold uppercase hidden sm:block">Profile</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-4">
              <Show when="signed-in">
                <div className="font-semibold text-sm mb-1">Hello, {user?.firstName || 'User'}</div>
                <div className="text-xs text-gray-500 mb-4">{user?.emailAddresses[0]?.emailAddress}</div>
                <div className="h-px bg-gray-100 -mx-4 mb-2" />
                <DropdownMenuItem asChild className="cursor-pointer font-medium py-2">
                  <Link href="/orders">Orders</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer font-medium py-2">
                  <Link href="/wishlist">Wishlist</Link>
                </DropdownMenuItem>
                {user?.publicMetadata?.role === 'ADMIN' && (
                  <DropdownMenuItem asChild className="cursor-pointer font-medium py-2 text-primary">
                    <Link href="/admin">Admin Dashboard</Link>
                  </DropdownMenuItem>
                )}
                <div className="h-px bg-gray-100 -mx-4 my-2" />
                <DropdownMenuItem asChild className="cursor-pointer font-medium py-2 text-red-600 focus:text-red-700">
                  <SignOutButton />
                </DropdownMenuItem>
              </Show>
              <Show when="signed-out">
                <div className="font-bold text-sm mb-2">Welcome</div>
                <p className="text-xs text-gray-500 mb-4">To access account and manage orders</p>
                <Button className="w-full font-bold bg-primary hover:bg-primary/90" onClick={() => setLocation("/sign-in")}>
                  LOGIN / SIGNUP
                </Button>
              </Show>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link href="/wishlist" className="flex flex-col items-center gap-1 text-gray-700 hover:text-primary relative group">
            <div className="relative">
              <Heart className="h-5 w-5" />
              {wishlistCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-primary text-white border-white border">
                  {wishlistCount}
                </Badge>
              )}
            </div>
            <span className="text-[10px] font-bold uppercase hidden sm:block group-hover:text-primary">Wishlist</span>
          </Link>

          <Link href="/cart" className="flex flex-col items-center gap-1 text-gray-700 hover:text-primary relative group">
            <div className="relative">
              <ShoppingBag className="h-5 w-5" />
              {cartCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-primary text-white border-white border">
                  {cartCount}
                </Badge>
              )}
            </div>
            <span className="text-[10px] font-bold uppercase hidden sm:block group-hover:text-primary">Bag</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
