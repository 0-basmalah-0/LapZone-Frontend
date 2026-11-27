import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, ConfirmDialog, PageHeader, SelectField, TextField } from '@/components/ui';
import { useTitle } from '@/hooks/useTitle';
import { loadCatalogMeta } from '@/services/catalog';
import {
  adjustVariantStock,
  createProduct,
  createVariant,
  deleteVariant,
  getAdminProduct,
  getProductVariants,
  getVariantStockHistory,
  setMainImage,
  updateProduct,
  updateVariant,
  uploadProductImage,
  uploadProductImages,
  type ProductInput,
  type VariantInput,
} from '@/services/admin';
import type { Brand, Category, ProductDetail, ProductVariant } from '@/types/models';
import { explain, formErrors } from '@/utils/errors';
import { formatMoney } from '@/utils/format';
import { listFrom, parseProductDetail, parseVariant } from '@/utils/parse';
import { createdProductId, historyEntries } from './adminView';

const blankProduct: ProductInput = {
  productName: '',
  model: '',
  price: 1,
  stockQuantity: 0,
  processor: '',
  ram: '',
  storage: '',
  graphicsCard: '',
  brandId: 0,
  categoryId: 0,
};

const blankVariant: VariantInput = { color: '', size: '', price: 1, stockQuantity: 0 };

