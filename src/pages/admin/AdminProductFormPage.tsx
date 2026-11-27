import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Button, PageHeader, SelectField, TextField } from '@/components/ui';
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
  const [loading, setLoading] = useState(false);
  const [variantHistory, setVariantHistory] = useState<{ id: string; title: string; detail: string }[]>([]);
  const [historyVariantId, setHistoryVariantId] = useState<number | null>(null);

  async function reload(nextId: number) {
    const [data, variantData] = await Promise.all([
      getAdminProduct(nextId),
      getProductVariants(nextId).catch(() => null),
    ]);
    const parsed = parseProductDetail(data);
    if (!parsed) return;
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
  }

  useEffect(() => {
    let cancelled = false;
    loadCatalogMeta().then((meta) => {
      if (cancelled) return;
      setBrands(meta.brands);
      setCategories(meta.categories);
      setProduct((current) => ({
        ...current,
        brandId: current.brandId || meta.brands[0]?.brandId || 0,
        categoryId: current.categoryId || meta.categories[0]?.categoryId || 0,
      }));
    }).catch((err: unknown) => {
      if (!cancelled) setError(explain(err));
    });
    if (editing) {
      reload(productId).catch((err: unknown) => {
        if (!cancelled) setError(explain(err));
      });
    }
    return () => { cancelled = true; };
  }, [editing, productId]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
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
    setLoading(true);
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
      setLoading(false);
    }
  }

  async function onImage(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length || !editing) return;
    setLoading(true);
    setError('');
    try {
      if (files.length === 1) await uploadProductImage(productId, files[0], detail?.images.length === 0);
      else await uploadProductImages(productId, files, (detail?.images.length ?? 0) === 0);
      await reload(productId);
      setNotice(files.length === 1 ? 'Image uploaded.' : `${files.length} images uploaded.`);
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function saveVariant(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setLoading(true);
    setError('');
    try {
      const body: VariantInput = {
        color: variant.color?.trim() || null,
        size: variant.size?.trim() || null,
        price: Number(variant.price),
        stockQuantity: Number(variant.stockQuantity),
      };
      if (editingVariant) await updateVariant(productId, editingVariant, body);
      else await createVariant(productId, body);
      setVariant(blankVariant);
      setEditingVariant(null);
      await reload(productId);
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function adjust(variantId: number) {
    if (stockReason.trim().length < 3) {
      setError('Enter a stock reason of at least 3 characters.');
      return;
    }
    setLoading(true);
    try {
      await adjustVariantStock(variantId, Number(stockChange) || 0, stockReason.trim());
      setStockReason('');
      await reload(productId);
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  async function showVariantHistory(variantId: number) {
    setLoading(true);
    setError('');
    try {
      setHistoryVariantId(variantId);
      setVariantHistory(historyEntries(await getVariantStockHistory(variantId)));
    } catch (err) {
      setError(explain(err));
    } finally {
      setLoading(false);
    }
  }

  function fillVariant(item: ProductVariant) {
    setEditingVariant(item.productVariantID);
    setVariant({ color: item.color, size: item.size, price: item.price, stockQuantity: item.stockQuantity });
  }

  return (
    <section className="max-w-3xl">
      <PageHeader title={editing ? 'Edit product' : 'Add product'} aside={<Link to="/admin/products" className="text-sm font-semibold text-primary">All products</Link>} />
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
        <div className="sm:col-span-2"><Button type="submit" loading={loading}>{editing ? 'Save product' : 'Create product'}</Button></div>
      </form>

      {editing ? (
        <div className="mt-6 space-y-6">
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Images</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {detail?.images.map((image) => (
                <li key={image.productImageID} className="flex items-center justify-between gap-3">
                  <span className="truncate">{image.imageUrl}{image.isMain ? ' · Main' : ''}</span>
                  {!image.isMain ? <button type="button" className="font-semibold text-primary" onClick={() => void setMainImage(productId, image.productImageID).then(() => reload(productId)).catch((err: unknown) => setError(explain(err)))}>Make main</button> : null}
                </li>
              ))}
            </ul>
            <label className="mt-4 block text-sm font-medium">Upload images
              <input type="file" accept="image/*" multiple className="mt-2 block text-sm" onChange={(event) => void onImage(event)} />
            </label>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-line/70">
            <h2 className="text-lg font-bold">Variants</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {detail?.variants.map((item) => (
                <li key={item.productVariantID} className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2">
                  <span>{[item.color, item.size].filter(Boolean).join(' · ') || 'Variant'} · {item.price} · stock {item.stockQuantity}</span>
                  <span className="space-x-3">
                    <button type="button" className="font-semibold text-primary" onClick={() => fillVariant(item)}>Edit</button>
                    <button type="button" className="font-semibold text-primary" onClick={() => void adjust(item.productVariantID)}>Adjust</button>
                    <button type="button" className="font-semibold text-primary" onClick={() => void showVariantHistory(item.productVariantID)}>History</button>
                    <button type="button" className="font-semibold text-danger" onClick={() => void deleteVariant(productId, item.productVariantID).then(() => reload(productId)).catch((err: unknown) => setError(explain(err)))}>Delete</button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-3 grid gap-3 sm:grid-cols-[8rem_1fr]">
              <TextField label="Stock change" type="number" value={stockChange} onChange={(event) => setStockChange(event.target.value)} />
              <TextField label="Reason" value={stockReason} onChange={(event) => setStockReason(event.target.value)} hint="Used when you press Adjust on a variant." />
            </div>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(event) => void saveVariant(event)}>
              <TextField label="Color" value={variant.color ?? ''} onChange={(event) => setVariant({ ...variant, color: event.target.value })} />
              <TextField label="Size" value={variant.size ?? ''} onChange={(event) => setVariant({ ...variant, size: event.target.value })} />
              <TextField label="Variant price" type="number" min="0.01" step="0.01" value={variant.price} onChange={(event) => setVariant({ ...variant, price: Number(event.target.value) })} />
              <TextField label="Variant stock" type="number" min="0" step="1" value={variant.stockQuantity} onChange={(event) => setVariant({ ...variant, stockQuantity: Number(event.target.value) })} />
              <div className="sm:col-span-2">
                <Button type="submit" loading={loading}>{editingVariant ? 'Update variant' : 'Add variant'}</Button>
                {editingVariant ? <button type="button" className="ml-3 text-sm font-semibold" onClick={() => { setEditingVariant(null); setVariant(blankVariant); }}>Cancel</button> : null}
              </div>
            </form>
            {historyVariantId ? (
              <div className="mt-4 border-t border-line pt-4">
                <h3 className="font-semibold">Stock history for variant {historyVariantId}</h3>
                {variantHistory.length === 0 ? <p className="mt-2 text-sm text-secondary">No stock history was returned for this variant.</p> : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {variantHistory.map((entry) => (
                      <li key={entry.id}>
                        <p className="font-semibold">{entry.title}</p>
                        {entry.detail ? <p className="text-secondary">{entry.detail}</p> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </section>
  );
}
