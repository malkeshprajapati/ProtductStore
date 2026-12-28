import { Copy, ImagePlus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { ProductImage } from '@/components/ui/ProductImage'
import {
  countryName,
  direction,
  LANGUAGES,
  quote,
  TRANSLATED,
  type Regions,
} from '@/features/region/model'
import { availability, nextProductId, type StoreProduct } from '@/features/store/model'
import { Checkbox, IconButton, PageHeader, Panel, SelectField, TextArea } from './components/controls'
import { Dialog } from './components/Dialog'
import { UnsavedDialog } from './components/UnsavedDialog'
import { MAX_IMAGES_SIZE, readImage } from './image'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

const BLANK: Omit<StoreProduct, 'id'> = {
  status: 'draft',
  title: '',
  description: '',
  category: '',
  price: 0,
  discountPercentage: 0,
  rating: 0,
  stock: 0,
  sku: '',
  weight: 0,
  dimensions: { width: 0, height: 0, depth: 0 },
  warrantyInformation: '',
  shippingInformation: '',
  returnPolicy: '',
  availabilityStatus: '',
  minimumOrderQuantity: 1,
  reviews: [],
  images: [],
  thumbnail: '',
  meta: { qrCode: '' },
}

type Fields = Omit<StoreProduct, 'id' | 'rating' | 'reviews' | 'meta' | 'images' | 'thumbnail'>

function readFields(form: HTMLFormElement, { countries }: Regions): Fields {
  const data = new FormData(form)
  const text = (name: string) => String(data.get(name) ?? '').trim()
  const number = (name: string) => Number(data.get(name))
  const stock = number('stock')
  return {
    title: text('title'),
    description: text('description'),
    brand: text('brand') || undefined,
    category: text('category'),
    status: text('status') === 'active' ? 'active' : 'draft',
    price: number('price'),
    discountPercentage: number('discountPercentage'),
    stock,
    availabilityStatus: availability(stock),
    sku: text('sku'),
    minimumOrderQuantity: number('minimumOrderQuantity'),
    weight: number('weight'),
    dimensions: { width: number('width'), height: number('height'), depth: number('depth') },
    shippingInformation: text('shippingInformation'),
    warrantyInformation: text('warrantyInformation'),
    returnPolicy: text('returnPolicy'),
    prices: Object.fromEntries(
      countries.flatMap(({ code }) =>
        text(`price.${code}`) ? [[code, number(`price.${code}`)]] : [],
      ),
    ),
    unavailableIn: countries.map(({ code }) => code).filter((code) => !data.has(`sold.${code}`)),
    translations: Object.fromEntries(
      TRANSLATED.map((language) => [
        language,
        { title: text(`title.${language}`), description: text(`description.${language}`) },
      ]),
    ),
  }
}

/** `product` is the one being edited; without it the form creates one, starting from `initial`. */
function Editor({ product, initial }: { product?: StoreProduct; initial: typeof BLANK }) {
  const { products, categories, regions } = useStore()
  const save = useSaveStore()
  const navigate = useNavigate()
  const { blocker, setDirty } = useUnsavedGuard()
  const [images, setImages] = useState(initial.images)
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const changeImages = (next: string[]) => {
    setImages([...new Set(next)])
    setDirty(true)
  }

  const urlValid = /^https?:\/\/./.test(url.trim())
  const addUrl = () => {
    changeImages([...images, url.trim()])
    setUrl('')
  }

  async function upload(files: FileList) {
    setError('')
    try {
      const added = await Promise.all([...files].map(readImage))
      const next = [...new Set([...images, ...added])]
      if (next.join('').length > MAX_IMAGES_SIZE) {
        return setError('That is too many uploaded images for one product. Remove some first.')
      }
      setImages(next)
      setDirty(true)
    } catch {
      setError('An image could not be read. Use a JPEG, PNG or WebP file.')
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = readFields(event.currentTarget, regions)
    if (!fields.title || !fields.sku) {
      setError('Enter a name and a SKU.')
      return
    }
    if (products.some(({ id, sku }) => id !== product?.id && sku === fields.sku)) {
      setError(`Another product already uses the SKU ${fields.sku}.`)
      return
    }
    setError('')

    const details = {
      ...fields,
      images,
      // Keep the purpose-made thumbnail for as long as its image comes first.
      thumbnail: images[0] === initial.images[0] ? initial.thumbnail : (images[0] ?? ''),
    }
    save.mutate(
      (store) => ({
        ...store,
        products: product
          ? store.products.map((it) => (it.id === product.id ? { ...it, ...details } : it))
          : [{ ...BLANK, ...details, id: nextProductId(store.products) }, ...store.products],
      }),
      {
        onSuccess: () => {
          setDirty(false)
          void navigate('/admin/products')
        },
      },
    )
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)}>
      <PageHeader title={product ? product.title : 'New product'}>
        {product && (
          <>
            <Button variant="secondary" onClick={() => setDeleting(true)}>
              <Trash2 className="size-4" aria-hidden />
              Delete
            </Button>
            <ButtonLink
              variant="secondary"
              to="/admin/products/new"
              state={{ copyOf: product.id }}
            >
              <Copy className="size-4" aria-hidden />
              Duplicate
            </ButtonLink>
          </>
        )}
        <Button type="submit" disabled={save.isPending}>
          Save product
        </Button>
      </PageHeader>
      {(error || save.isError) && (
        <p role="alert" className="mb-6 rounded-lg bg-brand-soft p-4 text-sm font-bold">
          {error || 'The product was not saved. Browser storage may be full or blocked.'}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Panel title="Details">
            <Field label="Name" name="title" required defaultValue={initial.title} />
            <TextArea label="Description" name="description" defaultValue={initial.description} />
          </Panel>
          <Panel title="Images">
            {images.length > 0 && (
              <ul className="flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <li key={image} className="relative rounded-xl border border-line p-2">
                    <ProductImage src={image} alt={`Image ${index + 1}`} className="size-24" />
                    <IconButton
                      label={`Remove image ${index + 1}`}
                      onClick={() => changeImages(images.filter((it) => it !== image))}
                      className="absolute -top-2 -right-2 size-8! border border-line bg-white"
                    >
                      <X className="size-4" aria-hidden />
                    </IconButton>
                    {index === 0 ? (
                      <p className="mt-1 text-center text-xs text-muted">Main image</p>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Make image ${index + 1} the main image`}
                        onClick={() =>
                          changeImages([image, ...images.filter((it) => it !== image)])
                        }
                        className="mt-1 w-full text-center text-xs text-brand hover:underline"
                      >
                        Make main
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-56 flex-1">
                <Field
                  label="Image address"
                  type="url"
                  placeholder="https://"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return
                    // Enter adds the image; it must not save the product.
                    event.preventDefault()
                    if (urlValid) addUrl()
                  }}
                />
              </div>
              <Button
                variant="secondary"
                disabled={!urlValid}
                onClick={addUrl}
              >
                Add address
              </Button>
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-6 text-sm font-bold transition-colors focus-within:outline-2 focus-within:outline-brand hover:border-brand hover:text-brand">
                <ImagePlus className="size-4" aria-hidden />
                Upload images
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files?.length) void upload(event.target.files)
                    event.target.value = ''
                  }}
                />
              </label>
            </div>
          </Panel>
          <Panel title="Countries">
            <p className="text-sm text-muted">
              Leave a price empty to convert the US dollar price automatically, as shown in grey. A
              price entered here is what shoppers see, before the discount.
            </p>
            <ul className="divide-y divide-line">
              {regions.countries.map((country) => {
                const { code, currency } = country
                const automatic = quote(
                  { price: initial.price, discountPercentage: 0 },
                  country,
                  regions,
                ).list
                return (
                  <li key={code} className="grid items-end gap-3 py-4 sm:grid-cols-2">
                    <Field
                      label={`Price in ${countryName(code)} (${currency})`}
                      name={`price.${code}`}
                      type="number"
                      min={0.001}
                      step="any"
                      placeholder={automatic ? String(automatic) : 'Automatic'}
                      defaultValue={initial.prices?.[code]}
                    />
                    <div className="flex h-12 items-center">
                      <Checkbox
                        label={`Sell in ${countryName(code)}`}
                        name={`sold.${code}`}
                        defaultChecked={!initial.unavailableIn?.includes(code)}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          </Panel>
          <Panel title="Translations">
            <p className="text-sm text-muted">Anything left empty is shown in English.</p>
            {TRANSLATED.map((language) => (
              <div key={language} className="space-y-4">
                <Field
                  label={`Name in ${LANGUAGES[language]}`}
                  name={`title.${language}`}
                  dir={direction(language)}
                  lang={language}
                  defaultValue={initial.translations?.[language]?.title}
                />
                <TextArea
                  label={`Description in ${LANGUAGES[language]}`}
                  name={`description.${language}`}
                  rows={3}
                  dir={direction(language)}
                  lang={language}
                  defaultValue={initial.translations?.[language]?.description}
                />
              </div>
            ))}
          </Panel>
          <Panel title="Delivery and returns">
            <Field
              label="Delivery"
              name="shippingInformation"
              placeholder="Ships in 3-5 business days"
              defaultValue={initial.shippingInformation}
            />
            <Field
              label="Warranty"
              name="warrantyInformation"
              placeholder="1 year warranty"
              defaultValue={initial.warrantyInformation}
            />
            <Field
              label="Returns"
              name="returnPolicy"
              placeholder="30 days return policy"
              defaultValue={initial.returnPolicy}
            />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(
                [
                  ['Weight (g)', 'weight', initial.weight],
                  ['Width', 'width', initial.dimensions.width],
                  ['Height', 'height', initial.dimensions.height],
                  ['Depth', 'depth', initial.dimensions.depth],
                ] as const
              ).map(([label, name, value]) => (
                <Field
                  key={name}
                  label={label}
                  name={name}
                  type="number"
                  min={0}
                  step="any"
                  required
                  defaultValue={value}
                />
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Status">
            <SelectField label="Visibility" name="status" defaultValue={initial.status}>
              <option value="active">Active: shown in the store</option>
              <option value="draft">Draft: hidden from the store</option>
            </SelectField>
          </Panel>
          <Panel title="Organisation">
            <SelectField
              label="Category"
              name="category"
              required
              defaultValue={initial.category}
            >
              <option value="">Choose a category</option>
              {categories.map(({ slug, name, visible }) => (
                <option key={slug} value={slug}>
                  {visible ? name : `${name} (hidden)`}
                </option>
              ))}
            </SelectField>
            <Field label="Brand" name="brand" defaultValue={initial.brand} />
          </Panel>
          <Panel title="Price">
            <Field
              label="Price before tax (USD)"
              name="price"
              type="number"
              min={0.01}
              step={0.01}
              required
              defaultValue={initial.price || ''}
            />
            <Field
              label="Discount (%)"
              name="discountPercentage"
              type="number"
              min={0}
              max={99}
              step={0.01}
              required
              defaultValue={initial.discountPercentage}
            />
          </Panel>
          <Panel title="Stock">
            <Field label="SKU" name="sku" required defaultValue={initial.sku} />
            <Field
              label="In stock"
              name="stock"
              type="number"
              min={0}
              step={1}
              required
              defaultValue={initial.stock}
            />
            <Field
              label="Minimum order"
              name="minimumOrderQuantity"
              type="number"
              min={1}
              step={1}
              required
              defaultValue={initial.minimumOrderQuantity}
            />
          </Panel>
        </div>
      </div>

      {deleting && product && (
        <Dialog
          title={`Delete ${product.title}?`}
          confirmLabel="Delete"
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false)
            setDirty(false)
            // Leave first, so this page never shows a product that is gone.
            void navigate('/admin/products')
            save.mutate((store) => ({
              ...store,
              products: store.products.filter(({ id }) => id !== product.id),
            }))
          }}
        >
          This cannot be undone. To hide the product and keep it, make it a draft instead.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

export function ProductEditorPage() {
  const { id } = useParams()
  const { products } = useStore()
  const location = useLocation()

  if (id === undefined) {
    const { copyOf } = (location.state ?? {}) as { copyOf?: number }
    const original = products.find((product) => product.id === copyOf)
    return (
      <Editor
        key="new"
        initial={
          original
            ? { ...original, title: `${original.title} (copy)`, sku: '', status: 'draft' }
            : BLANK
        }
      />
    )
  }

  const product = products.find((it) => String(it.id) === id)
  if (!product) {
    return (
      <Notice
        title="Product not found"
        action={<ButtonLink to="/admin/products">All products</ButtonLink>}
      >
        It may have been deleted.
      </Notice>
    )
  }
  return <Editor key={product.id} product={product} initial={product} />
}
