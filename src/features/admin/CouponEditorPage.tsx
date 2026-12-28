import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Field } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { failField } from '@/components/ui/failField'
import { COUPON_KINDS, type Coupon, type CouponKind } from '@/features/orders/model'
import { countryName } from '@/features/region/model'
import { Checkbox, PageHeader, Panel, SelectField } from './components/controls'
import { Dialog } from './components/Dialog'
import { UnsavedDialog } from './components/UnsavedDialog'
import { COUPON_LABELS } from './orders'
import { useSaveStore, useStore } from './store'
import { useUnsavedGuard } from './useUnsavedGuard'

function Editor({ coupon }: { coupon?: Coupon }) {
  const { coupons, regions } = useStore()
  const save = useSaveStore()
  const navigate = useNavigate()
  const { blocker, setDirty } = useUnsavedGuard()
  const [kind, setKind] = useState<CouponKind>(coupon?.kind ?? 'percent')
  const [deleting, setDeleting] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const next: Coupon = {
      code: coupon?.code ?? text('code').toUpperCase(),
      kind,
      value: kind === 'shipping' ? 0 : Number(data.get('value')),
      minSpend: Number(data.get('minSpend')),
      countries: data.getAll('countries').map(String),
      startsOn: text('startsOn'),
      endsOn: text('endsOn'),
      limit: text('limit') ? Number(text('limit')) : null,
      enabled: data.has('enabled'),
    }
    if (!coupon && coupons.some(({ code }) => code === next.code)) {
      return failField(form, 'code', `There is already a coupon called ${next.code}.`)
    }
    if (next.startsOn && next.endsOn && next.endsOn < next.startsOn) {
      return failField(form, 'endsOn', 'The last day is before the first.')
    }
    save.mutate(
      (store) => ({
        ...store,
        coupons: store.coupons.some(({ code }) => code === next.code)
          ? store.coupons.map((it) => (it.code === next.code ? { ...it, ...next } : it))
          : [next, ...store.coupons],
      }),
      {
        key: 'form',
        onSuccess: () => {
          setDirty(false)
          void navigate('/admin/coupons')
        },
      },
    )
  }

  return (
    <form onSubmit={submit} onChange={() => setDirty(true)}>
      <PageHeader title={coupon ? `Coupon ${coupon.code}` : 'New coupon'}>
        {coupon && (
          <Button variant="secondary" onClick={() => setDeleting(true)}>
            <Trash2 className="size-4" aria-hidden />
            Delete
          </Button>
        )}
        <Button type="submit" loading={save.isSaving('form')}>
          Save coupon
        </Button>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Benefit">
          {!coupon && (
            <Field
              label="Code"
              name="code"
              required
              maxLength={30}
              pattern="[A-Za-z0-9\-]+"
              title="Use only letters, numbers and hyphens."
              autoComplete="off"
              className="h-12 w-full rounded-lg border border-line bg-white px-3.5 uppercase hover:border-muted"
            />
          )}
          <SelectField
            label="Type"
            value={kind}
            onChange={(event) => setKind(event.target.value as CouponKind)}
          >
            {COUPON_KINDS.map((value) => (
              <option key={value} value={value}>
                {COUPON_LABELS[value]}
              </option>
            ))}
          </SelectField>
          {kind !== 'shipping' && (
            <Field
              key={kind}
              label={kind === 'percent' ? 'Percentage' : 'Amount (US$)'}
              name="value"
              type="number"
              min={0.01}
              max={kind === 'percent' ? 100 : undefined}
              step={0.01}
              required
              defaultValue={coupon?.kind === kind ? coupon.value : ''}
            />
          )}
          <Checkbox label="On" name="enabled" defaultChecked={coupon?.enabled ?? true} />
        </Panel>
        <Panel title="Limits">
          <Field
            label="Minimum spend (US$)"
            name="minSpend"
            type="number"
            min={0}
            step={0.01}
            required
            defaultValue={coupon?.minSpend ?? 0}
          />
          <Field
            label="Total uses"
            name="limit"
            type="number"
            min={1}
            step={1}
            placeholder="Unlimited"
            defaultValue={coupon?.limit ?? ''}
          />
          <div className="grid grid-cols-2 gap-4">
            <Field
              label="First day"
              name="startsOn"
              type="date"
              defaultValue={coupon?.startsOn}
            />
            <Field label="Last day" name="endsOn" type="date" defaultValue={coupon?.endsOn} />
          </div>
          <p className="text-sm text-muted">
            US dollar amounts are converted at each country’s exchange rate.
          </p>
        </Panel>
        <Panel title="Countries">
          <p className="text-sm text-muted">Choose none to allow every country.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {regions.countries.map(({ code }) => (
              <Checkbox
                key={code}
                label={countryName(code)}
                name="countries"
                value={code}
                defaultChecked={coupon?.countries.includes(code)}
              />
            ))}
          </div>
        </Panel>
      </div>
      {deleting && coupon && (
        <Dialog
          title={`Delete ${coupon.code}?`}
          confirmLabel="Delete"
          pending={save.isSaving('delete')}
          onClose={() => setDeleting(false)}
          onConfirm={() => {
            save.mutate(
              (store) => ({
                ...store,
                coupons: store.coupons.filter(({ code }) => code !== coupon.code),
              }),
              {
                key: 'delete',
                leave: () => {
                  setDirty(false)
                  return navigate('/admin/coupons')
                },
                onSettled: () => setDeleting(false),
              },
            )
          }}
        >
          Orders that used it keep their discount. To stop it for now, turn it off instead.
        </Dialog>
      )}
      <UnsavedDialog blocker={blocker} />
    </form>
  )
}

export function CouponEditorPage() {
  const { code } = useParams()
  const { coupons } = useStore()
  if (code === undefined) return <Editor key="new" />
  const coupon = coupons.find((it) => it.code === code)
  return coupon ? (
    <Editor key={code} coupon={coupon} />
  ) : (
    <Notice
      title="Coupon not found"
      action={<ButtonLink to="/admin/coupons">All coupons</ButtonLink>}
    >
      It may have been deleted.
    </Notice>
  )
}
