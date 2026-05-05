import { useState } from "react";
import { useLocation } from "wouter";
import { useUser, Show } from "@clerk/react";
import {
  useGetCart,
  useListAddresses,
  useCreateAddress,
  useCreateOrder,
  getGetCartQueryKey,
  getListOrdersQueryKey,
  getListAddressesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Check, ChevronRight, MapPin, CreditCard, Package, Home, Briefcase } from "lucide-react";

type Step = "address" | "payment" | "summary";

const PAYMENT_METHODS = [
  { id: "UPI", label: "UPI", icon: "📱", desc: "Google Pay, PhonePe, Paytm" },
  { id: "CARD", label: "Credit/Debit Card", icon: "💳", desc: "Visa, Mastercard, RuPay" },
  { id: "NETBANKING", label: "Net Banking", icon: "🏦", desc: "All major banks" },
  { id: "WALLET", label: "Wallets", icon: "👛", desc: "Mobikwik, Ola Money, Freecharge" },
  { id: "COD", label: "Cash on Delivery", icon: "💵", desc: "Pay when delivered" },
];

function AddressForm({ onSave }: { onSave: () => void }) {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    pincode: "",
    houseNo: "",
    area: "",
    city: "",
    state: "",
    type: "Home",
  });
  const createAddress = useCreateAddress();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAddress.mutate(
      { data: form },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["listAddresses"] });
          toast({ title: "Address saved!" });
          onSave();
        },
        onError: () => toast({ title: "Failed to save address", variant: "destructive" }),
      }
    );
  };

  const field = (label: string, key: keyof typeof form, type = "text", placeholder = "") => (
    <div>
      <Label className="text-xs font-semibold text-gray-700">{label}</Label>
      <Input
        type={type}
        placeholder={placeholder || label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        required
        className="mt-1"
        data-testid={`input-${key}`}
      />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {field("Full Name", "name")}
        {field("Phone Number", "phone", "tel")}
      </div>
      {field("Pincode", "pincode", "text", "6-digit pincode")}
      {field("House/Flat No, Building", "houseNo")}
      {field("Area, Colony, Street", "area")}
      <div className="grid grid-cols-2 gap-3">
        {field("City", "city")}
        {field("State", "state")}
      </div>
      <div>
        <Label className="text-xs font-semibold text-gray-700">Address Type</Label>
        <div className="flex gap-3 mt-1">
          {["Home", "Work"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm({ ...form, type: t })}
              className={`flex items-center gap-2 px-4 py-2 border rounded text-sm font-medium transition-all ${
                form.type === t
                  ? "border-primary bg-primary/5 text-primary"
                  : "border-gray-200 text-gray-600 hover:border-gray-400"
              }`}
            >
              {t === "Home" ? <Home className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />}
              {t}
            </button>
          ))}
        </div>
      </div>
      <Button
        type="submit"
        disabled={createAddress.isPending}
        className="w-full bg-primary hover:bg-primary/90 text-white font-bold"
        data-testid="button-save-address"
      >
        SAVE AND CONTINUE
      </Button>
    </form>
  );
}

