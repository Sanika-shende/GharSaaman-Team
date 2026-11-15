import { PageTitle } from '@/components/ui';
import { sellerOrRedirect } from '@/server/seller-page';
import { SellerOrders } from './SellerOrders';

export const dynamic = 'force-dynamic';

export default async function SellerOrdersPage() {
  await sellerOrRedirect('/seller/orders');
  return (
    <div>
      <PageTitle title="Orders" sub="Pack, ship and deliver your items. Each seller ships their own part of an order." />
      <SellerOrders />
    </div>
  );
}
