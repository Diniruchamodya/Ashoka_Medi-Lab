import type { Metadata } from 'next'
import { InventoryView } from '@/components/dashboard/inventory-view'

export const metadata: Metadata = {
  title: 'Inventory management',
  robots: { index: false },
}

export default function InventoryPage() {
  return <InventoryView />
}
