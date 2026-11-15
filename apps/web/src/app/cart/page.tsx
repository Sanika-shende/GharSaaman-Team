import { CartView } from './CartView';

export const metadata = { title: 'Cart' };

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-extrabold">Your cart</h1>
      <CartView />
    </div>
  );
}
