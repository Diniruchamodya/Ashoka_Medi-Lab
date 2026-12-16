'use client'

import {
  AlertTriangle,
  Archive,
  ArrowLeftRight,
  BadgeDollarSign,
  BarChart3,
  Boxes,
  ClipboardCheck,
  CreditCard,
  LayoutDashboard,
  PackageCheck,
  PackagePlus,
  PackageX,
  ReceiptText,
  RotateCcw,
  ScrollText,
  Settings,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
} from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Button } from '@/components/ui/button'
import { nextId, useDemoStore } from '@/components/demo/demo-store'
import { DashboardShell } from '@/components/dashboard/shell'
import { FilterSelect, Panel, SearchBox, StatCard, Table } from '@/components/dashboard/widgets'
import { DemoNotice, Field, Input, Modal, Select, StatusBadge, Textarea } from '@/components/shared/ui'
import { useToast } from '@/components/shared/toast'
import type { PurchaseBill, StockCategory, StockItem, Supplier } from '@/lib/demo-data'

function supplierName(id: string, suppliers: Supplier[]) {
  return suppliers.find((s) => s.id === id)?.companyName ?? id
}

function supplierTotal(bills: PurchaseBill[], supplierId: string) {
  return bills.filter((b) => b.supplierId === supplierId).reduce((sum, b) => sum + b.total - b.paidAmount, 0)
}