export function AdminProductFormPage() {
  const { id } = useParams();
  const productId = Number(id);
  const editing = Number.isFinite(productId);
  const navigate = useNavigate();
  useTitle(editing ? 'Edit product' : 'Add product');
  const [product, setProduct] = useState<ProductInput>(blankProduct);
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [variant, setVariant] = useState<VariantInput>(blankVariant);
  const [editingVariant, setEditingVariant] = useState<number | null>(null);
  const [stockChange, setStockChange] = useState('1');
  const [stockReason, setStockReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [variantBusy, setVariantBusy] = useState(false);
  const [stockBusy, setStockBusy] = useState(false);
  const [pendingVariant, setPendingVariant] = useState<ProductVariant | null>(null);
  const [variantHistory, setVariantHistory] = useState<{ id: string; title: string; detail: string }[]>([]);
  const [historyVariantId, setHistoryVariantId] = useState<number | null>(null);

  async function reload(nextId: number): Promise<boolean> {
    const [data, variantData] = await Promise.all([
      getAdminProduct(nextId),
      getProductVariants(nextId).catch(() => null),
    ]);
    const parsed = parseProductDetail(data);
    if (!parsed) return false;
    const listed = variantData
      ? (Array.isArray(variantData) ? variantData : listFrom(variantData, ['variants', 'productVariants', 'items', 'data']))
        .map(parseVariant)
        .filter((item): item is ProductVariant => !!item)
      : [];
    setDetail({ ...parsed, variants: listed.length ? listed : parsed.variants });
    setProduct({
      productName: parsed.productName,
      model: parsed.model,
      price: parsed.price,
      stockQuantity: parsed.stockQuantity,
      processor: parsed.processor,
      ram: parsed.ram,
      storage: parsed.storage,
      graphicsCard: parsed.graphicsCard,
      brandId: parsed.brandId,
      categoryId: parsed.categoryId,
    });
    return true;
  }

  useEffect(() => {
    let cancelled = false;
    setInitialLoading(true);
    setLoadError('');
    setError('');
    setNotice('');
    setFields({});
    setEditingVariant(null);
    setPendingVariant(null);
    setVariant(blankVariant);
    setHistoryVariantId(null);
    setVariantHistory([]);
    if (!editing) {
      setDetail(null);
      setProduct(blankProduct);
    }

    Promise.all([
      loadCatalogMeta(),
      editing ? reload(productId) : Promise.resolve(true),
    ]).then(([meta, loadedProduct]) => {
      if (cancelled) return;
      setBrands(meta.brands);
      setCategories(meta.categories);
      if (!editing) {
        setProduct((current) => ({
          ...current,
          brandId: current.brandId || meta.brands[0]?.brandId || 0,
          categoryId: current.categoryId || meta.categories[0]?.categoryId || 0,
        }));
      } else if (!loadedProduct) {
        setLoadError('The product response did not match the expected shape.');
      }
    }).catch((err: unknown) => {
      if (!cancelled) setLoadError(explain(err));
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [editing, productId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (savingProduct) return;
    setError('');
    setNotice('');
    setFields({});
    if (product.productName.trim().length < 2 || product.price < 0.01 || !product.brandId || !product.categoryId) {
      setError('Name, price, brand and category are required.');
      return;
    }
    const body: ProductInput = {
      ...product,
      productName: product.productName.trim(),
      model: product.model?.trim() || null,
      processor: product.processor?.trim() || null,
      ram: product.ram?.trim() || null,
      storage: product.storage?.trim() || null,
      graphicsCard: product.graphicsCard?.trim() || null,
    };
    setSavingProduct(true);
    try {
      if (editing) {
        await updateProduct(productId, body);
        setNotice('Product saved.');
        await reload(productId);
      } else {
        const created = await createProduct(body);
        const nextId = createdProductId(created);
        if (!nextId) {
          setNotice('Product created. Open the products list to continue.');
          return;
        }
        navigate(`/admin/products/${nextId}`, { replace: true });
      }
    } catch (err) {
      setFields(formErrors(err));
      setError(explain(err));
    } finally {
      setSavingProduct(false);
    }
  }

  async function onImage(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length || !editing || imageBusy) return;
    setImageBusy(true);
    setError('');
    setNotice('');
    try {
      if (files.length === 1) await uploadProductImage(productId, files[0], detail?.images.length === 0);
      else await uploadProductImages(productId, files, (detail?.images.length ?? 0) === 0);
      await reload(productId);
      setNotice(files.length === 1 ? 'Image uploaded.' : `${files.length} images uploaded.`);
    } catch (err) {
      setError(explain(err));
    } finally {
      setImageBusy(false);
    }
  }

  async function makeMainImage(imageId: number) {
    if (!editing || imageBusy) return;
    setImageBusy(true);
    setError('');
    setNotice('');
    try {
      await setMainImage(productId, imageId);
      await reload(productId);
      setNotice('Main image updated.');
    } catch (err) {
      setError(explain(err));
    } finally {
      setImageBusy(false);
    }
  }

  async function saveVariant(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || variantBusy) return;
    setVariantBusy(true);
    setError('');
    setNotice('');
    try {
      const body: VariantInput = {
        color: variant.color?.trim() || null,
        size: variant.size?.trim() || null,
        price: Number(variant.price),
        stockQuantity: Number(variant.stockQuantity),
      };
      if (editingVariant) await updateVariant(productId, editingVariant, body);
      else await createVariant(productId, body);
      setNotice(editingVariant ? 'Variant updated.' : 'Variant added.');
      setVariant(blankVariant);
      setEditingVariant(null);
      await reload(productId);
    } catch (err) {
      setError(explain(err));
    } finally {
      setVariantBusy(false);
    }
  }

  async function confirmDeleteVariant() {
    if (!pendingVariant || variantBusy) return;
    setVariantBusy(true);
    setError('');
    setNotice('');
    try {
      await deleteVariant(productId, pendingVariant.productVariantID);
      if (editingVariant === pendingVariant.productVariantID) {
        setEditingVariant(null);
        setVariant(blankVariant);
      }
      if (historyVariantId === pendingVariant.productVariantID) {
        setHistoryVariantId(null);
        setVariantHistory([]);
      }
      setPendingVariant(null);
      setNotice('Variant deleted.');
      await reload(productId);
    } catch (err) {
      setPendingVariant(null);
      setError(explain(err));
    } finally {
      setVariantBusy(false);
    }
  }

  async function adjust(variantId: number) {
    if (stockBusy) return;
    if (stockReason.trim().length < 3) {
      setError('Enter a stock reason of at least 3 characters.');
      return;
    }
    setStockBusy(true);
    setError('');
    setNotice('');
    try {
      await adjustVariantStock(variantId, Number(stockChange) || 0, stockReason.trim());
      setStockReason('');
      setNotice('Variant stock adjusted.');
      await reload(productId);
      if (historyVariantId === variantId) {
        setVariantHistory(historyEntries(await getVariantStockHistory(variantId)));
      }
    } catch (err) {
      setError(explain(err));
    } finally {
      setStockBusy(false);
    }
  }

  async function showVariantHistory(variantId: number) {
    if (stockBusy) return;
    setStockBusy(true);
    setError('');
    try {
      setHistoryVariantId(variantId);
      setVariantHistory(historyEntries(await getVariantStockHistory(variantId)));
    } catch (err) {
      setError(explain(err));
    } finally {
      setStockBusy(false);
    }
  }

  function fillVariant(item: ProductVariant) {
    setEditingVariant(item.productVariantID);
    setVariant({ color: item.color, size: item.size, price: item.price, stockQuantity: item.stockQuantity });
  }

  return (
    <section className="max-w-3xl">
      <PageHeader title={editing ? 'Edit product' : 'Add product'} aside={<Link to="/admin/products" className="text-sm font-semibold text-primary">All products</Link>} />
      {initialLoading ? (
        <p className="text-sm text-secondary">{editing ? 'Loading product…' : 'Loading product form…'}</p>
      ) : loadError ? (
        <Alert tone="error">{loadError}</Alert>
      ) : (
        <>
          {error ? <Alert tone="error">{error}</Alert> : null}
          {notice ? <div className="mb-4"><Alert tone="success">{notice}</Alert></div> : null}
          <form className="grid gap-3 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70 sm:grid-cols-2" onSubmit={(event) => void save(event)}>
        <TextField label="Product name" value={product.productName} onChange={(event) => setProduct({ ...product, productName: event.target.value })} error={fields.productname} required />
        <TextField label="Model" value={product.model ?? ''} onChange={(event) => setProduct({ ...product, model: event.target.value })} />
        <TextField label="Price" type="number" min="0.01" step="0.01" value={product.price} onChange={(event) => setProduct({ ...product, price: Number(event.target.value) })} error={fields.price} required />
        <TextField label="Stock quantity" type="number" min="0" step="1" value={product.stockQuantity} onChange={(event) => setProduct({ ...product, stockQuantity: Number(event.target.value) })} />
        <TextField label="Processor" value={product.processor ?? ''} onChange={(event) => setProduct({ ...product, processor: event.target.value })} />
        <TextField label="RAM" value={product.ram ?? ''} onChange={(event) => setProduct({ ...product, ram: event.target.value })} />
        <TextField label="Storage" value={product.storage ?? ''} onChange={(event) => setProduct({ ...product, storage: event.target.value })} />
        <TextField label="Graphics" value={product.graphicsCard ?? ''} onChange={(event) => setProduct({ ...product, graphicsCard: event.target.value })} />
        <SelectField label="Brand" value={product.brandId || ''} onChange={(event) => setProduct({ ...product, brandId: Number(event.target.value) })}>
          {brands.map((brand) => <option key={brand.brandId} value={brand.brandId}>{brand.brandName}</option>)}
        </SelectField>
        <SelectField label="Category" value={product.categoryId || ''} onChange={(event) => setProduct({ ...product, categoryId: Number(event.target.value) })}>
          {categories.map((category) => <option key={category.categoryId} value={category.categoryId}>{category.categoryName}</option>)}
        </SelectField>
        <div className="sm:col-span-2"><Button type="submit" loading={savingProduct}>{editing ? 'Save product' : 'Create product'}</Button></div>
      </form>

      {editing ? (
        <div className="mt-6 space-y-6">
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Images</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {detail?.images.map((image) => (
                <li key={image.productImageID} className="flex items-center justify-between gap-3">
                  <span className="truncate">{image.imageUrl}{image.isMain ? ' · Main' : ''}</span>
                  {!image.isMain ? (
                    <button
                      type="button"
                      disabled={imageBusy}
                      className="font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-60"
                      onClick={() => void makeMainImage(image.productImageID)}
                    >
                      Make main
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
            <label className="mt-4 block text-sm font-medium">Upload images
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={imageBusy}
                className="mt-2 block text-sm disabled:cursor-not-allowed disabled:opacity-60"
                onChange={(event) => void onImage(event)}
              />
            </label>
            {imageBusy ? <p className="mt-2 text-xs text-secondary">Updating images…</p> : null}
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Variants</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {detail?.variants.map((item) => (
                <li key={item.productVariantID} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
                  <span>{[item.color, item.size].filter(Boolean).join(' · ') || 'Variant'} · {formatMoney(item.price)} · stock {item.stockQuantity}</span>
                  <span className="space-x-3">
                    <button type="button" disabled={variantBusy} className="font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-60" onClick={() => fillVariant(item)}>Edit</button>
                    <button type="button" disabled={stockBusy} className="font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-60" onClick={() => void adjust(item.productVariantID)}>Adjust</button>
                    <button type="button" disabled={stockBusy} className="font-semibold text-primary disabled:cursor-not-allowed disabled:opacity-60" onClick={() => void showVariantHistory(item.productVariantID)}>History</button>
                    <button type="button" disabled={variantBusy} className="font-semibold text-danger disabled:cursor-not-allowed disabled:opacity-60" onClick={() => setPendingVariant(item)}>Delete</button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr]">
              <TextField label="Stock change" type="number" value={stockChange} disabled={stockBusy} onChange={(event) => setStockChange(event.target.value)} />
              <TextField label="Reason" value={stockReason} disabled={stockBusy} onChange={(event) => setStockReason(event.target.value)} hint="Used when you press Adjust on a variant." />
            </div>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => void saveVariant(event)}>
              <TextField label="Color" value={variant.color ?? ''} onChange={(event) => setVariant({ ...variant, color: event.target.value })} />
              <TextField label="Size" value={variant.size ?? ''} onChange={(event) => setVariant({ ...variant, size: event.target.value })} />
              <TextField label="Variant price" type="number" min="0.01" step="0.01" value={variant.price} onChange={(event) => setVariant({ ...variant, price: Number(event.target.value) })} />
              <TextField label="Variant stock" type="number" min="0" step="1" value={variant.stockQuantity} onChange={(event) => setVariant({ ...variant, stockQuantity: Number(event.target.value) })} />
              <div className="sm:col-span-2">
                <Button type="submit" loading={variantBusy}>{editingVariant ? 'Update variant' : 'Add variant'}</Button>
                {editingVariant ? <button type="button" disabled={variantBusy} className="ml-3 text-sm font-semibold disabled:opacity-60" onClick={() => { setEditingVariant(null); setVariant(blankVariant); }}>Cancel</button> : null}
              </div>
            </form>
            {historyVariantId ? (
              <div className="mt-4 border-t border-line pt-4">
                <h3 className="font-semibold">Stock history for variant {historyVariantId}</h3>
                {stockBusy ? <p className="mt-2 text-sm text-secondary">Loading stock history…</p> : null}
                {!stockBusy && variantHistory.length === 0 ? <p className="mt-2 text-sm text-secondary">No stock history was returned for this variant.</p> : null}
                {!stockBusy && variantHistory.length > 0 ? (
                  <ul className="mt-2 space-y-2 text-sm">
                    {variantHistory.map((entry) => (
                      <li key={entry.id}>
                        <p className="font-semibold">{entry.title}</p>
                        {entry.detail ? <p className="text-secondary">{entry.detail}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </section>
          <ConfirmDialog
            open={!!pendingVariant}
            title="Delete variant?"
            message={pendingVariant
              ? `Delete ${[pendingVariant.color, pendingVariant.size].filter(Boolean).join(' · ') || `Variant #${pendingVariant.productVariantID}`} (${formatMoney(pendingVariant.price)}, stock ${pendingVariant.stockQuantity})? This cannot be undone.`
              : ''}
            confirmLabel="Delete"
            danger
            loading={variantBusy}
            onConfirm={() => void confirmDeleteVariant()}
            onClose={() => { if (!variantBusy) setPendingVariant(null); }}
          />
        </div>
      ) : null}
        </>
      )}
    </section>
  );
}
