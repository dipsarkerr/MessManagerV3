import { createFileRoute } from "@tanstack/react-router";
import { Package, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  DetailRows,
  DetailsDialog,
  EmptyState,
  fail,
  Field,
  FormDialog,
  ImagePicker,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  toOptions,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newId } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { CONDITIONS, PRODUCT_CATEGORIES, type Product } from "@/lib/types";

export const Route = createFileRoute("/marketplace")({
  head: () => pageHead("Second-hand Marketplace", "Buy and sell used furniture, electronics and kitchen items between mess members."),
  component: MarketplacePage,
});

function MarketplacePage() {
  const { data, currentUser, isManager, update, remove, t, money, memberName } = useApp();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [dialog, setDialog] = useState<{ product: Product | null } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const query = search.trim().toLowerCase();
  const list = data.products
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => !query || `${p.name} ${p.description}`.toLowerCase().includes(query));
  const viewing = data.products.find((p) => p.id === viewingId) ?? null;
  const canChange = (p: Product) => isManager || p.sellerId === currentUser.id;

  return (
    <>
      <PageHeader title={t("marketplace")} description="Used items for sale by members of the mess.">
        <Button onClick={() => setDialog({ product: null })}>
          <Plus /> Sell an item
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search products" placeholder="Search products" className="bg-card pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <SimpleSelect
          label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "all", label: "All categories" }, ...toOptions(PRODUCT_CATEGORIES)]}
        />
      </div>

      {list.length === 0 ? (
        <Panel>
          <EmptyState title="No products found" description="Try another search or category, or list something you want to sell." />
        </Panel>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => (
            <Panel key={p.id} className="overflow-hidden">
              <button type="button" className="block w-full cursor-pointer text-left" onClick={() => setViewingId(p.id)} aria-label={`View ${p.name}`}>
                {p.image ? (
                  <img src={p.image} alt={p.name} loading="lazy" width={800} height={600} className={`aspect-[4/3] w-full object-cover ${p.sold ? "opacity-50" : ""}`} />
                ) : (
                  <span className="flex aspect-[4/3] w-full items-center justify-center bg-muted text-muted-foreground">
                    <Package className="size-8" />
                  </span>
                )}
                <span className="block p-3 pb-2">
                  <span className="block truncate text-sm font-semibold">{p.name}</span>
                  <span className="mt-0.5 block text-base font-semibold">{money(p.price)}</span>
                  <span className="mt-1.5 flex flex-wrap gap-1">
                    {p.sold ? <Pill tone="red">Sold</Pill> : <Pill tone="green">{p.condition}</Pill>}
                    <Pill tone="grey">{p.category}</Pill>
                  </span>
                  <span className="mt-1.5 block truncate text-xs text-muted-foreground">{memberName(p.sellerId)}</span>
                </span>
              </button>
              {canChange(p) ? (
                <div className="flex justify-end gap-0.5 px-2 pb-2">
                  <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${p.name}`} onClick={() => setDialog({ product: p })}>
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8" aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)}>
                    <Trash2 />
                  </Button>
                </div>
              ) : null}
            </Panel>
          ))}
        </div>
      )}

      <ProductDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} product={dialog?.product ?? null} />

      <DetailsDialog
        open={viewing !== null}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing?.name ?? ""}
        description={viewing ? `Sold by ${memberName(viewing.sellerId)}` : ""}
      >
        {viewing ? (
          <div className="grid gap-3">
            {viewing.image ? <img src={viewing.image} alt={viewing.name} className="aspect-[4/3] w-full rounded-md border object-cover" /> : null}
            <p className="text-sm">{viewing.description}</p>
            <DetailRows
              rows={[
                ["Price", money(viewing.price)],
                ["Condition", viewing.condition],
                ["Category", viewing.category],
                ["Status", viewing.sold ? "Sold" : "Available"],
                ["Phone", viewing.phone],
              ]}
            />
            <div className="flex flex-wrap gap-2">
              {viewing.sold ? null : (
                <Button asChild>
                  <a href={`tel:${viewing.phone.replace(/[^0-9+]/g, "")}`}>
                    <Phone /> Call seller
                  </a>
                </Button>
              )}
              {canChange(viewing) ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    update("products", viewing.id, { sold: !viewing.sold });
                    toast.success(viewing.sold ? "Marked as available" : "Marked as sold");
                  }}
                >
                  {viewing.sold ? "Mark as available" : "Mark as sold"}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </DetailsDialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this product?"
        description={deleting ? `"${deleting.name}" will be removed from the marketplace.` : ""}
        onConfirm={() => {
          if (deleting) remove("products", deleting.id);
          toast.success("Product deleted");
        }}
      />
    </>
  );
}

function ProductDialog({ open, onOpenChange, product }: { open: boolean; onOpenChange: (open: boolean) => void; product: Product | null }) {
  const { currentUser, add, update } = useApp();
  const [form, setForm] = useState<Product | null>(null);
  const [price, setPrice] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(
      product ?? {
        id: newId("prd"),
        name: "",
        category: "Furniture",
        price: 0,
        condition: "Good",
        sellerId: currentUser.id,
        phone: currentUser.phone,
        description: "",
        image: null,
        sold: false,
      },
    );
    setPrice(product ? String(product.price) : "");
  }, [open, product, currentUser]);

  if (!form) return null;

  const save = () => {
    if (!form.name.trim()) return fail("Enter the product name");
    if (!(Number(price) > 0)) return fail("Enter a price greater than 0");
    if (!form.phone.trim()) return fail("Enter a contact phone number");
    const saved = { ...form, name: form.name.trim(), price: Number(price), description: form.description.trim() };
    if (product) {
      update("products", product.id, saved);
      toast.success("Product updated");
    } else {
      add("products", saved);
      toast.success("Product listed");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={product ? "Edit product" : "Sell an item"}
      description="List something you no longer need for other members to buy."
      submitLabel={product ? "Save" : "List item"}
      onSubmit={save}
    >
      <Field label="Product name">
        <Input placeholder="e.g. Table fan" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Price (BDT)">
          <Input type="number" min={0} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} />
        </Field>
        <Field label="Contact phone">
          <Input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Field label="Category">
          <SimpleSelect value={form.category} onChange={(category) => setForm({ ...form, category })} options={toOptions(PRODUCT_CATEGORIES)} />
        </Field>
        <Field label="Condition">
          <SimpleSelect value={form.condition} onChange={(condition) => setForm({ ...form, condition })} options={toOptions(CONDITIONS)} />
        </Field>
      </div>
      <Field label="Description">
        <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <ImagePicker label="Photo (optional)" value={form.image} onChange={(image) => setForm({ ...form, image })} />
    </FormDialog>
  );
}