function InventoryOverview() {
  const { suppliers, stockItems, stockBatches, purchaseBills, purchaseOrders, stockTransactions, branches, session } = useDemoStore()
  const branchId = session?.role === 'branch-manager' ? session.branchId : 'all'
  const batches = branchId === 'all' ? stockBatches : stockBatches.filter((b) => b.branchId === branchId)
  const bills = branchId === 'all' ? purchaseBills : purchaseBills.filter((b) => b.branchId === branchId)
  const inventoryValue = batches.reduce((sum, b) => sum + b.quantity * b.unitCost, 0)
  const outstanding = bills.reduce((sum, b) => sum + b.total - b.paidAmount, 0)
  const expiring = batches.filter((b) => {
    const days = (new Date(b.expiryDate).getTime() - Date.now()) / 86400000
    return days >= 0 && days <= 30
  }).length
  const monthly = [
    { month: 'Jan', amount: 310000 },
    { month: 'Feb', amount: 420000 },
    { month: 'Mar', amount: 365000 },
    { month: 'Apr', amount: 495000 },
    { month: 'May', amount: 448000 },
    { month: 'Jun', amount: 520000 },
  ]

  return (
    <div className="space-y-6">
      <DemoNotice>Inventory is branch-aware. Demo records are stored in this browser session and do not write to a production database.</DemoNotice>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Active suppliers" value={suppliers.filter((s) => s.active).length} />
        <StatCard icon={Boxes} label="Registered stock items" value={stockItems.length} />
        <StatCard icon={BadgeDollarSign} label="Inventory value" value={`LKR ${inventoryValue.toLocaleString()}`} />
        <StatCard icon={ReceiptText} label="Purchase bills" value={bills.length} hint={`${bills.filter((b) => b.status === 'Paid').length} paid`} />
        <StatCard icon={CreditCard} label="Outstanding" value={`LKR ${outstanding.toLocaleString()}`} tone="warning" />
        <StatCard icon={PackageX} label="Expiring soon" value={expiring} tone={expiring ? 'destructive' : 'success'} />
        <StatCard icon={ShoppingCart} label="Pending POs" value={purchaseOrders.filter((p) => !['Received', 'Cancelled'].includes(p.status)).length} />
        <StatCard icon={Archive} label="Recent movements" value={stockTransactions.length} />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Monthly purchase trend">
          <div className="h-72" role="img" aria-label="Monthly purchase amount chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ left: -8, right: 8 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }} />
                <Bar dataKey="amount" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Recent stock movements">
          <Table head={['Item', 'Type', 'Qty', 'At']}>
            {stockTransactions.slice(0, 6).map((t) => (
              <tr key={t.id}>
                <td className="font-medium">{stockItems.find((i) => i.id === t.itemId)?.name ?? t.itemId}</td>
                <td><StatusBadge status={t.type} /></td>
                <td className={t.quantity < 0 ? 'text-destructive' : 'text-success'}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                <td className="whitespace-nowrap text-muted-foreground">{new Date(t.at).toLocaleDateString()}</td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>
      {branches.length > 0 && (
        <Panel title="Branch inventory">
          <Table head={['Branch', 'Stock batches', 'Inventory value', 'Outstanding bills']}>
            {branches.map((b) => {
              const branchBatches = stockBatches.filter((batch) => batch.branchId === b.id)
              const branchBills = purchaseBills.filter((bill) => bill.branchId === b.id)
              return (
                <tr key={b.id}>
                  <td className="font-semibold">{b.name}</td>
                  <td>{branchBatches.length}</td>
                  <td>LKR {branchBatches.reduce((sum, batch) => sum + batch.quantity * batch.unitCost, 0).toLocaleString()}</td>
                  <td>LKR {branchBills.reduce((sum, bill) => sum + bill.total - bill.paidAmount, 0).toLocaleString()}</td>
                </tr>
              )
            })}
          </Table>
        </Panel>
      )}
    </div>
  )
}

const emptySupplier: Supplier = { id: '', companyName: '', contactPerson: '', phone: '', email: '', address: '', taxNumber: '', paymentTerms: 'Net 30', creditPeriod: 30, openingBalance: 0, notes: '', active: true, createdAt: '', createdBy: '' }

function SupplierForm({ supplier, onClose, actor }: { supplier: Supplier | null; onClose: () => void; actor: string }) {
  const { suppliers, dispatch, log } = useDemoStore()
  const toast = useToast()
  const [form, setForm] = useState<Supplier>(supplier ?? emptySupplier)
  const [error, setError] = useState('')

  function save(e: React.FormEvent) {
    e.preventDefault()
    if (form.companyName.trim().length < 2) return setError('Enter a supplier company name.')
    if (suppliers.some((s) => s.id !== form.id && s.companyName.toLowerCase() === form.companyName.trim().toLowerCase())) return setError('A supplier with this company name already exists.')
    const saved = { ...form, id: form.id || nextId('SUP'), companyName: form.companyName.trim(), createdAt: form.createdAt || new Date().toISOString().slice(0, 10), createdBy: form.createdBy || actor }
    dispatch({ type: 'upsertSupplier', supplier: saved })
    log(actor, `${form.id ? 'Updated' : 'Created'} supplier ${saved.companyName}`)
    toast({ tone: 'success', title: form.id ? 'Supplier updated' : 'Supplier added', description: saved.companyName })
    onClose()
  }

  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company name" required>{(id) => <Input id={id} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />}</Field>
        <Field label="Contact person">{(id) => <Input id={id} value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} />}</Field>
        <Field label="Phone">{(id) => <Input id={id} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />}</Field>
        <Field label="Email">{(id) => <Input id={id} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
      </div>
      <Field label="Business address">{(id) => <Textarea id={id} rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />}</Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Tax number">{(id) => <Input id={id} value={form.taxNumber} onChange={(e) => setForm({ ...form, taxNumber: e.target.value })} />}</Field>
        <Field label="Payment terms">{(id) => <Input id={id} value={form.paymentTerms} onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })} />}</Field>
        <Field label="Credit period (days)">{(id) => <Input id={id} type="number" min={0} value={form.creditPeriod} onChange={(e) => setForm({ ...form, creditPeriod: Number(e.target.value) })} />}</Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Opening outstanding">{(id) => <Input id={id} type="number" min={0} value={form.openingBalance} onChange={(e) => setForm({ ...form, openingBalance: Number(e.target.value) })} />}</Field>
        <Field label="Status">{(id) => <Select id={id} value={form.active ? 'active' : 'inactive'} onChange={(e) => setForm({ ...form, active: e.target.value === 'active' })}><option value="active">Active</option><option value="inactive">Inactive</option></Select>}</Field>
      </div>
      <Field label="Notes">{(id) => <Textarea id={id} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />}</Field>
      <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit">Save supplier</Button></div>
    </form>
  )
}

