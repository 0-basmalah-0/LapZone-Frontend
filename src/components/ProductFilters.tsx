import type { Brand, Category } from '@/types/models';
import { Button } from './ui';

export interface FilterState {
  categoryId: string;
  brandId: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
  minRating: string;
  ram: string;
  gpu: boolean;
  sort: string;
}

export function ProductFilters({
  categories, brands, value, onChange, onClear,
}: {
  categories: Category[];
  brands: Brand[];
  value: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  onClear: () => void;
}) {
  return (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-head text-base font-bold">Filters</h2>
        <button type="button" className="text-xs font-semibold text-primary" onClick={onClear}>Clear</button>
      </div>
      <fieldset>
        <legend className="mb-2 font-semibold">Category</legend>
        <div className="flex flex-wrap gap-2">
          <FilterChip active={!value.categoryId} onClick={() => onChange({ categoryId: '' })}>All</FilterChip>
          {categories.map((category) => (
            <FilterChip key={category.categoryId} active={value.categoryId === String(category.categoryId)} onClick={() => onChange({ categoryId: String(category.categoryId) })}>
              {category.categoryName}
            </FilterChip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Brand</legend>
        <div className="space-y-2">
          {brands.map((brand) => (
            <label key={brand.brandId} className="flex items-center gap-2">
              <input
                type="radio"
                name="brand"
                checked={value.brandId === String(brand.brandId)}
                onChange={() => onChange({ brandId: String(brand.brandId) })}
              />
              {brand.brandName}
            </label>
          ))}
          <label className="flex items-center gap-2">
            <input type="radio" name="brand" checked={!value.brandId} onChange={() => onChange({ brandId: '' })} />
            Any brand
          </label>
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Price (EGP)</legend>
        <div className="flex gap-2">
          <input value={value.minPrice} onChange={(event) => onChange({ minPrice: event.target.value })} inputMode="decimal" placeholder="Min" aria-label="Minimum price" className="w-full rounded-xl border border-line px-3 py-2" />
          <input value={value.maxPrice} onChange={(event) => onChange({ maxPrice: event.target.value })} inputMode="decimal" placeholder="Max" aria-label="Maximum price" className="w-full rounded-xl border border-line px-3 py-2" />
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Memory</legend>
        <div className="flex flex-wrap gap-2">
          {['', '8GB', '16GB', '32GB'].map((ram) => (
            <FilterChip key={ram || 'any'} active={value.ram === ram} onClick={() => onChange({ ram })}>{ram || 'Any'}</FilterChip>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Memory and dedicated graphics are applied to the loaded results. The API has no RAM query parameter.</p>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-2 font-semibold">Availability</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={value.inStock} onChange={(event) => onChange({ inStock: event.target.checked })} />
          In stock only
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={value.gpu} onChange={(event) => onChange({ gpu: event.target.checked })} />
          Dedicated graphics
        </label>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Minimum rating</legend>
        <div className="flex flex-wrap gap-2">
          {['', '3', '4', '5'].map((rating) => (
            <FilterChip key={rating || 'any'} active={value.minRating === rating} onClick={() => onChange({ minRating: rating })}>
              {rating ? `${rating}+` : 'Any'}
            </FilterChip>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Rating is filtered in the browser. The products endpoint ignores a rating query.</p>
      </fieldset>
      <Button type="button" variant="secondary" className="w-full" onClick={onClear}>Reset filters</Button>
    </div>
  );
}

function FilterChip({ active, children, onClick }: { active: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${active ? 'bg-primary text-white' : 'bg-canvas text-ink ring-1 ring-line'}`}>
      {children}
    </button>
  );
}
