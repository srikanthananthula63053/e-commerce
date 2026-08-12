import { useState } from 'react';
import axios from 'axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../features/cart/useCart';
import { useAddresses, useCreateAddress } from '../features/addresses/useAddresses';
import { useCheckout } from '../features/orders/useOrders';
import { addressSchema, type AddressFormValues } from '../features/addresses/addressSchemas';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

function NewAddressForm({ onSaved }: { onSaved: (addressId: string) => void }) {
  const createAddress = useCreateAddress();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressFormValues>({ resolver: zodResolver(addressSchema) });

  async function onSubmit(values: AddressFormValues) {
    // See LoginPage.tsx for why this re-parses rather than passing `values` straight through.
    const address = await createAddress.mutateAsync({
      ...addressSchema.parse(values),
      isDefault: false,
    });
    onSaved(address.id);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-1">
      <Input label="Address line 1" error={errors.line1?.message} {...register('line1')} />
      <div className="grid grid-cols-2 gap-2">
        <Input label="City" error={errors.city?.message} {...register('city')} />
        <Input label="State" error={errors.state?.message} {...register('state')} />
        <Input label="Postal code" error={errors.postalCode?.message} {...register('postalCode')} />
        <Input label="Country" error={errors.country?.message} {...register('country')} />
      </div>
      <Button type="submit" isLoading={createAddress.isPending} className="text-xs">
        Save address
      </Button>
    </form>
  );
}

export function CheckoutPage() {
  const navigate = useNavigate();
  const { data: cart, isLoading: cartLoading } = useCart();
  const { data: addresses, isLoading: addressesLoading } = useAddresses();
  const checkout = useCheckout();

  const [selectedAddressId, setSelectedAddressId] = useState<string | undefined>(undefined);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveAddressId =
    selectedAddressId ?? addresses?.find((a) => a.isDefault)?.id ?? addresses?.[0]?.id;

  async function handlePlaceOrder() {
    setError(null);
    try {
      const order = await checkout.mutateAsync(effectiveAddressId);
      navigate(`/orders/${order.id}`);
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? (err.response?.data?.error?.message ?? 'Checkout failed')
          : 'Checkout failed',
      );
    }
  }

  if (cartLoading || addressesLoading) {
    return <p className="p-10 text-center text-slate-500">Loading…</p>;
  }

  if (!cart || cart.items.length === 0) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 text-center">
        <p className="text-slate-500">Your cart is empty.</p>
        <Link to="/products" className="text-blue-600 underline">
          Browse products
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-xl font-semibold text-slate-900">Checkout</h1>

        {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Shipping address</h2>

          {addresses && addresses.length > 0 && (
            <ul className="mb-3 space-y-2">
              {addresses.map((addr) => (
                <li key={addr.id}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-md border border-slate-200 p-3 text-sm has-[:checked]:border-slate-900">
                    <input
                      type="radio"
                      name="address"
                      checked={effectiveAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <span>
                      {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                      {addr.isDefault && (
                        <span className="ml-2 text-xs text-slate-400">(default)</span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          {!showNewAddressForm ? (
            <button
              onClick={() => setShowNewAddressForm(true)}
              className="text-sm text-blue-600 underline"
            >
              + Add a new address
            </button>
          ) : (
            <NewAddressForm
              onSaved={(id) => {
                setSelectedAddressId(id);
                setShowNewAddressForm(false);
              }}
            />
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Order summary</h2>
          <ul className="mb-3 divide-y divide-slate-100 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between py-2">
                <span>
                  {item.product.name}
                  {item.variant && ` (${item.variant.value})`} × {item.quantity}
                </span>
                <span>${item.lineTotal.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-slate-200 pt-3 font-semibold text-slate-900">
            <span>Total</span>
            <span>${cart.subtotal.toFixed(2)}</span>
          </div>
        </section>

        <Button
          onClick={handlePlaceOrder}
          disabled={checkout.isPending || !effectiveAddressId}
          isLoading={checkout.isPending}
          className="w-full py-3"
        >
          Place order
        </Button>
        {!effectiveAddressId && (
          <p className="text-center text-xs text-slate-500">Add a shipping address to continue.</p>
        )}
      </div>
    </main>
  );
}