function Suppliers() {
  const { suppliers, purchaseBills, dispatch, log, session } = useDemoStore()
  const toast = useToast()
  const [editing, setEditing] = useState<Supplier | null | undefined>(undefined)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const list = suppliers.filter((s) => (status === 'all' || (status === 'active' ? s.active : !s.active)) && (!query || `${s.companyName} ${s.contactPerson} ${s.phone}`.toLowerCase().includes(query.toLowerCase())))
  return (
    <Panel title="Suppliers" action={<div className="flex flex-wrap gap-2"><SearchBox value={query} onChange={setQuery} placeholder="Search suppliers" /><FilterSelect value={status} onChange={setStatus} label="Supplier status" options={[{ value: 'all', label: 'All status' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} /><Button size="sm" onClick={() => setEditing(null)}>Add supplier</Button></div>}>
      <Table head={['Supplier', 'Contact', 'Terms', 'Outstanding', 'Status', '']} empty={list.length === 0}>
        {list.map((s) => (
          <tr key={s.id}>
            <td><span className="font-semibold">{s.companyName}</span><span className="block font-mono text-xs text-muted-foreground">{s.id}</span></td>
            <td>{s.contactPerson}<span className="block text-xs text-muted-foreground">{s.phone}</span></td>
            <td>{s.paymentTerms}<span className="block text-xs text-muted-foreground">{s.creditPeriod} days</span></td>
            <td>LKR {supplierTotal(purchaseBills, s.id).toLocaleString()}</td>
            <td><StatusBadge status={s.active ? 'Active' : 'Inactive'} /></td>
            <td className="whitespace-nowrap text-right">
              <Button size="sm" variant="outline" onClick={() => setEditing(s)}>Edit</Button>{' '}
              <Button size="sm" variant="ghost" onClick={() => { dispatch({ type: 'upsertSupplier', supplier: { ...s, active: !s.active } }); log(session!.name, `${s.active ? 'Deactivated' : 'Activated'} supplier ${s.companyName}`); toast({ tone: 'success', title: s.active ? 'Supplier deactivated' : 'Supplier activated' }) }}>{s.active ? 'Deactivate' : 'Activate'}</Button>
            </td>
          </tr>
        ))}
      </Table>
      <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit supplier' : 'Add supplier'} wide>
        {editing !== undefined && <SupplierForm key={editing?.id ?? 'new'} supplier={editing} onClose={() => setEditing(undefined)} actor={session!.name} />}
      </Modal>
    </Panel>
  )
}

const categories: StockCategory[] = ['Reagents', 'Test kits', 'Blood collection tubes', 'Syringes', 'Needles', 'Sample containers', 'Gloves', 'Masks', 'Chemicals', 'Cleaning materials', 'Laboratory consumables', 'Equipment accessories', 'Quality control materials', 'Other supplies']
const emptyItem: StockItem = { id: '', code: '', name: '', category: 'Reagents', brand: '', manufacturer: '', baseUnit: '', purchaseUnit: '', conversionQty: 1, preferredSupplierId: '', minimumLevel: 0, reorderLevel: 0, maximumLevel: 0, storageLocation: '', storageTemperature: '', barcode: '', active: true }

function StockItems() {
  const { stockItems, suppliers, dispatch, log, session } = useDemoStore()
  const toast = useToast()
  const [editing, setEditing] = useState<StockItem | null | undefined>(undefined)
  const [form, setForm] = useState<StockItem>(emptyItem)
  const [query, setQuery] = useState('')
  const list = stockItems.filter((i) => !query || `${i.code} ${i.name} ${i.category}`.toLowerCase().includes(query.toLowerCase()))

  function open(item: StockItem | null) {
    setForm(item ? { ...item } : { ...emptyItem })
    setEditing(item)
  }
  function save(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim() || !form.code.trim()) return
    const item = { ...form, id: form.id || nextId('ITM'), code: form.code.trim().toUpperCase(), name: form.name.trim() }
    dispatch({ type: 'upsertStockItem', item })
    log(session!.name, `${form.id ? 'Updated' : 'Created'} stock item ${item.name}`)
    toast({ tone: 'success', title: form.id ? 'Stock item updated' : 'Stock item created', description: item.name })
    setEditing(undefined)
  }
  return (
    <Panel title="Stock item catalogue" action={<div className="flex gap-2"><SearchBox value={query} onChange={setQuery} placeholder="Code or item name" /><Button size="sm" onClick={() => open(null)}>Add item</Button></div>}>
      <Table head={['Code', 'Item', 'Category', 'Stock level', 'Supplier', 'Status', '']} empty={list.length === 0}>
        {list.map((i) => (
          <tr key={i.id}>
            <td className="font-mono text-xs">{i.code}</td><td className="font-semibold">{i.name}</td><td>{i.category}</td>
            <td>{i.minimumLevel}–{i.maximumLevel} {i.baseUnit}</td><td>{supplierName(i.preferredSupplierId, suppliers)}</td>
            <td><StatusBadge status={i.active ? 'Active' : 'Inactive'} /></td>
            <td className="text-right"><Button size="sm" variant="outline" onClick={() => open(i)}>Edit</Button></td>
          </tr>
        ))}
      </Table>
      <Modal open={editing !== undefined} onClose={() => setEditing(undefined)} title={editing ? 'Edit stock item' : 'Add stock item'} wide>
        {editing !== undefined && (
          <form onSubmit={save} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Item code" required>{(id) => <Input id={id} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />}</Field>
              <Field label="Item name" required>{(id) => <Input id={id} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
              <Field label="Category">{(id) => <Select id={id} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as StockCategory })}>{categories.map((c) => <option key={c}>{c}</option>)}</Select>}</Field>
              <Field label="Preferred supplier">{(id) => <Select id={id} value={form.preferredSupplierId} onChange={(e) => setForm({ ...form, preferredSupplierId: e.target.value })}><option value="">Select supplier</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}</Select>}</Field>
              <Field label="Brand">{(id) => <Input id={id} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} />}</Field>
              <Field label="Manufacturer">{(id) => <Input id={id} value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} />}</Field>
              <Field label="Base unit">{(id) => <Input id={id} value={form.baseUnit} onChange={(e) => setForm({ ...form, baseUnit: e.target.value })} />}</Field>
              <Field label="Purchase unit">{(id) => <Input id={id} value={form.purchaseUnit} onChange={(e) => setForm({ ...form, purchaseUnit: e.target.value })} />}</Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Minimum">{(id) => <Input id={id} type="number" min={0} value={form.minimumLevel} onChange={(e) => setForm({ ...form, minimumLevel: Number(e.target.value) })} />}</Field>
              <Field label="Reorder level">{(id) => <Input id={id} type="number" min={0} value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} />}</Field>
              <Field label="Maximum">{(id) => <Input id={id} type="number" min={0} value={form.maximumLevel} onChange={(e) => setForm({ ...form, maximumLevel: Number(e.target.value) })} />}</Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Storage location">{(id) => <Input id={id} value={form.storageLocation} onChange={(e) => setForm({ ...form, storageLocation: e.target.value })} />}</Field><Field label="Storage temperature">{(id) => <Input id={id} value={form.storageTemperature} onChange={(e) => setForm({ ...form, storageTemperature: e.target.value })} />}</Field></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setEditing(undefined)}>Cancel</Button><Button type="submit">Save item</Button></div>
          </form>
        )}
      </Modal>
    </Panel>
  )
}

