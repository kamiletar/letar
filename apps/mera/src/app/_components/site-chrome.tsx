import Link from 'next/link'

function Wordmark() {
  return (
    <>
      <span className="brand-mark" aria-hidden="true">М</span>
      <span>МЕРА</span>
    </>
  )
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="frame header-inner">
        <Link className="brand" href="/" aria-label="Мера, главная">
          <Wordmark />
        </Link>
        <nav className="main-nav" aria-label="Основная навигация">
          <Link href="/#portfolio">Портфолио</Link>
          <Link href="/#services">Услуги</Link>
          <Link href="/#workshop">Мастерская</Link>
        </nav>
        <Link className="header-cta" href="/#brief">
          Подготовить проект <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="frame footer-inner">
        <Link className="brand" href="/" aria-label="Мера, главная">
          <Wordmark />
        </Link>
        <p>Мебель на заказ и реставрация</p>
        <a className="text-link" href="#main">
          Наверх <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  )
}
