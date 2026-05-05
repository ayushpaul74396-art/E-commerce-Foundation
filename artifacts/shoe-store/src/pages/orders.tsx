import { Link, useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { useListOrders, useGetOrder, getGetOrderQueryKey, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, ChevronRight, Check, Truck, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-800",
    PACKED: "bg-blue-100 text-blue-800",
    SHIPPED: "bg-indigo-100 text-indigo-800",
    DELIVERED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800",
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${map[status] ?? "bg-gray-100 text-gray-800"}`}>
      {status}
    </span>
  );
}

export function OrdersPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const { data: orders, isLoading } = useListOrders({ query: { enabled: !!user, queryKey: getListOrdersQueryKey() } });

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Package className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold">Sign in to view orders</h2>
        <Button onClick={() => setLocation("/sign-in")} className="bg-primary text-white font-bold">SIGN IN</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  const orderList = orders ?? [];

  if (orderList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <Package className="h-16 w-16 text-gray-300" />
        <h2 className="text-xl font-bold text-gray-900">No orders yet</h2>
        <p className="text-sm text-gray-500">Time to treat your feet!</p>
        <Link href="/shop">
          <Button className="bg-primary text-white font-bold">SHOP NOW</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-3xl">
        <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide mb-6">My Orders</h1>

        <div className="space-y-4">
          {orderList.map((order: any) => (
            <Link key={order.id} href={`/order/${order.id}`}>
              <div
                className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md transition-all cursor-pointer"
                data-testid={`order-card-${order.id}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <StatusBadge status={order.status} />
                      <span className="text-[10px] text-gray-400">Order #{order.id}</span>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 mt-1">{order.itemCount} item(s)</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Ordered {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                    <p className="font-bold text-gray-900 mt-2">₹{order.total?.toLocaleString("en-IN")}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 shrink-0 mt-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  const [, params] = useRoute("/order/:id");
  const orderId = parseInt(params?.id ?? "0", 10);
  const { user } = useUser();
  const [, setLocation] = useLocation();

  const { data: order, isLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId && !!user, queryKey: getGetOrderQueryKey(orderId) },
  });

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Button onClick={() => setLocation("/sign-in")} className="bg-primary text-white font-bold">SIGN IN</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Skeleton className="h-64 rounded-xl mb-4" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!order) return null;

  const timeline = (order as any).timeline ?? [];
  const items = (order as any).items ?? [];
  const address = (order as any).address;

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => setLocation("/orders")} className="text-primary text-sm font-bold hover:underline">
            My Orders
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-gray-400" />
          <span className="text-sm text-gray-500">Order #{order.id}</span>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="font-black text-gray-900 text-sm">Order #{order.id}</p>
              <p className="text-xs text-gray-500">
                Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
            <div className="text-right">
              <StatusBadge status={order.status} />
              <p className="text-xs text-gray-500 mt-1">Est. delivery: {(order as any).estimatedDelivery}</p>
            </div>
          </div>

          {/* Timeline */}
          <div className="relative pl-6 space-y-4 mt-6">
            {timeline.map((step: any, i: number) => (
              <div key={step.status} className="flex items-start gap-3 relative">
                <div className={`absolute -left-6 h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                  step.completed ? "bg-green-500 border-green-500" : "bg-white border-gray-200"
                }`}>
                  {step.completed && <Check className="h-2.5 w-2.5 text-white" />}
                </div>
                {i < timeline.length - 1 && (
                  <div className={`absolute -left-4 top-4 bottom-0 w-0.5 h-6 ${step.completed ? "bg-green-300" : "bg-gray-100"}`} />
                )}
                <div>
                  <p className={`text-sm font-bold ${step.completed ? "text-gray-900" : "text-gray-400"}`}>{step.label}</p>
                  {step.date && <p className="text-[10px] text-gray-400">{step.date}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
          <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4">Items</h3>
          <div className="space-y-4">
            {items.map((item: any) => (
              <div key={item.id} className="flex gap-3">
                <div className="h-16 w-14 bg-gray-50 rounded overflow-hidden shrink-0">
                  <img src={item.productImage} alt={item.productTitle} className="w-full h-full object-cover mix-blend-multiply" />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-gray-500">{item.productBrand}</p>
                  <p className="text-sm font-semibold text-gray-900 line-clamp-1">{item.productTitle}</p>
                  {item.size && <p className="text-xs text-gray-500">Size: {item.size}</p>}
                  <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-gray-900 shrink-0">₹{(item.price * item.quantity).toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>
        </div>

        {address && (
          <div className="bg-white rounded-xl border border-gray-100 p-5 mb-4">
            <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-3">Delivery Address</h3>
            <p className="font-bold text-sm text-gray-900">{address.name}</p>
            <p className="text-sm text-gray-600">{address.houseNo}, {address.area}</p>
            <p className="text-sm text-gray-600">{address.city}, {address.state} - {address.pincode}</p>
            <p className="text-sm text-gray-500">Phone: {address.phone}</p>
          </div>
        )}

        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-3">Payment Summary</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>₹{order.subtotal?.toLocaleString("en-IN")}</span>
            </div>
            {(order.discount ?? 0) > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount</span>
                <span>-₹{order.discount?.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Delivery</span>
              <span>{order.deliveryFee === 0 ? "FREE" : `₹${order.deliveryFee}`}</span>
            </div>
            <div className="h-px bg-gray-100 my-2" />
            <div className="flex justify-between font-black text-base text-gray-900">
              <span>Total</span>
              <span>₹{order.total?.toLocaleString("en-IN")}</span>
            </div>
            <p className="text-xs text-gray-500">Paid via {order.paymentMethod}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