function PurchaseBills({ add = false }: { add?: boolean }) {
  const { purchaseBills, suppliers, dispatch, log, session, branches } = useDemoStore()
  const toast = useToast()
  const [open, setOpen] = useState(add)
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '')
  const [branchId, setBranchId] = useState(session?.branchId ?? 'br-main')
  const [invoiceNo, setInvoiceNo] = useState('')
  const [subtotal, setSubtotal] = useState(0)
  const [tax, setTax] = useState(0)
  const [discount, setDiscount] = useState(0)
  const [error, setError] = useState('')
  const total = Math.max(0, subtotal + tax - discount)

  function submitBill(e: React.FormEvent) {
    e.preventDefault()
    if (!supplierId || !invoiceNo.trim() || subtotal <= 0) return setError('Supplier, invoice number and subtotal are required.')
    const bill: PurchaseBill = {
      id: `PB-${new Date().getFullYear()}-${String(purchaseBills.length + 1).padStart(3, '0')}`,
      supplierId,
      supplierInvoiceNo: invoiceNo.trim(),
      branchId,
      invoiceDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: 'Submitted',
      subtotal,
      tax,
      discount,
      total,
      paidAmount: 0,
      createdBy: session!.name,
    }
    dispatch({ type: 'upsertPurchaseBill', bill })
    dispatch({ type: 'audit', actor: session!.name, action: `Submitted purchase bill ${bill.id} for ${supplierName(supplierId, suppliers)}` })
    log(session!.name, `Submitted purchase bill ${bill.id}`)
    toast({ tone: 'success', title: 'Purchase bill submitted', description: bill.id })
    setOpen(false)
  }

  return (
    <>
      <Panel title={add ? 'Add purchase bill' : 'Purchase bills'} action={!add ? <Button size="sm" onClick={() => setOpen(true)}>Add bill</Button> : undefined}>
        {add ? (
          <form onSubmit={submitBill} className="grid gap-4 sm:grid-cols-2" noValidate>
            {error && <p role="alert" className="sm:col-span-2 text-sm text-destructive">{error}</p>}
            <Field label="Supplier">{(id) => <Select id={id} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}</Select>}</Field>
            <Field label="Supplier invoice number" required>{(id) => <Input id={id} value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />}</Field>
            <Field label="Branch">{(id) => <Select id={id} value={branchId} onChange={(e) => setBranchId(e.target.value)}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>}</Field>
            <div />
            <Field label="Subtotal">{(id) => <Input id={id} type="number" min={0} value={subtotal} onChange={(e) => setSubtotal(Number(e.target.value))} />}</Field>
            <Field label="Tax">{(id) => <Input id={id} type="number" min={0} value={tax} onChange={(e) => setTax(Number(e.target.value))} />}</Field>
            <Field label="Discount">{(id) => <Input id={id} type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />}</Field>
            <Field label="Bill total">{() => <div className="rounded-lg border bg-muted/40 px-3 py-2.5 font-bold">LKR {total.toLocaleString()}</div>}</Field>
            <div className="sm:col-span-2 flex justify-end"><Button type="submit">Submit bill</Button></div>
          </form>
        ) : (
          <Table head={['Bill', 'Supplier', 'Invoice date', 'Due date', 'Total', 'Paid', 'Status']} empty={purchaseBills.length === 0}>
            {purchaseBills.map((b) => (
              <tr key={b.id}>
                <td className="font-mono text-xs font-semibold">{b.id}</td>
                <td>{supplierName(b.supplierId, suppliers)}</td>
                <td>{b.invoiceDate}</td>
                <td>{b.dueDate}</td>
                <td>LKR {b.total.toLocaleString()}</td>
                <td>LKR {b.paidAmount.toLocaleString()}</td>
                <td><StatusBadge status={b.status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
      {!add && (
        <Modal open={open} onClose={() => setOpen(false)} title="Add purchase bill" wide>
          <form onSubmit={submitBill} className="grid gap-4 sm:grid-cols-2" noValidate>
            {error && <p role="alert" className="sm:col-span-2 text-sm text-destructive">{error}</p>}
            <Field label="Supplier">{(id) => <Select id={id} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}</Select>}</Field>
            <Field label="Supplier invoice number" required>{(id) => <Input id={id} value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} />}</Field>
            <Field label="Branch">{(id) => <Select id={id} value={branchId} onChange={(e) => setBranchId(e.target.value)}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>}</Field>
            <div />
            <Field label="Subtotal">{(id) => <Input id={id} type="number" min={0} value={subtotal} onChange={(e) => setSubtotal(Number(e.target.value))} />}</Field>
            <Field label="Tax">{(id) => <Input id={id} type="number" min={0} value={tax} onChange={(e) => setTax(Number(e.target.value))} />}</Field>
            <Field label="Discount">{(id) => <Input id={id} type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />}</Field>
            <Field label="Bill total">{() => <div className="rounded-lg border bg-muted/40 px-3 py-2.5 font-bold">LKR {total.toLocaleString()}</div>}</Field>
            <div className="sm:col-span-2 flex justify-end"><Button type="submit">Submit bill</Button></div>
          </form>
        </Modal>
      )}
    </>
  )
}

function CurrentStock() {
  const { stockBatches, stockItems, branches, session } = useDemoStore()
  const branchId = session?.role === 'branch-manager' ? session.branchId : 'all'
  const batches = branchId === 'all' ? stockBatches : stockBatches.filter((b) => b.branchId === branchId)
  return (
    <Panel title="Current stock">
      <Table head={['Item', 'Batch', 'Branch', 'Available', 'Unit cost', 'Expiry']} empty={batches.length === 0}>
        {batches.map((b) => (
          <tr key={b.id}>
            <td className="font-semibold">{stockItems.find((i) => i.id === b.itemId)?.name ?? b.itemId}</td>
            <td className="font-mono text-xs">{b.batchNumber}</td>
            <td>{branches.find((x) => x.id === b.branchId)?.name ?? b.branchId}</td>
            <td>{b.quantity}</td>
            <td>LKR {b.unitCost.toLocaleString()}</td>
            <td>{b.expiryDate}</td>
          </tr>
        ))}
      </Table>
    </Panel>
  )
}

function StockOperations({ type, title }: { type: 'Usage' | 'Adjustment' | 'Transfer' | 'Return'; title: string }) {
  const { stockItems, stockTransactions, branches, dispatch, log, session } = useDemoStore()
  const toast = useToast()
  const [itemId, setItemId] = useState(stockItems[0]?.id ?? '')
  const [branchId, setBranchId] = useState(session?.branchId ?? 'br-main')
  const [quantity, setQuantity] = useState(1)
  const [reference, setReference] = useState('')
  const list = stockTransactions.filter((t) => t.type === type)

  function record(e: React.FormEvent) {
    e.preventDefault()
    if (!itemId || quantity === 0) return
    const value = type === 'Usage' || type === 'Return' ? -Math.abs(quantity) : Number(quantity)
    dispatch({ type: 'addStockTransaction', transaction: { id: nextId(type === 'Usage' ? 'USE' : type === 'Transfer' ? 'TRF' : type === 'Return' ? 'RET' : 'ADJ'), itemId, branchId, type, quantity: value, reference: reference.trim() || title, at: new Date().toISOString(), actor: session!.name } })
    dispatch({ type: 'audit', actor: session!.name, action: `Recorded ${type.toLowerCase()} for ${stockItems.find((i) => i.id === itemId)?.name ?? itemId}: ${value}` })
    log(session!.name, `Recorded ${title.toLowerCase()}`)
    toast({ tone: 'success', title: `${title} recorded`, description: reference.trim() || 'Stock transaction saved' })
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <Panel title={`Record ${title.toLowerCase()}`}>
        <form onSubmit={record} className="space-y-4">
          <Field label="Stock item">{(id) => <Select id={id} value={itemId} onChange={(e) => setItemId(e.target.value)}>{stockItems.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</Select>}</Field>
          <Field label="Branch">{(id) => <Select id={id} value={branchId} onChange={(e) => setBranchId(e.target.value)}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>}</Field>
          <Field label="Quantity">{(id) => <Input id={id} type="number" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />}</Field>
          <Field label="Reference / reason">{(id) => <Input id={id} value={reference} onChange={(e) => setReference(e.target.value)} />}</Field>
          <Button type="submit" className="w-full">Record transaction</Button>
        </form>
      </Panel>
      <Panel title={`${title} history`}>
        <Table head={['Item', 'Quantity', 'Reference', 'Branch', 'Date', 'Actor']} empty={list.length === 0}>
          {list.map((t) => (
            <tr key={t.id}>
              <td className="font-semibold">{stockItems.find((i) => i.id === t.itemId)?.name ?? t.itemId}</td>
              <td className={t.quantity < 0 ? 'text-destructive' : 'text-success'}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
              <td>{t.reference}</td>
              <td>{branches.find((b) => b.id === t.branchId)?.name ?? t.branchId}</td>
              <td className="whitespace-nowrap text-muted-foreground">{new Date(t.at).toLocaleDateString()}</td>
              <td>{t.actor}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  )
}

function ExpiryManagement() {
  const { stockBatches, stockItems, branches } = useDemoStore()
  const [range, setRange] = useState('30')
  const now = Date.now()
  const list = stockBatches.filter((b) => {
    const days = (new Date(b.expiryDate).getTime() - now) / 86400000
    return range === 'expired' ? days < 0 : days >= 0 && days <= Number(range)
  })
  return (
    <Panel title="Expiry management" action={<FilterSelect value={range} onChange={setRange} label="Expiry range" options={[{ value: '30', label: 'Next 30 days' }, { value: '60', label: 'Next 60 days' }, { value: '90', label: 'Next 90 days' }, { value: 'expired', label: 'Expired' }]} />}>
      <Table head={['Item', 'Batch', 'Branch', 'Quantity', 'Expiry date', 'Status']} empty={list.length === 0}>
        {list.map((b) => {
          const days = Math.ceil((new Date(b.expiryDate).getTime() - now) / 86400000)
          return (
            <tr key={b.id}>
              <td className="font-semibold">{stockItems.find((i) => i.id === b.itemId)?.name ?? b.itemId}</td>
              <td className="font-mono text-xs">{b.batchNumber}</td>
              <td>{branches.find((x) => x.id === b.branchId)?.name ?? b.branchId}</td>
              <td>{b.quantity}</td>
              <td>{b.expiryDate}</td>
              <td><StatusBadge status={days < 0 ? 'Expired' : days <= 30 ? 'Expiring soon' : 'Active'} /></td>
            </tr>
          )
        })}
      </Table>
    </Panel>
  )
}

function PurchaseOrders() {
  const { purchaseOrders, suppliers, branches, dispatch, log, session } = useDemoStore()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? '')
  const [branchId, setBranchId] = useState(session?.branchId ?? 'br-main')
  const [total, setTotal] = useState(0)
  function create(e: React.FormEvent) {
    e.preventDefault()
    const order = { id: nextId('PO'), supplierId, branchId, status: 'Submitted' as const, expectedDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), total, createdBy: session!.name }
    dispatch({ type: 'upsertPurchaseOrder', order })
    log(session!.name, `Created purchase order ${order.id}`)
    toast({ tone: 'success', title: 'Purchase order created', description: order.id })
    setOpen(false)
  }
  return (
    <Panel title="Purchase orders" action={<Button size="sm" onClick={() => setOpen(true)}>Create purchase order</Button>}>
      <Table head={['Order', 'Supplier', 'Branch', 'Expected', 'Total', 'Status']}>
        {purchaseOrders.map((p) => (
          <tr key={p.id}>
            <td className="font-mono text-xs font-semibold">{p.id}</td>
            <td>{supplierName(p.supplierId, suppliers)}</td>
            <td>{branches.find((b) => b.id === p.branchId)?.name ?? p.branchId}</td>
            <td>{p.expectedDate}</td>
            <td>LKR {p.total.toLocaleString()}</td>
            <td><StatusBadge status={p.status} /></td>
          </tr>
        ))}
      </Table>
      <Modal open={open} onClose={() => setOpen(false)} title="Create purchase order">
        <form onSubmit={create} className="space-y-4">
          <Field label="Supplier">{(id) => <Select id={id} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}</Select>}</Field>
          <Field label="Branch">{(id) => <Select id={id} value={branchId} onChange={(e) => setBranchId(e.target.value)}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>}</Field>
          <Field label="Estimated total">{(id) => <Input id={id} type="number" min={0} value={total} onChange={(e) => setTotal(Number(e.target.value))} />}</Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create order</Button></div>
        </form>
      </Modal>
    </Panel>
  )
}

function PaymentsAndReturns() {
  const { purchaseBills, suppliers, stockTransactions } = useDemoStore()
  return (
    <div className="space-y-6">
      <Panel title="Supplier payments">
        <Table head={['Supplier', 'Bill', 'Total', 'Paid', 'Outstanding', 'Status']}>
          {purchaseBills.map((b) => (
            <tr key={b.id}>
              <td className="font-semibold">{supplierName(b.supplierId, suppliers)}</td>
              <td className="font-mono text-xs">{b.id}</td>
              <td>LKR {b.total.toLocaleString()}</td>
              <td>LKR {b.paidAmount.toLocaleString()}</td>
              <td>LKR {(b.total - b.paidAmount).toLocaleString()}</td>
              <td><StatusBadge status={b.total === b.paidAmount ? 'Paid' : b.paidAmount > 0 ? 'Partial' : 'Unpaid'} /></td>
            </tr>
          ))}
        </Table>
      </Panel>
      <Panel title="Supplier returns">
        <Table head={['Reference', 'Item', 'Quantity', 'Date', 'Status']} empty={!stockTransactions.some((t) => t.type === 'Return')}>
          {stockTransactions.filter((t) => t.type === 'Return').map((t) => (
            <tr key={t.id}><td className="font-mono text-xs">{t.reference}</td><td>{t.itemId}</td><td>{Math.abs(t.quantity)}</td><td>{new Date(t.at).toLocaleDateString()}</td><td><StatusBadge status="Recorded" /></td></tr>
          ))}
        </Table>
      </Panel>
    </div>
  )
}

function StockCount() {
  const { stockItems, stockBatches } = useDemoStore()
  return (
    <Panel title="Physical stock count">
      <Table head={['Item', 'System quantity', 'Counted quantity', 'Variance', 'Status']}>
        {stockItems.map((i) => {
          const system = stockBatches.filter((b) => b.itemId === i.id).reduce((sum, b) => sum + b.quantity, 0)
          return <tr key={i.id}><td className="font-semibold">{i.name}</td><td>{system}</td><td>{system}</td><td>0</td><td><StatusBadge status="Matched" /></td></tr>
        })}
      </Table>
    </Panel>
  )
}

function InventoryReports() {
  const { stockBatches, stockItems, suppliers, purchaseBills } = useDemoStore()
  const categoryTotals = categories.map((category) => ({
    category,
    value: stockBatches
      .filter((b) => stockItems.find((i) => i.id === b.itemId)?.category === category)
      .reduce((sum, b) => sum + b.quantity * b.unitCost, 0),
  })).filter((x) => x.value > 0)
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Warehouse} label="Stock valuation" value={`LKR ${stockBatches.reduce((sum, b) => sum + b.quantity * b.unitCost, 0).toLocaleString()}`} />
        <StatCard icon={Truck} label="Active suppliers" value={suppliers.filter((s) => s.active).length} />
        <StatCard icon={AlertTriangle} label="Unpaid bill value" value={`LKR ${purchaseBills.reduce((sum, b) => sum + b.total - b.paidAmount, 0).toLocaleString()}`} tone="warning" />
      </div>
      <Panel title="Inventory value by category">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryTotals} layout="vertical" margin={{ left: 45, right: 8 }}>
              <CartesianGrid horizontal={false} stroke="var(--border)" />
              <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis type="category" dataKey="category" tickLine={false} axisLine={false} width={150} fontSize={11} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }} />
              <Bar dataKey="value" fill="var(--primary)" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  )
}

