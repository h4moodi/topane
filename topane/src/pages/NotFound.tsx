import { CompassIcon } from '@phosphor-icons/react'
import { Page } from '../components/Layout'
import { ButtonLink, EmptyState, Title } from '../components/ui'
import { useI18n } from '../i18n'

export default function NotFound() {
  const { t } = useI18n()
  return (
    <Page title={t('nf.title')} back={{ to: '/', label: t('backHome') }}>
      <div className="pt-6">
        <Title>{t('nf.title')}</Title>
      </div>
      <div className="mt-6">
        <EmptyState icon={CompassIcon} title={t('nf.emptyTitle')} action={<ButtonLink to="/">{t('findPitch')}</ButtonLink>}>
          {t('nf.body')}
        </EmptyState>
      </div>
    </Page>
  )
}
