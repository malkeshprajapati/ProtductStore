import { useQuery } from '@tanstack/react-query'
import { Building2, Coins, CreditCard, IdCard, Mail, UserRound, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Skeleton } from '@/components/ui/Skeleton'
import { request } from '@/lib/api-client'

interface User {
  firstName: string
  lastName: string
  image: string
  age: number
  gender: string
  bloodGroup: string
  email: string
  phone: string
  role: string
  university: string
  ssn: string
  address: { address: string; city: string; state: string; postalCode: string; country: string }
  company: { department: string; title: string; name: string }
  bank: { cardType: string; cardNumber: string; cardExpire: string }
  crypto: { coin: string; wallet: string }
}

interface SectionProps {
  icon: LucideIcon
  title: string
  rows: [label: string, value: ReactNode][]
}

function Section({ icon: Icon, title, rows }: SectionProps) {
  return (
    <section className="rounded-2xl border border-line p-6">
      <h2 className="mb-5 flex items-center gap-3 text-lg font-bold">
        <span className="grid size-10 place-items-center rounded-full bg-brand-soft text-brand">
          <Icon className="size-5" aria-hidden />
        </span>
        {title}
      </h2>
      <dl className="space-y-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6">
            <dt className="shrink-0 text-muted">{label}</dt>
            <dd className="min-w-0 text-right break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function ProfilePage() {
  const { data: user, isPending, isError, refetch } = useQuery({
    queryKey: ['profile'],
    queryFn: ({ signal }) => request<User>('user/me', { signal }),
  })

  if (isPending) {
    return (
      <div role="status" aria-label="Loading profile" className="space-y-6">
        <Skeleton className="h-44 rounded-3xl" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-44" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <Notice
        title="Your profile did not load"
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      >
        Check your connection and try again.
      </Notice>
    )
  }

  const name = `${user.firstName} ${user.lastName}`
  const { address } = user

  return (
    <>
      <title>My profile · Store</title>
      <header className="mb-8 flex items-center gap-5 rounded-3xl bg-linear-120 from-ink to-brand p-6 text-white sm:p-10">
        <img src={user.image} alt="" className="size-20 shrink-0 rounded-full bg-white sm:size-24" />
        <div className="min-w-0">
          <h1 className="text-3xl font-bold sm:text-4xl">{name}</h1>
          <p className="mt-1 text-white/80">
            {user.company.title}, {user.company.name}
          </p>
        </div>
      </header>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Section
          icon={UserRound}
          title="Personal"
          rows={[
            ['Age', user.age],
            ['Gender', <span className="capitalize">{user.gender}</span>],
            ['Blood group', user.bloodGroup],
          ]}
        />
        <Section
          icon={Mail}
          title="Contact"
          rows={[
            ['Email', user.email],
            ['Phone', user.phone],
            [
              'Address',
              `${address.address}, ${address.city}, ${address.state} ${address.postalCode}, ${address.country}`,
            ],
          ]}
        />
        <Section
          icon={Building2}
          title="Company"
          rows={[
            ['Name', user.company.name],
            ['Department', user.company.department],
            ['Title', user.company.title],
          ]}
        />
        <Section
          icon={CreditCard}
          title="Bank"
          rows={[
            ['Card type', user.bank.cardType],
            ['Card number', `•••• ${user.bank.cardNumber.slice(-4)}`],
            ['Expires', user.bank.cardExpire],
          ]}
        />
        <Section
          icon={Coins}
          title="Crypto"
          rows={[
            ['Coin', user.crypto.coin],
            ['Wallet', <span className="break-all">{user.crypto.wallet}</span>],
          ]}
        />
        <Section
          icon={IdCard}
          title="Other"
          rows={[
            ['Role', <span className="capitalize">{user.role}</span>],
            ['University', user.university],
            ['SSN', `••• ${user.ssn.slice(-3)}`],
          ]}
        />
      </div>
    </>
  )
}