function InventorySettings() {
  const { session, log } = useDemoStore()
  const toast = useToast()
  const [expiryDays, setExpiryDays] = useState(30)
  const [allowNegative, setAllowNegative] = useState(false)
  function save() {
    log(session!.name, `Updated inventory settings (expiry alert ${expiryDays} days)`)
    toast({ tone: 'success', title: 'Inventory settings saved' })
  }
  return (
    <Panel title="Inventory settings">
      <div className="max-w-xl space-y-4">
        <Field label="Expiry alert period (days)">{(id) => <Input id={id} type="number" min={1} value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} />}</Field>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={allowNegative} onChange={(e) => setAllowNegative(e.target.checked)} className="size-4" /> Allow negative stock adjustments</label>
        <Button onClick={save}>Save settings</Button>
      </div>
    </Panel>
  )
}

export function InventoryView() {
  const { audit, session } = useDemoStore()
  if (!session) return null
  return (
    <DashboardShell
      role={session.role === 'branch-manager' ? 'branch-manager' : 'super-admin'}
      sections={[
        { id: 'dashboard', label: 'Inventory Dashboard', icon: LayoutDashboard, render: () => <InventoryOverview /> },
        { id: 'suppliers', label: 'Suppliers', icon: Users, render: () => <Suppliers /> },
        { id: 'stock-items', label: 'Stock Items', icon: Boxes, render: () => <StockItems /> },
        { id: 'add-purchase', label: 'Add Purchase Bill', icon: PackagePlus, render: () => <PurchaseBills add /> },
        { id: 'purchase-bills', label: 'Purchase Bills', icon: ReceiptText, render: () => <PurchaseBills /> },
        { id: 'current-stock', label: 'Current Stock', icon: Warehouse, render: () => <CurrentStock /> },
        { id: 'usage', label: 'Stock Usage', icon: ClipboardCheck, render: () => <StockOperations type="Usage" title="Stock usage" /> },
        { id: 'adjustments', label: 'Stock Adjustments', icon: RotateCcw, render: () => <StockOperations type="Adjustment" title="Stock adjustment" /> },
        { id: 'transfers', label: 'Stock Transfers', icon: ArrowLeftRight, render: () => <StockOperations type="Transfer" title="Stock transfer" /> },
        { id: 'returns', label: 'Supplier Returns', icon: PackageCheck, render: () => <StockOperations type="Return" title="Supplier return" /> },
        { id: 'payments', label: 'Supplier Payments', icon: CreditCard, render: () => <PaymentsAndReturns /> },
        { id: 'expiry', label: 'Expiry Management', icon: AlertTriangle, render: () => <ExpiryManagement /> },
        { id: 'orders', label: 'Purchase Orders', icon: ShoppingCart, render: () => <PurchaseOrders /> },
        { id: 'count', label: 'Stock Count', icon: ClipboardCheck, render: () => <StockCount /> },
        { id: 'reports', label: 'Inventory Reports', icon: BarChart3, render: () => <InventoryReports /> },
        { id: 'audit', label: 'Audit Logs', icon: ScrollText, render: () => <Panel title="Inventory audit log"><Table head={['Time', 'Actor', 'Action']} empty={audit.length === 0}>{audit.map((a) => <tr key={a.id}><td>{new Date(a.at).toLocaleString()}</td><td className="font-medium">{a.actor}</td><td>{a.action}</td></tr>)}</Table></Panel> },
        { id: 'settings', label: 'Inventory Settings', icon: Settings, render: () => <InventorySettings /> },
      ]}
    />
  )
}