export function CheckoutPage() {
  const { user } = useUser();
  const [, setLocation] = useLocation();
  const [step, setStep] = useState<Step>("address");
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [selectedPayment, setSelectedPayment] = useState("COD");
  const [showAddressForm, setShowAddressForm] = useState(false);

  const { data: cart, isLoading: cartLoading } = useGetCart({ query: { enabled: !!user, queryKey: getGetCartQueryKey() } });
  const { data: addresses, refetch: refetchAddresses } = useListAddresses({ query: { enabled: !!user, queryKey: getListAddressesQueryKey() } });
  const createOrder = useCreateOrder();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addressList = addresses ?? [];
  const selectedAddress = addressList.find((a: any) => a.id === selectedAddressId) ?? addressList[0];

  const handlePlaceOrder = () => {
    if (!selectedAddress) {
      toast({ title: "Please select a delivery address", variant: "destructive" });
      return;
    }
    createOrder.mutate(
      {
        data: {
          addressId: selectedAddress.id,
          paymentMethod: selectedPayment,
          paymentId: selectedPayment === "COD" ? null : `mock_${Date.now()}`,
        },
      },
      {
        onSuccess: (order: any) => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({ title: "Order placed successfully!" });
          setLocation(`/order/${order.id}`);
        },
        onError: () => toast({ title: "Failed to place order", variant: "destructive" }),
      }
    );
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <h2 className="text-xl font-bold">Sign in to continue</h2>
        <Button onClick={() => setLocation("/sign-in")} className="bg-primary text-white font-bold">
          SIGN IN
        </Button>
      </div>
    );
  }

  const steps = [
    { id: "address", label: "Address", icon: MapPin },
    { id: "payment", label: "Payment", icon: CreditCard },
    { id: "summary", label: "Summary", icon: Package },
  ];

  return (
    <div className="bg-gray-50 min-h-screen py-6">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide mb-6">Checkout</h1>

        {/* Step indicator */}
        <div className="flex items-center mb-8 bg-white rounded-xl border border-gray-100 p-4">
          {steps.map((s, i) => {
            const isActive = s.id === step;
            const isDone = steps.findIndex((st) => st.id === step) > i;
            const Icon = s.icon;
            return (
              <div key={s.id} className="flex items-center flex-1 last:flex-none">
                <div className={`flex items-center gap-2 ${isActive ? "text-primary" : isDone ? "text-green-600" : "text-gray-400"}`}>
                  <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                    isActive ? "border-primary bg-primary text-white" :
                    isDone ? "border-green-600 bg-green-600 text-white" :
                    "border-gray-200 bg-white"
                  }`}>
                    {isDone ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  <span className="text-xs font-bold uppercase hidden sm:block">{s.label}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-3 ${isDone ? "bg-green-400" : "bg-gray-100"}`} />
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            {/* Address step */}
            {step === "address" && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h2 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4 flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-primary" /> Delivery Address
                </h2>

                {addressList.length > 0 && !showAddressForm && (
                  <div className="space-y-3 mb-4">
                    {addressList.map((addr: any) => (
                      <label
                        key={addr.id}
                        className={`flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          (selectedAddressId ?? addressList[0]?.id) === addr.id
                            ? "border-primary bg-primary/5"
                            : "border-gray-100 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          value={addr.id}
                          checked={(selectedAddressId ?? addressList[0]?.id) === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-0.5 accent-primary"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-gray-900">{addr.name}</span>
                            <span className="text-[10px] border border-gray-300 px-1.5 py-0.5 rounded font-semibold text-gray-500 uppercase">{addr.type}</span>
                          </div>
                          <p className="text-sm text-gray-600 mt-0.5">{addr.houseNo}, {addr.area}</p>
                          <p className="text-sm text-gray-600">{addr.city}, {addr.state} - {addr.pincode}</p>
                          <p className="text-sm text-gray-500 mt-0.5">Mobile: {addr.phone}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {showAddressForm || addressList.length === 0 ? (
                  <>
                    <h3 className="text-sm font-bold text-gray-700 mb-3">Add New Address</h3>
                    <AddressForm
                      onSave={() => {
                        refetchAddresses();
                        setShowAddressForm(false);
                      }}
                    />
                  </>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full border-dashed border-primary text-primary font-bold"
                    onClick={() => setShowAddressForm(true)}
                    data-testid="button-add-address"
                  >
                    + ADD NEW ADDRESS
                  </Button>
                )}

                {addressList.length > 0 && !showAddressForm && (
                  <Button
                    className="w-full mt-4 bg-primary hover:bg-primary/90 text-white font-bold"
                    onClick={() => setStep("payment")}
                    data-testid="button-continue-payment"
                  >
                    CONTINUE TO PAYMENT
                  </Button>
                )}
              </div>
            )}

            {/* Payment step */}
            {step === "payment" && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h2 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary" /> Payment Method
                </h2>

                <div className="space-y-2">
                  {PAYMENT_METHODS.map((method) => (
                    <label
                      key={method.id}
                      className={`flex items-center gap-4 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        selectedPayment === method.id
                          ? "border-primary bg-primary/5"
                          : "border-gray-100 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment"
                        value={method.id}
                        checked={selectedPayment === method.id}
                        onChange={() => setSelectedPayment(method.id)}
                        className="accent-primary"
                      />
                      <span className="text-2xl">{method.icon}</span>
                      <div>
                        <p className="font-bold text-sm text-gray-900">{method.label}</p>
                        <p className="text-xs text-gray-500">{method.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>

                {selectedPayment === "CARD" && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-3">
                    <Input placeholder="Card Number" maxLength={19} />
                    <div className="grid grid-cols-2 gap-3">
                      <Input placeholder="MM/YY" maxLength={5} />
                      <Input placeholder="CVV" maxLength={3} type="password" />
                    </div>
                    <Input placeholder="Cardholder Name" />
                  </div>
                )}

                <div className="flex gap-3 mt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setStep("address")}>
                    BACK
                  </Button>
                  <Button
                    className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold"
                    onClick={() => setStep("summary")}
                    data-testid="button-continue-summary"
                  >
                    CONTINUE
                  </Button>
                </div>
              </div>
            )}

            {/* Summary step */}
            {step === "summary" && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h2 className="font-black text-sm uppercase tracking-wide text-gray-900 mb-4 flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" /> Order Summary
                </h2>

                {selectedAddress && (
                  <div className="p-4 bg-gray-50 rounded-lg mb-4">
                    <p className="text-xs font-bold text-gray-500 uppercase mb-2">Delivering to</p>
                    <p className="font-bold text-sm text-gray-900">{selectedAddress.name}</p>
                    <p className="text-sm text-gray-600">{selectedAddress.houseNo}, {selectedAddress.area}</p>
                    <p className="text-sm text-gray-600">{selectedAddress.city} - {selectedAddress.pincode}</p>
                    <p className="text-sm text-gray-500">Phone: {selectedAddress.phone}</p>
                  </div>
                )}

                <div className="p-4 bg-gray-50 rounded-lg mb-4">
                  <p className="text-xs font-bold text-gray-500 uppercase mb-2">Payment</p>
                  <p className="font-bold text-sm text-gray-900">
                    {PAYMENT_METHODS.find((m) => m.id === selectedPayment)?.label}
                  </p>
                </div>

                <div className="space-y-3">
                  {(cart?.items ?? []).map((item: any) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="h-14 w-12 bg-gray-50 rounded overflow-hidden shrink-0">
                        <img src={item.product?.images?.[0]} alt="" className="w-full h-full object-cover mix-blend-multiply" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-gray-900 line-clamp-1">{item.product?.title}</p>
                        <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-bold text-gray-900 shrink-0">₹{(item.product?.finalPrice * item.quantity).toLocaleString("en-IN")}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3 mt-4">
                  <Button variant="outline" className="flex-1" onClick={() => setStep("payment")}>
                    BACK
                  </Button>
                  <Button
                    className="flex-1 bg-primary hover:bg-primary/90 text-white font-bold"
                    onClick={handlePlaceOrder}
                    disabled={createOrder.isPending}
                    data-testid="button-place-order"
                  >
                    {createOrder.isPending ? "PLACING..." : "PLACE ORDER"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Price sidebar */}
          {!cartLoading && (
            <div className="lg:w-72 shrink-0">
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="font-black text-xs uppercase tracking-wide text-gray-500 mb-4">Price Details</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-gray-700">
                    <span>Price ({cart?.itemCount} items)</span>
                    <span>₹{((cart?.subtotal ?? 0) + (cart?.discount ?? 0)).toLocaleString("en-IN")}</span>
                  </div>
                  {(cart?.discount ?? 0) > 0 && (
                    <div className="flex justify-between text-green-600 font-medium">
                      <span>Discount</span>
                      <span>-₹{cart?.discount?.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-gray-700">
                    <span>Delivery</span>
                    <span className={cart?.deliveryFee === 0 ? "text-green-600" : ""}>
                      {cart?.deliveryFee === 0 ? "FREE" : `₹${cart?.deliveryFee}`}
                    </span>
                  </div>
                  <div className="h-px bg-gray-100 my-2" />
                  <div className="flex justify-between font-black text-base text-gray-900">
                    <span>Total</span>
                    <span>₹{cart?.total?.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
