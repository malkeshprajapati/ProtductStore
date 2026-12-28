import { useSite } from './useSite'

/** The browser tab's title. */
export function PageTitle({ children }: { children: string }) {
  const { site } = useSite()
  return <title>{`${children} · ${site.name}`}</title>
}
