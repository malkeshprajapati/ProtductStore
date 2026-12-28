import { useParams } from 'react-router'
import { ButtonLink } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { useRegion } from '@/features/region/useRegion'
import { PageTitle } from './PageTitle'
import { RichText } from './RichText'
import { useSite } from './useSite'

/** A page written in the admin panel. */
export function InfoPage() {
  const { t } = useRegion()
  const { site } = useSite()
  const { slug } = useParams()
  const page = site.pages.find((it) => it.slug === slug)

  return page ? (
    <article className="mx-auto max-w-3xl">
      <PageTitle>{page.title}</PageTitle>
      <h1 className="mb-8 text-3xl font-bold break-words sm:text-4xl">{page.title}</h1>
      <RichText text={page.body} />
    </article>
  ) : (
    <>
      <PageTitle>{t('pageNotFound')}</PageTitle>
      <Notice title={t('pageNotFound')} action={<ButtonLink to="/">{t('browse')}</ButtonLink>}>
        {t('notFoundHelp')}
      </Notice>
    </>
  )
}
