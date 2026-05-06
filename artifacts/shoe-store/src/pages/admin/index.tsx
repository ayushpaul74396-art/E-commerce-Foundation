import { useState } from "react";
import { Link } from "wouter";
import { useUser } from "@clerk/react";
import {
  useGetAdminStats,
  useAdminListOrders,
  useAdminUpdateOrderStatus,
  useAdminListProducts,
  useAdminDeleteProduct,
  useAdminListUsers,
  getGetAdminStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Package, TrendingUp, Users, AlertTriangle, ShoppingBag, Edit, Trash2 } from "lucide-react";

function StatCard({ label, value, icon: Icon, color }: any) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-5 flex items-center gap-4">
      <div className={`h-12 w-12 rounded-full flex items-center justify-center ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-xs text-gray-500 font-semibold uppercase">{label}</p>
        <p className="text-2xl font-black text-gray-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { user } = useUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: stats, isLoading, error } = useGetAdminStats({ query: { enabled: !!user, queryKey: getGetAdminStatsQueryKey() } });

  const is403 = (error as any)?.status === 403 || (stats === undefined && !isLoading && !!user);
  const [bootstrapping, setBootstrapping] = useState(false);

  const handleBootstrap = async () => {
    setBootstrapping(true);
    try {
      const res = await fetch("/api/admin/bootstrap", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "You are now an Admin! Reloading..." });
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
          window.location.reload();
        }, 1200);
      } else {
        toast({ title: data.error ?? "Failed", variant: "destructive" });
      }
    } catch {
      toast({ title: "Request failed", variant: "destructive" });
    } finally {
      setBootstrapping(false);
    }
  };

  const salesData = (stats as any)?.salesByDay ?? [];

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">Admin Dashboard</h1>
          <div className="flex gap-2">
            <Link href="/admin/products">
              <Button variant="outline" size="sm" className="text-xs font-bold">Products</Button>
            </Link>
            <Link href="/admin/orders">
              <Button variant="outline" size="sm" className="text-xs font-bold">Orders</Button>
            </Link>
            <Link href="/admin/users">
              <Button variant="outline" size="sm" className="text-xs font-bold">Users</Button>
            </Link>
          </div>
        </div>

        {/* No admin access — bootstrap prompt */}
        {!isLoading && is403 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-6xl mb-4">🔐</div>
            <h2 className="text-xl font-black text-gray-900 mb-2">Admin Access Required</h2>
            <p className="text-sm text-gray-500 mb-6 max-w-sm">
              No admin accounts exist yet. Click below to promote your account to admin — this only works once while no admins are set up.
            </p>
            <Button
              onClick={handleBootstrap}
              disabled={bootstrapping}
              className="bg-primary hover:bg-primary/90 text-white font-black px-8 py-5 text-sm"
            >
              {bootstrapping ? "Setting up..." : "Make Me Admin"}
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        ) : !is403 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Total Orders" value={(stats as any)?.totalOrders ?? 0} icon={Package} color="bg-blue-500" />
            <StatCard label="Today's Revenue" value={`₹${((stats as any)?.todayRevenue ?? 0).toLocaleString("en-IN")}`} icon={TrendingUp} color="bg-green-500" />
            <StatCard label="New Customers" value={(stats as any)?.newCustomersThisWeek ?? 0} icon={Users} color="bg-purple-500" />
            <StatCard label="Low Stock" value={(stats as any)?.lowStockCount ?? 0} icon={AlertTriangle} color="bg-orange-500" />
          </div>
        )}

        {salesData.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-100 p-5 mb-6">
            <h2 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4">Revenue (Last 7 Days)</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={salesData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v.toLocaleString()}`} />
                <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Revenue"]} />
                <Bar dataKey="revenue" fill="#ff3f6c" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminProductsPage() {
  const { data, isLoading } = useAdminListProducts({ page: 1, limit: 50 });
  const deleteProduct = useAdminDeleteProduct();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleDelete = (id: number, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    deleteProduct.mutate(
      { id },
      {
        onSuccess: () => {
          toast({ title: "Product deleted" });
          queryClient.invalidateQueries({ queryKey: ["adminListProducts"] });
        },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      }
    );
  };

  const products = (data as any)?.products ?? [];

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">Products</h1>
          <Link href="/admin"><Button variant="outline" size="sm" className="text-xs">Back</Button></Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Product</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Category</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Price</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Discount</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="py-3 px-4"><Skeleton className="h-5 w-full" /></td>
                      ))}
                    </tr>
                  ))
                ) : products.map((product: any) => (
                  <tr key={product.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-gray-50 rounded overflow-hidden shrink-0">
                          <img src={product.images?.[0]} alt="" className="w-full h-full object-cover mix-blend-multiply" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900 line-clamp-1">{product.title}</p>
                          <p className="text-[10px] text-gray-500">{product.brand}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{product.categoryName}</td>
                    <td className="py-3 px-4 font-semibold">₹{product.basePrice?.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-4">
                      {product.discountPercent > 0 && (
                        <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded">
                          {product.discountPercent}% OFF
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <Link href={`/product/${product.id}`}>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-gray-500 hover:text-primary">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-gray-500 hover:text-red-500"
                          onClick={() => handleDelete(product.id, product.title)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminOrdersPage() {
  const { data, isLoading } = useAdminListOrders({ page: 1, limit: 50 });
  const updateStatus = useAdminUpdateOrderStatus();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const orders = (data as any)?.orders ?? [];

  const handleStatusChange = (id: number, status: string) => {
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          toast({ title: "Order status updated" });
          queryClient.invalidateQueries({ queryKey: ["adminListOrders"] });
        },
      }
    );
  };

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">Orders</h1>
          <Link href="/admin"><Button variant="outline" size="sm" className="text-xs">Back</Button></Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Order ID</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Items</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Total</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <td key={j} className="py-3 px-4"><Skeleton className="h-5 w-full" /></td>
                      ))}
                    </tr>
                  ))
                ) : orders.map((order: any) => (
                  <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="py-3 px-4 font-semibold text-gray-900">#{order.id}</td>
                    <td className="py-3 px-4 text-gray-600">{order.itemCount} item(s)</td>
                    <td className="py-3 px-4 font-semibold">₹{order.total?.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {new Date(order.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <Select value={order.status} onValueChange={(v) => handleStatusChange(order.id, v)}>
                        <SelectTrigger className="h-7 text-xs w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {["PENDING", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => (
                            <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { data, isLoading } = useAdminListUsers({ page: 1, limit: 50 });

  const users = (data as any)?.users ?? [];

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">Users</h1>
          <Link href="/admin"><Button variant="outline" size="sm" className="text-xs">Back</Button></Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">User</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Email</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Role</th>
                  <th className="text-left py-3 px-4 text-xs font-bold uppercase text-gray-500">Joined</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i} className="border-b border-gray-50">
                      {Array.from({ length: 4 }).map((_, j) => (
                        <td key={j} className="py-3 px-4"><Skeleton className="h-5 w-full" /></td>
                      ))}
                    </tr>
                  ))
                ) : users.map((u: any) => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-gray-900">{u.name || "User"}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{u.id.slice(0, 12)}...</p>
                    </td>
                    <td className="py-3 px-4 text-gray-600">{u.email}</td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        u.role === "ADMIN" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-600"
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-xs">
                      {new Date(u.createdAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
